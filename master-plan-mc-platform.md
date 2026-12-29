# Master Plan: Platform Multi-Server Minecraft (Monorepo)

Dokumen ini adalah panduan arsitektur, roadmap MVP, konfigurasi VPS/Docker, pipeline CI/CD, dan instruksi sistem **multi-agent** untuk mengembangkan platform jaringan Minecraft multi-server beserta ekosistem web/marketplace-nya.

---

## 1. Visi & Prinsip Arsitektur

1. **Fork Tetap Utuh (Zero-Patch Engine):**
   - `Velocity` (proxy) dan `Paper` (game server) dijalankan sebagai *runtime* siap pakai melalui Docker image (`itzg/mc-proxy` & `itzg/minecraft-server`).
   - Tidak memodifikasi kode sumber inti Paper/Velocity agar *upgrade* versi Minecraft tetap murah dan bebas konflik.
2. **Satu Monorepo, Efisiensi Tinggi:**
   - Menyatukan layanan web/API (Bun + Svelte), plugin Java (Gradle multi-project), infrastruktur Docker, dan aset ringan dalam satu repositori agar kontrak data, CI/CD, dan koordinasi multi-agent konsisten.
3. **MVP & CI/CD Sejak Fase Awal:**
   - Fokus fase awal: jaringan multi-server stabil di VPS, sinkronisasi rank/ekonomi terpusat, plugin *bridge* dasar, web katalog/store MVP, dan pipeline build → deploy otomatis.
4. **Pemisahan Tanggung Jawab Data:**
   - **MySQL / MariaDB** (atau PostgreSQL): sumber kebenaran (*source of truth*) untuk akun, rank, transaksi, katalog, dan saldo.
   - **Redis**: *cache*, *pub/sub* pengiriman perintah/item *real-time*, dan *distributed lock* untuk mencegah *race condition* atau duplikasi item saat pemain berpindah server.
   - **Game Server (JVM)**: fokus menjalankan *game loop*, *chunk*, fisika, dan *event* plugin.

---

## 2. Tech Stack Utama

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Game Proxy (Fork)** | Velocity (`itzg/mc-proxy`) | Pintu gerbang publik (`:25565`), routing pemain antar-server, validasi sesi |
| **Game Engine (Fork)** | Paper (`itzg/minecraft-server`) | Server Lobby & Survival/Mode Game, memuat plugin `.jar` |
| **Game Plugins** | **Java 21 + Gradle (Kotlin DSL)** | Fitur custom, *bridge* ke backend/Redis, ekonomi, sistem bounty/mini-game |
| **Web & API** | **Bun + SvelteKit (TypeScript)** | Web utama, katalog, marketplace, dashboard admin, & REST/Webhook API (digabung dalam satu app full-stack SvelteKit di atas Bun untuk efisiensi MVP) |
| **Database & Cache** | MySQL 8 + Redis 7 | Persistensi terpusat & komunikasi *real-time* antar-server |
| **Infrastruktur** | VPS + Docker Compose + Caddy/Nginx | Isolasi layanan, SSL otomatis, *volume mount* data dunia & plugin |
| **CI/CD** | GitHub Actions | Build Gradle (`.jar`), typecheck/build SvelteKit (Bun), deploy SSH/Docker ke VPS |

---

## 3. Struktur Direktori Monorepo

```text
mc-platform/
├── apps/
│   └── web/                      # SvelteKit + Bun (Frontend, Store, Dashboard, API Routes, Webhook)
│       ├── src/
│       │   ├── routes/           # Halaman web + endpoint /api/*
│       │   └── lib/              # DB client, Redis publisher, auth, UI components
│       ├── package.json
│       └── Dockerfile
│
├── plugins/                      # Java Gradle Multi-Project (kode plugin terpisah dari fork)
│   ├── settings.gradle.kts
│   ├── build.gradle.kts
│   ├── core-common/              # Shared DTO, schema Redis event, utilitas (dipakai bersama)
│   ├── plugin-bridge-paper/      # Bridge API/Redis untuk server Paper (eksekusi rank/item/bounty)
│   └── plugin-bridge-velocity/   # Bridge/routing utility untuk Velocity proxy
│
├── infra/
│   ├── docker-compose.yml        # Orkestrasi VPS (Velocity, Lobby, Survival, Web, MySQL, Redis, Caddy)
│   ├── Caddyfile                 # Reverse proxy HTTPS (80/443 -> apps/web)
│   ├── env.example               # Template variabel lingkungan (tanpa secret asli)
│   └── configs/                  # Template konfigurasi non-secret (velocity.toml, paper-defaults)
│
├── assets/
│   └── resource-pack/            # Sumber aset visual/Blockbench (opsional, di-host terpisah)
│
├── .github/
│   └── workflows/
│       ├── ci.yml                # Validasi PR: build Java + check/build Bun/SvelteKit
│       └── cd-vps.yml            # Build artefak, push image/jar, & deploy otomatis ke VPS
│
├── AGENTS.md                     # Kontrak & instruksi operasional multi-agent
├── bun.lockb
└── package.json                  # Workspace scripts (lint, dev, build)
```

