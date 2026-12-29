package net.mineserve.examples.aetherrelics;

import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.NamespacedKey;
import org.bukkit.Particle;
import org.bukkit.Sound;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.block.Action;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.persistence.PersistentDataContainer;
import org.bukkit.persistence.PersistentDataType;
import org.bukkit.plugin.java.JavaPlugin;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AetherRelics: Soulbound custom artifacts tagged with Store order_id via PersistentDataContainer.
 */
public final class AetherRelicsPlugin extends JavaPlugin implements Listener, CommandExecutor {

    private NamespacedKey relicTypeKey;
    private NamespacedKey ownerUuidKey;
    private NamespacedKey orderIdKey;

    private final Map<UUID, Instant> dashCooldown = new ConcurrentHashMap<>();

    @Override
    public void onEnable() {
        this.relicTypeKey = new NamespacedKey(this, "relic_type");
        this.ownerUuidKey = new NamespacedKey(this, "owner_uuid");
        this.orderIdKey = new NamespacedKey(this, "order_id");

        Bukkit.getPluginManager().registerEvents(this, this);
        var cmd = getCommand("aetherrelics");
        if (cmd != null) {
            cmd.setExecutor(this);
        }
        getLogger().info("AetherRelics enabled.");
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("aetherrelics.admin")) {
            sender.sendMessage(Component.text("Admin permission required.", NamedTextColor.RED));
            return true;
        }
        if (args.length < 4 || !"give".equalsIgnoreCase(args[0])) return false;

        Player target = Bukkit.getPlayerExact(args[1]);
        if (target == null) {
            sender.sendMessage(Component.text("Player not online: " + args[1], NamedTextColor.RED));
            return true;
        }

        String relicType = args[2].toLowerCase();
        String orderId = args[3];
        ItemStack relic = createRelic(relicType, target.getUniqueId(), orderId);
        if (relic == null) {
            sender.sendMessage(Component.text("Unknown relic type: " + relicType, NamedTextColor.RED));
            return true;
        }

        target.getInventory().addItem(relic);
        target.sendMessage(Component.text("Received Soulbound Relic (" + relicType + ") [Order: " + orderId + "]", NamedTextColor.AQUA));
        target.playSound(target.getLocation(), Sound.BLOCK_ENCHANTMENT_TABLE_USE, 1.0f, 1.3f);
        return true;
    }

    private ItemStack createRelic(String type, UUID ownerUuid, String orderId) {
        Material mat;
        String displayName;
        String loreLine;

        switch (type) {
            case "dash_blade" -> {
                mat = Material.NETHERITE_SWORD;
                displayName = "Aether Dash Blade";
                loreLine = "Right-click to dash forward (8s cooldown)";
            }
            case "void_anchor" -> {
                mat = Material.TOTEM_OF_UNDYING;
                displayName = "Void Anchor Totem";
                loreLine = "Saves you from void/fatal fall damage";
            }
            default -> {
                return null;
            }
        }

        ItemStack item = new ItemStack(mat);
        ItemMeta meta = item.getItemMeta();
        meta.displayName(Component.text(displayName, NamedTextColor.LIGHT_PURPLE));
        meta.lore(List.of(
                Component.text(loreLine, NamedTextColor.GRAY),
                Component.text("Soulbound • Order #" + orderId, NamedTextColor.DARK_AQUA)
        ));

        PersistentDataContainer pdc = meta.getPersistentDataContainer();
        pdc.set(relicTypeKey, PersistentDataType.STRING, type);
        pdc.set(ownerUuidKey, PersistentDataType.STRING, ownerUuid.toString());
        pdc.set(orderIdKey, PersistentDataType.STRING, orderId);

        item.setItemMeta(meta);
        return item;
    }

    @EventHandler
    public void onRelicUse(PlayerInteractEvent event) {
        if (event.getAction() != Action.RIGHT_CLICK_AIR && event.getAction() != Action.RIGHT_CLICK_BLOCK) return;
        ItemStack item = event.getItem();
        if (item == null || !item.hasItemMeta()) return;

        PersistentDataContainer pdc = item.getItemMeta().getPersistentDataContainer();
        String type = pdc.get(relicTypeKey, PersistentDataType.STRING);
        if (!"dash_blade".equals(type)) return;

        Player player = event.getPlayer();
        if (!isOwner(pdc, player)) {
            player.sendMessage(Component.text("This relic is soulbound to another player!", NamedTextColor.RED));
            event.setCancelled(true);
            return;
        }

        Instant readyAt = dashCooldown.get(player.getUniqueId());
        if (readyAt != null && Instant.now().isBefore(readyAt)) {
            player.sendMessage(Component.text("Aether Dash is on cooldown!", NamedTextColor.YELLOW));
            return;
        }

        dashCooldown.put(player.getUniqueId(), Instant.now().plusSeconds(8));
        player.setVelocity(player.getLocation().getDirection().multiply(1.6).setY(0.35));
        player.getWorld().spawnParticle(Particle.CLOUD, player.getLocation(), 20, 0.3, 0.3, 0.3, 0.05);
        player.playSound(player.getLocation(), Sound.ENTITY_ENDER_DRAGON_FLAP, 0.8f, 1.5f);
    }

    @EventHandler
    public void onVoidOrFall(EntityDamageEvent event) {
        if (!(event.getEntity() instanceof Player player)) return;
        if (event.getCause() != EntityDamageEvent.DamageCause.VOID
                && event.getCause() != EntityDamageEvent.DamageCause.FALL) {
            return;
        }
        if (player.getHealth() - event.getFinalDamage() > 0) return;

        ItemStack offhand = player.getInventory().getItemInOffHand();
        if (!offhand.hasItemMeta()) return;

        PersistentDataContainer pdc = offhand.getItemMeta().getPersistentDataContainer();
        String type = pdc.get(relicTypeKey, PersistentDataType.STRING);
        if (!"void_anchor".equals(type) || !isOwner(pdc, player)) return;

        event.setCancelled(true);
        Location spawn = player.getWorld().getSpawnLocation();
        player.teleport(spawn);
        player.setFallDistance(0f);
        player.sendMessage(Component.text("Void Anchor Totem rescued you!", NamedTextColor.AQUA));
        player.playSound(spawn, Sound.ITEM_TOTEM_USE, 1.0f, 1.0f);
    }

    private boolean isOwner(PersistentDataContainer pdc, Player player) {
        String owner = pdc.get(ownerUuidKey, PersistentDataType.STRING);
        return owner != null && owner.equals(player.getUniqueId().toString());
    }
}
