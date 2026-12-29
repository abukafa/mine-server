package net.mineserve.common;

import com.google.gson.annotations.SerializedName;
import java.util.List;

/**
 * Shared Redis mc:delivery payload matching docs/contracts/redis-events.md (schema_version = 1).
 */
public record DeliveryEvent(
        @SerializedName("schema_version") int schemaVersion,
        @SerializedName("event_id") String eventId,
        @SerializedName("order_id") String orderId,
        @SerializedName("player_uuid") String playerUuid,
        @SerializedName("player_name") String playerName,
        @SerializedName("target_server") String targetServer,
        @SerializedName("reward_type") String rewardType,
        List<String> commands,
        @SerializedName("issued_at") String issuedAt
) {
    public static final int CURRENT_SCHEMA_VERSION = 1;
}
