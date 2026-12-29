package net.mineserve.common;

import com.google.gson.annotations.SerializedName;

/**
 * Shared Redis mc:heartbeat payload matching docs/contracts/redis-events.md (schema_version = 1).
 */
public record ServerHeartbeat(
        @SerializedName("schema_version") int schemaVersion,
        @SerializedName("server_id") String serverId,
        @SerializedName("server_name") String serverName,
        @SerializedName("online_players") int onlinePlayers,
        @SerializedName("max_players") int maxPlayers,
        double tps,
        String status,
        String timestamp
) {}