---

## 4. Arsitektur Komunikasi & Alur Data

```text
[Browser: Pemain / Admin] ──(HTTPS :443)──► [Caddy] ──► [apps/web (SvelteKit + Bun)]
                                                              │        │
                                                    MySQL     ▼        ▼  Redis Pub/Sub
                                                 [mysql:3306]   [redis:6379]
                                                                       │
                                                       event delivery  │ (tanpa edit fork)
                                                                       ▼
[Minecraft Client] ──(:25565)──► [velocity] ──► [lobby / survival (Paper JVM)]
                                    ▲                 └── plugins/core-bridge.jar
                                    └── plugins/velocity-bridge.jar
```

- **Aturan Port & Keamanan VPS:**
  - Publik: hanya `25565` (Velocity), `80` & `443` (Caddy).
  - Privat (Docker internal network): `mysql:3306`, `redis:6379`, `lobby:25566`, `survival:25567`, `web:3000`.
- **Alur Pembelian/Order (MVP):**
  1. Webhook pembayaran masuk ke `apps/web/src/routes/api/webhooks/...`.
  2. Status order dicatat atomik di MySQL (idempoten).
  3. `apps/web` mem-publish event ke channel Redis `mc:delivery`.
  4. `plugin-bridge-paper` menerima event, memvalidasi lock Redis, mengeksekusi reward ke UUID pemain, lalu mengirim ACK.

---

## 5. Roadmap Implementasi (Fokus MVP + CI/CD Awal)

### Fase 0 — Pondasi Monorepo & VPS (Hari 1–3)
- Inisialisasi struktur monorepo (`apps/web`, `plugins/`, `infra/`, `.github/workflows/`).
- Siapkan VPS: install Docker & Docker Compose, konfigurasi firewall (UFW: buka 22, 80, 443, 25565).
- Jalankan `infra/docker-compose.yml` awal: `velocity`, `lobby`, `mysql`, `redis`.
- Aktifkan `forwarding` modern Velocity ↔ Paper menggunakan `VELOCITY_SECRET` dari `.env`.

### Fase 1 — CI/CD Berjalan Otomatis (Hari 4–7)
- Buat `ci.yml`: setiap PR menjalankan `gradle build` (Java) dan `bun install && bun run check && bun run build` (SvelteKit).
- Buat `cd-vps.yml`: saat merge ke `main`:
  1. Build `.jar` plugin dari `plugins/` → salin ke volume `data/lobby/plugins/` & `data/survival/plugins/` via `scp`/`rsync` (atau GHCR).
  2. Build Docker image `apps/web` → push ke GHCR → `docker compose pull && docker compose up -d web` di VPS.
  3. Restart selektif kontainer game jika ada pembaruan `.jar`.

### Fase 2 — MVP Game & Plugin Dasar (Minggu 2)
- Pasang plugin komunitas siap pakai di volume server: `LuckPerms` (konek ke MySQL), `Vault`, `EssentialsX`, `WorldGuard`.
- Bangun `core-common` (skema JSON event Redis) + `plugin-bridge-paper` (listener `mc:delivery` & command sinkronisasi status).
- Uji pindah server `lobby` ↔ `survival` dengan rank & saldo konsisten.

