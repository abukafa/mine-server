package net.mineserve.examples.chronobounty;

import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.Sound;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.PlayerDeathEvent;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.SkullMeta;
import org.bukkit.plugin.java.JavaPlugin;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * ChronoBounty: Timed bounty contracts with survival interest & store-purchasable immunity shields.
 */
public final class ChronoBountyPlugin extends JavaPlugin implements Listener, CommandExecutor {

    public record BountyContract(UUID targetId, String targetName, double reward, Instant expiresAt) {}

    private final Map<UUID, BountyContract> activeBounties = new ConcurrentHashMap<>();
    private final Map<UUID, Instant> immunityUntil = new ConcurrentHashMap<>();

    @Override
    public void onEnable() {
        Bukkit.getPluginManager().registerEvents(this, this);
        var cmd = getCommand("chronobounty");
        if (cmd != null) {
            cmd.setExecutor(this);
        }

        // Check expired bounties every 5 seconds (100 ticks)
        Bukkit.getScheduler().runTaskTimer(this, this::tickExpiredBounties, 100L, 100L);
        getLogger().info("ChronoBounty enabled.");
    }

    private void tickExpiredBounties() {
        Instant now = Instant.now();
        activeBounties.entrySet().removeIf(entry -> {
            BountyContract contract = entry.getValue();
            if (now.isBefore(contract.expiresAt())) {
                return false;
            }
            Player survivor = Bukkit.getPlayer(contract.targetId());
            if (survivor != null && survivor.isOnline()) {
                survivor.sendMessage(Component.text(
                        "You survived your bounty! Bonus reward: " + String.format("%.0f", contract.reward() * 1.25),
                        NamedTextColor.GOLD
                ));
                survivor.playSound(survivor.getLocation(), Sound.UI_TOAST_CHALLENGE_COMPLETE, 1.0f, 1.2f);
            }
            return true;
        });
    }

    @EventHandler
    public void onPlayerDeath(PlayerDeathEvent event) {
        Player victim = event.getEntity();
        BountyContract contract = activeBounties.remove(victim.getUniqueId());
        if (contract == null) return;

        Player killer = victim.getKiller();
        if (killer == null) return;

        victim.getWorld().strikeLightningEffect(victim.getLocation());

        ItemStack trophy = new ItemStack(Material.PLAYER_HEAD);
        SkullMeta meta = (SkullMeta) trophy.getItemMeta();
        meta.setOwningPlayer(victim);
        meta.displayName(Component.text("Bounty Trophy: " + victim.getName(), NamedTextColor.RED));
        trophy.setItemMeta(meta);
        killer.getInventory().addItem(trophy);

        Bukkit.broadcast(Component.text(
                "[ChronoBounty] " + killer.getName() + " claimed " + victim.getName()
                        + "'s bounty (" + String.format("%.0f", contract.reward()) + " coins)!",
                NamedTextColor.YELLOW
        ));
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (args.length == 0) {
            sender.sendMessage(Component.text("Usage: /chronobounty <place|grant-immunity|status> ...", NamedTextColor.GRAY));
            return true;
        }

        String sub = args[0].toLowerCase();
        switch (sub) {
            case "grant-immunity" -> {
                if (!sender.hasPermission("chronobounty.admin")) {
                    sender.sendMessage(Component.text("Admin permission required.", NamedTextColor.RED));
                    return true;
                }
                if (args.length < 3) return false;
                Player target = Bukkit.getPlayerExact(args[1]);
                long minutes = parsePositiveLong(args[2], 60L);
                if (target != null) {
                    immunityUntil.put(target.getUniqueId(), Instant.now().plus(Duration.ofMinutes(minutes)));
                    activeBounties.remove(target.getUniqueId());
                    target.sendMessage(Component.text(
                            "Store Reward Activated: Bounty Immunity Shield for " + minutes + "m!",
                            NamedTextColor.GREEN
                    ));
                }
                return true;
            }
            case "place" -> {
                if (args.length < 3) return false;
                Player target = Bukkit.getPlayerExact(args[1]);
                if (target == null) {
                    sender.sendMessage(Component.text("Target player must be online.", NamedTextColor.RED));
                    return true;
                }
                Instant immune = immunityUntil.get(target.getUniqueId());
                if (immune != null && Instant.now().isBefore(immune)) {
                    sender.sendMessage(Component.text(target.getName() + " has an active Immunity Shield!", NamedTextColor.AQUA));
                    return true;
                }
                double amount = Math.max(100.0, parsePositiveDouble(args[2], 500.0));
                BountyContract contract = new BountyContract(
                        target.getUniqueId(),
                        target.getName(),
                        amount,
                        Instant.now().plus(Duration.ofMinutes(15))
                );
                activeBounties.put(target.getUniqueId(), contract);
                Bukkit.broadcast(Component.text(
                        "[ChronoBounty] 15m bounty of " + String.format("%.0f", amount)
                                + " placed on " + target.getName() + "!",
                        NamedTextColor.GOLD
                ));
                return true;
            }
            case "status" -> {
                sender.sendMessage(Component.text("Active Bounties: " + activeBounties.size(), NamedTextColor.GOLD));
                return true;
            }
            default -> {
                return false;
            }
        }
    }

    private long parsePositiveLong(String raw, long fallback) {
        try {
            return Math.max(1L, Long.parseLong(raw.replaceAll("[^0-9]", "")));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }

    private double parsePositiveDouble(String raw, double fallback) {
        try {
            return Math.max(1.0, Double.parseDouble(raw));
        } catch (NumberFormatException ex) {
            return fallback;
        }
    }
}
