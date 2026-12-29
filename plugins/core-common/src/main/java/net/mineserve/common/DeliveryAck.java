package net.mineserve.common;

import com.google.gson.annotations.SerializedName;

/**
 * Shared Redis mc:delivery:ack payload matching docs/contracts/redis-events.md (schema_version = 1).
 */
public record DeliveryAck(
        @SerializedName("schema_version") int schemaVersion,
        @SerializedName("event_id") String eventId,
        @SerializedName("order_id") String orderId,
        @SerializedName("server_id") String serverId,
        String status,
        String message,
        @SerializedName("processed_at") String processedAt
) {}