### Fase 3 — MVP Web & Integrasi Store (Minggu 3–4)
- Halaman utama server, status online pemain (sederhana via Redis heartbeat dari plugin), katalog rank/item, dan form checkout/webhook dummy → payment gateway.
- Dashboard admin minimal: daftar order, tombol *resend delivery*, dan status node server.

### Fase 4 — Ekspansi & Mode Unik (Pasca-MVP)
- Tambah server game baru (misal Bounty / RP / GTA ringan) sebagai service Docker baru tanpa menyentuh kode fork.
- Tambah Redis rate-limit, backup otomatis MySQL & folder `world/` ke object storage, serta monitoring (Prometheus/Grafana ringan atau Uptime Kuma).

---

## 6. Template Dasar `infra/docker-compose.yml`

```yaml
services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - web

  web:
    image: ghcr.io/ORG/mc-platform-web:latest
    restart: unless-stopped
    env_file: .env
    depends_on:
      - mysql
      - redis

  velocity:
    image: itzg/mc-proxy
    restart: unless-stopped
    ports:
      - "25565:25565"
    environment:
      TYPE: VELOCITY
      MEMORY: 1G
    volumes:
      - ./data/velocity:/server
    mem_limit: 1536m

  lobby:
    image: itzg/minecraft-server
    restart: unless-stopped
    environment:
      EULA: "TRUE"
      TYPE: PAPER
      MEMORY: 2G
    volumes:
      - ./data/lobby:/data
    mem_limit: 2800m
    depends_on:
      - mysql
      - redis

  survival:
    image: itzg/minecraft-server
    restart: unless-stopped
    environment:
      EULA: "TRUE"
      TYPE: PAPER
      MEMORY: 4G
    volumes:
      - ./data/survival:/data
    mem_limit: 5200m
    depends_on:
      - mysql
      - redis

  mysql:
    image: mysql:8.0
    restart: unless-stopped
    environment:
      MYSQL_DATABASE: ${MYSQL_DATABASE}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
    volumes:
      - ./data/mysql:/var/lib/mysql

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - ./data/redis:/data

volumes:
  caddy_data:
  caddy_config:
```

> **Catatan Memori:** Selalu atur `mem_limit` kontainer ~25–30% lebih besar daripada nilai `MEMORY` (`-Xmx`) JVM agar terhindar dari OOM Kill mendadak.

---

## 7. Instruksi Sistem Multi-Agent (Untuk Pengembangan Konsisten & Scalable)

Salin bagian ini ke file `AGENTS.md` di root monorepo. Setiap AI agent yang bekerja di repositori ini **wajib** mengikuti pembagian peran, batas direktori, dan protokol serah-terima di bawah agar perubahan tidak saling bentrok.

### 7.1 Daftar Peran Agent & Batas Kepemilikan

| Agent ID | Peran | Direktori yang Boleh Diubah | Tanggung Jawab Utama |
| :--- | :--- | :--- | :--- |
| `architect-orchestrator` | Koordinator & Reviewer | `AGENTS.md`, `docs/`, kontrak API/Redis | Memecah tugas, menjaga konsistensi skema data lintas Java & TS, review PR akhir |
| `plugin-java-agent` | Minecraft Plugin Dev | `plugins/**` | Kode Java 21, Gradle multi-project, event Paper/Velocity, Redis listener/lock, unit test |
| `web-bun-agent` | Full-Stack Web Dev | `apps/web/**` | SvelteKit, Bun runtime, REST/Webhook API, skema DB/migrasi, UI katalog & dashboard |
| `infra-cicd-agent` | DevOps & SRE | `infra/**`, `.github/workflows/**` | Docker Compose, Caddyfile, GitHub Actions CI/CD, skrip backup, batas resource VPS |
| `qa-security-agent` | QA & Security Auditor | Read-only + `tests/**` | Verifikasi idempotensi webhook, cek kebocoran secret, validasi port privat, uji regresi |

### 7.2 Aturan Kontrak Lintas-Agent (Wajib)
1. **Single Source of Truth untuk Event & DTO:**
   - Setiap perubahan payload event Redis (mis. `mc:delivery`, `mc:heartbeat`) **harus** disetujui `architect-orchestrator` dan didokumentasikan versi skemanya (`schema_version: 1`) sebelum `plugin-java-agent` dan `web-bun-agent` mengimplementasikan kode.
