package net.mineserve.paper;

import com.google.gson.Gson;
import net.mineserve.common.DeliveryAck;
import net.mineserve.common.DeliveryEvent;
import net.mineserve.common.ServerHeartbeat;
import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;
import redis.clients.jedis.Jedis;
import redis.clients.jedis.JedisPool;
import redis.clients.jedis.JedisPubSub;
import redis.clients.jedis.params.SetParams;

import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MineServePaperBridge extends JavaPlugin {
    private static final String CHANNEL_DELIVERY = "mc:delivery";
    private static final String CHANNEL_ACK = "mc:delivery:ack";
    private static final String CHANNEL_HEARTBEAT = "mc:heartbeat";

    private final Gson gson = new Gson();
    private JedisPool jedisPool;
    private ExecutorService ioExecutor;
    private String serverId;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        this.serverId = System.getenv().getOrDefault("SERVER_ID", "survival");
        String redisUrl = System.getenv().getOrDefault("REDIS_URL", "redis://redis:6379");

        this.jedisPool = new JedisPool(redisUrl);
        this.ioExecutor = Executors.newVirtualThreadPerTaskExecutor();

        startSubscriber();
        startHeartbeatTask();
        getLogger().info("MineServePaperBridge enabled for node: " + serverId);
    }

    private void startSubscriber() {
        ioExecutor.submit(() -> {
            try (Jedis jedis = jedisPool.getResource()) {
                jedis.subscribe(new JedisPubSub() {
                    @Override
                    public void onMessage(String channel, String message) {
                        if (!CHANNEL_DELIVERY.equals(channel)) return;
                        DeliveryEvent event = gson.fromJson(message, DeliveryEvent.class);
                        if (event == null || !serverId.equalsIgnoreCase(event.targetServer())) return;
                        handleDelivery(event);
                    }
                }, CHANNEL_DELIVERY);
            } catch (Exception ex) {
                getLogger().warning("Redis subscriber stopped: " + ex.getMessage());
            }
        });
    }

    private void handleDelivery(DeliveryEvent event) {
        String lockKey = "lock:delivery:" + event.orderId();
        String doneKey = "delivered:" + event.orderId();

        try (Jedis jedis = jedisPool.getResource()) {
            if (jedis.exists(doneKey)) return;
            String acquired = jedis.set(lockKey, serverId, SetParams.setParams().nx().ex(60));
            if (!"OK".equals(acquired)) return;

            Bukkit.getScheduler().runTask(this, () -> {
                for (String cmd : event.commands()) {
                    Bukkit.dispatchCommand(Bukkit.getConsoleSender(), cmd);
                }
                ioExecutor.submit(() -> finalizeDelivery(event, doneKey));
            });
        }
    }

    private void finalizeDelivery(DeliveryEvent event, String doneKey) {
        try (Jedis jedis = jedisPool.getResource()) {
            jedis.setex(doneKey, 86400L * 30L, "1");
            DeliveryAck ack = new DeliveryAck(
                    DeliveryEvent.CURRENT_SCHEMA_VERSION,
                    event.eventId(),
                    event.orderId(),
                    serverId,
                    "DELIVERED",
                    "Executed " + event.commands().size() + " command(s)",
                    Instant.now().toString()
            );
            jedis.publish(CHANNEL_ACK, gson.toJson(ack));
        }
    }

    private void startHeartbeatTask() {
        Bukkit.getScheduler().runTaskTimerAsynchronously(this, () -> {
            ServerHeartbeat hb = new ServerHeartbeat(
                    DeliveryEvent.CURRENT_SCHEMA_VERSION,
                    serverId,
                    serverId,
                    Bukkit.getOnlinePlayers().size(),
                    Bukkit.getMaxPlayers(),
                    20.0,
                    "ONLINE",
                    Instant.now().toString()
            );
            try (Jedis jedis = jedisPool.getResource()) {
                jedis.publish(CHANNEL_HEARTBEAT, gson.toJson(hb));
            } catch (Exception ex) {
                getLogger().fine("Heartbeat publish skipped: " + ex.getMessage());
            }
        }, 100L, 300L);
    }

    @Override
    public void onDisable() {
        if (ioExecutor != null) ioExecutor.shutdownNow();
        if (jedisPool != null) jedisPool.close();
    }
}
