package net.mineserve.common;

import com.google.gson.Gson;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class DeliveryEventTest {
    private final Gson gson = new Gson();

    @Test
    void serializesAndDeserializesContractV1() {
        DeliveryEvent event = new DeliveryEvent(
                DeliveryEvent.CURRENT_SCHEMA_VERSION,
                "evt_123",
                "ord_10025",
                "00000000-0000-0000-0000-000000000001",
                "Steve",
                "survival",
                "RANK",
                List.of("lp user Steve parent add vip"),
                "2026-12-29T06:00:00Z"
        );

        String json = gson.toJson(event);
        assertTrue(json.contains("\"schema_version\":1"));
        assertTrue(json.contains("\"order_id\":\"ord_10025\""));

        DeliveryEvent parsed = gson.fromJson(json, DeliveryEvent.class);
        assertEquals(event, parsed);
    }
}
