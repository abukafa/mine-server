# AGENTS.md — MineServe Multi-Agent Monorepo Contract

Dokumen ini adalah kontrak operasional wajib bagi seluruh AI agent yang bekerja di repositori **MineServe** (Platform Multi-Server Minecraft, Web Hub & Creator Marketplace).

---

## 1. Prinsip Utama
1. **Zero-Patch Engine:** `Velocity` dan `Paper` dijalankan via Docker image (`itzg/mc-proxy` & `itzg/minecraft-server`). Jangan memodifikasi kode sumber inti engine.
2. **Single Source of Truth:** Perubahan skema event Redis atau tabel MySQL wajib diperbarui terlebih dahulu di `docs/contracts/` dan disetujui `architect-orchestrator`.
3. **Brand Terpusat:** Nama platform saat ini adalah **MineServe** (`play.mineserve.net`). Semua referensi brand di web wajib mengambil dari konfigurasi terpusat (`apps/web/src/lib/config/brand.ts` / env var) agar mudah diubah di masa depan.

---

## 2. Pembagian Peran & Batas Kepemilikan Direktori

| Agent ID | Direktori yang Boleh Diubah | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| `architect-orchestrator` | `AGENTS.md`, `docs/**`, `package.json` | Memecah tugas, menjaga kontrak Redis/DB lintas Java & TS, review akhir |
| `asset-ui-agent` | `assets/web-ui/**`, `apps/web/static/assets/**` | Slicing `mockup.webp`, SVG logo/ikon, `manifest.json` aset |
| `web-bun-agent` | `apps/web/**` | SvelteKit + Bun, UI identik mockup, Store/Marketplace API, webhook idempoten, Redis publisher |
| `plugin-java-agent` | `plugins/**` | Java 21 + Gradle Kotlin DSL (`core-common`, `plugin-bridge-paper`, `plugin-bridge-velocity`), Redis listener + lock |
| `infra-cicd-agent` | `infra/**`, `.github/workflows/**` | Docker Compose, Caddyfile, `env.example`, template server configs, CI/CD GitHub Actions |
| `qa-security-agent` | `tests/**` (Read-only pada kode produksi) | Audit secret, cek port privat, uji idempotensi webhook, verifikasi `gradle build` & `bun run build` |

---

## 3. Larangan Keras
- Jangan pernah memodifikasi kode sumber Velocity/Paper.
- Jangan pernah mengekspos port `mysql:3306`, `redis:6379`, atau server Paper (`25566`, `25567`) ke publik (`0.0.0.0`) di `infra/docker-compose.yml`.
- Jangan pernah melakukan commit file `.env`, credential, atau token produksi ke Git.
- Jangan melanggar batas direktori antar-agent tanpa persetujuan `architect-orchestrator`.

---

## 4. Protokol Serah-Terima (Hand-off Protocol)
1. **Plan:** `architect-orchestrator` menetapkan kontrak data & Definition of Done.
2. **Parallel Build:** `asset-ui-agent`, `web-bun-agent`, `plugin-java-agent`, dan `infra-cicd-agent` bekerja di area masing-masing.
3. **Verify:** `qa-security-agent` menjalankan `bun run check && bun run build`, `./gradlew test build`, serta audit keamanan.
4. **Deploy:** Merge ke `main` memicu `.github/workflows/cd-vps.yml`.
