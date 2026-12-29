package net.mineserve.examples.ecopulse;

import net.kyori.adventure.bossbar.BossBar;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerExpChangeEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.plugin.java.JavaPlugin;
import org.bukkit.potion.PotionEffect;
import org.bukkit.potion.PotionEffectType;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * EcoPulse: Dynamic supply-demand market + store-sponsored Global Server Surge (2x XP & Haste II).
 */
public final class EcoPulsePlugin extends JavaPlugin implements Listener, CommandExecutor {

    private final Map<Material, Double> basePrices = Map.of(
            Material.DIAMOND, 120.0,
            Material.EMERALD, 85.0,
            Material.IRON_INGOT, 18.0
    );
    private final Map<Material, AtomicInteger> supplyPressure = new ConcurrentHashMap<>();

    private volatile Instant surgeEndsAt = Instant.EPOCH;
    private volatile String surgeSponsor = "";
    private BossBar surgeBar;

    @Override
    public void onEnable() {
        basePrices.keySet().forEach(m -> supplyPressure.put(m, new AtomicInteger(0)));
        Bukkit.getPluginManager().registerEvents(this, this);
        var cmd = getCommand("ecopulse");
        if (cmd != null) {
            cmd.setExecutor(this);
        }

        // Update BossBar & decay supply pressure every 2 seconds (40 ticks)
        Bukkit.getScheduler().runTaskTimer(this, this::tickSurgeAndMarket, 40L, 40L);
        getLogger().info("EcoPulse enabled.");
    }

    private void tickSurgeAndMarket() {
        supplyPressure.values().forEach(counter ->
                counter.updateAndGet(v -> Math.max(0, v - 1))
        );

        if (surgeBar == null) return;
        Instant now = Instant.now();
        if (now.isAfter(surgeEndsAt)) {
            Bukkit.getOnlinePlayers().forEach(p -> p.hideBossBar(surgeBar));
            surgeBar = null;
            Bukkit.broadcast(Component.text("[EcoPulse] Server Surge has ended.", NamedTextColor.GRAY));
            return;
        }

        long secsLeft = Duration.between(now, surgeEndsAt).getSeconds();
        surgeBar.name(Component.text(
                "2x XP & Haste II Surge (Sponsored by " + surgeSponsor + ") • " + secsLeft + "s",
                NamedTextColor.GOLD
        ));
    }

    @EventHandler
    public void onExpGain(PlayerExpChangeEvent event) {
        if (Instant.now().isBefore(surgeEndsAt)) {
            event.setAmount(event.getAmount() * 2);
        }
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        if (surgeBar != null && Instant.now().isBefore(surgeEndsAt)) {
            event.getPlayer().showBossBar(surgeBar);
        }
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (args.length == 0) {
            sender.sendMessage(Component.text("Usage: /ecopulse <price|sell|surge> ...", NamedTextColor.GRAY));
            return true;
        }

        switch (args[0].toLowerCase()) {
            case "price" -> {
                basePrices.forEach((mat, base) -> {
                    double price = currentPrice(mat, base);
                    sender.sendMessage(Component.text(
                            mat.name() + ": " + String.format("%.2f", price) + " coins",
                            NamedTextColor.GREEN
                    ));
                });
                return true;
            }
            case "sell" -> {
                if (!(sender instanceof Player player)) return true;
                Material hand = player.getInventory().getItemInMainHand().getType();
                Double base = basePrices.get(hand);
                if (base == null) {
                    player.sendMessage(Component.text("Hold DIAMOND, EMERALD, or IRON_INGOT to sell.", NamedTextColor.RED));
                    return true;
                }
                int amount = player.getInventory().getItemInMainHand().getAmount();
                double total = currentPrice(hand, base) * amount;
                supplyPressure.get(hand).addAndGet(amount);
                player.getInventory().setItemInMainHand(null);
                player.sendMessage(Component.text(
                        "Sold " + amount + "x " + hand.name() + " for " + String.format("%.2f", total) + " coins!",
                        NamedTextColor.GOLD
                ));
                return true;
            }
            case "surge" -> {
                if (!sender.hasPermission("ecopulse.admin")) {
                    sender.sendMessage(Component.text("Admin permission required.", NamedTextColor.RED));
                    return true;
                }
                if (args.length < 3) return false;
                this.surgeSponsor = args[1];
                long minutes = parseMinutes(args[2]);
                this.surgeEndsAt = Instant.now().plus(Duration.ofMinutes(minutes));

                if (surgeBar == null) {
                    surgeBar = BossBar.bossBar(
                            Component.text("2x XP & Haste II Surge Active!", NamedTextColor.GOLD),
                            1.0f,
                            BossBar.Color.YELLOW,
                            BossBar.Overlay.PROGRESS
                    );
                }

                int ticks = (int) (minutes * 60 * 20);
                for (Player p : Bukkit.getOnlinePlayers()) {
                    p.showBossBar(surgeBar);
                    p.addPotionEffect(new PotionEffect(PotionEffectType.HASTE, ticks, 1, true, false));
                }
                Bukkit.broadcast(Component.text(
                        "[EcoPulse] " + surgeSponsor + " activated a " + minutes + "m Server-Wide 2x XP & Haste II Surge!",
                        NamedTextColor.AQUA
                ));
                return true;
            }
            default -> {
                return false;
            }
        }
    }

    private double currentPrice(Material mat, double base) {
        int pressure = supplyPressure.getOrDefault(mat, new AtomicInteger(0)).get();
        double multiplier = Math.max(0.4, 1.0 - (pressure * 0.01));
        return base * multiplier;
    }

    private long parseMinutes(String raw) {
        try {
            return Math.max(1L, Long.parseLong(raw));
        } catch (NumberFormatException ex) {
            return 30L;
        }
    }
}
