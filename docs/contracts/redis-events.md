# Redis Event & Payload Contracts (`schema_version: 1`)

Kontrak ini adalah **Single Source of Truth** antara `apps/web` (TypeScript/Bun) dan `plugins/core-common` (Java 21).

---

## 1. Channel `mc:delivery` (Web → Paper)
Dipublish oleh `apps/web` setelah order tercatat atomik (idempoten) di MySQL.

```json
{
  "schema_version": 1,
  "event_id": "evt_01J...",
  "order_id": "ord_10025",
  "player_uuid": "00000000-0000-0000-0000-000000000000",
  "player_name": "Steve",
  "target_server": "survival",
  "reward_type": "RANK",
  "commands": [
    "lp user Steve parent add vip"
  ],
  "issued_at": "2026-12-29T04:30:00Z"
}
```

### Aturan Idempotensi & Lock
- `plugin-bridge-paper` wajib mengambil Redis distributed lock `lock:delivery:<order_id>` (TTL 60 detik) dan memeriksa key selesai `delivered:<order_id>` sebelum mengeksekusi `commands` di main thread Paper.

---

## 2. Channel `mc:delivery:ack` (Paper → Web)
Dikirim oleh `plugin-bridge-paper` setelah eksekusi reward selesai atau gagal.

```json
{
  "schema_version": 1,
  "event_id": "evt_01J...",
  "order_id": "ord_10025",
  "server_id": "survival",
  "status": "DELIVERED",
  "message": "Executed 1 command(s) successfully",
  "processed_at": "2026-12-29T04:30:01Z"
}
```

---

## 3. Channel `mc:heartbeat` (Paper / Velocity → Web)
Dikirim setiap 15 detik oleh masing-masing node server (`ttl` Redis key `heartbeat:<server_id>` = 45 detik).

```json
{
  "schema_version": 1,
  "server_id": "survival",
  "server_name": "Survival SMP",
  "online_players": 42,
  "max_players": 200,
  "tps": 19.95,
  "status": "ONLINE",
  "timestamp": "2026-12-29T04:30:00Z"
}
```