2. **Larangan Keras:**
   - Jangan pernah memodifikasi kode sumber Velocity/Paper (tidak boleh ada fork patch).
   - Jangan pernah mengekspos port `mysql`, `redis`, atau server Paper ke `0.0.0.0` di `docker-compose.yml`.
   - Jangan pernah melakukan commit file `.env`, credential, atau token produksi ke Git.
3. **Alur Kerja Standar (Hand-off Protocol):**
   - **Langkah 1 (Plan):** `architect-orchestrator` menulis spesifikasi singkat: tujuan, file yang disentuh, kontrak data, dan kriteria selesai (*Definition of Done*).
   - **Langkah 2 (Parallel Build):** `plugin-java-agent`, `web-bun-agent`, dan `infra-cicd-agent` mengerjakan di branch terpisah sesuai batas direktori masing-masing.
   - **Langkah 3 (Verify):** `qa-security-agent` memverifikasi build CI (`gradle build`, `bun run build`, validasi `docker compose config`) dan checklist keamanan.
   - **Langkah 4 (Merge & Deploy):** Merge ke `main` memicu `cd-vps.yml` otomatis.

### 7.3 Prompt Sistem Siap Pakai untuk Masing-Masing Agent

```markdown
### Prompt: architect-orchestrator
Kamu adalah Lead Architect untuk monorepo platform multi-server Minecraft (Paper + Velocity di Docker VPS, plugin Java 21 + Gradle, web SvelteKit + Bun, MySQL + Redis). Tugasmu memecah fitur menjadi tugas kecil berfokus MVP, menjaga kontrak skema event Redis/DB tetap sinkron antara `plugins/` dan `apps/web/`, serta memastikan tidak ada agent yang melanggar batas direktori atau memodifikasi fork engine.

### Prompt: plugin-java-agent
Kamu hanya mengelola folder `plugins/**` (Java 21, Gradle Kotlin DSL, Paper API & Velocity API). Tulis plugin yang modular, non-blocking untuk operasi I/O (gunakan async scheduler untuk DB/Redis/HTTP), selalu gunakan distributed lock saat memproses reward/transaksi, dan pastikan `gradle build` lolos sebelum selesai.

### Prompt: web-bun-agent
Kamu hanya mengelola folder `apps/web/**` (SvelteKit + Bun + TypeScript). Prioritaskan efisiensi MVP: gunakan server routes SvelteKit sebagai API/webhook. Pastikan semua endpoint pembayaran bersifat idempoten, validasi input ketat, dan tidak memblokir respons HTTP saat menunggu konfirmasi game server (gunakan Redis Pub/Sub).

### Prompt: infra-cicd-agent
Kamu hanya mengelola `infra/**` dan `.github/workflows/**`. Jaga agar hanya port 80, 443, dan 25565 yang terbuka ke publik. Gunakan `mem_limit` di atas nilai `-Xmx` JVM, mount seluruh data persisten (`world/`, `plugins/`, `mysql`, `redis`), dan pastikan pipeline CI/CD gagal cepat (*fail-fast*) bila build Java atau Bun error.

### Prompt: qa-security-agent
Kamu bertindak sebagai auditor kualitas dan keamanan. Jangan mengubah kode produksi tanpa instruksi. Periksa: (1) apakah ada secret/password di Git, (2) apakah port DB/Redis/Paper terekspos publik, (3) apakah webhook/reward berpotensi duplikasi item (*race condition*), dan (4) apakah semua workflow CI lolos.
```

---

## 8. Checklist Definition of Done (MVP Siap Rilis)

- [ ] VPS hanya membuka port `22`, `80`, `443`, dan `25565`.
- [ ] Pemain bisa login ke `IP:25565` (Velocity) dan berpindah `Lobby` ↔ `Survival`.
- [ ] `LuckPerms` menggunakan MySQL terpusat dan rank sinkron di semua node.
- [ ] `apps/web` (SvelteKit + Bun) berjalan di balik HTTPS (Caddy).
- [ ] Webhook order → MySQL → Redis `mc:delivery` → `plugin-bridge-paper` berhasil memberikan item/rank tanpa duplikasi.
- [ ] GitHub Actions `ci.yml` dan `cd-vps.yml` berjalan hijau pada branch `main`.
