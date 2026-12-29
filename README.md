# MineServe

**MineServe** adalah platform **Multi-Server Minecraft, Web Hub & Creator Marketplace** (`play.mineserve.net`) yang menghubungkan ekosistem web store/marketplace dengan jaringan server Minecraft secara real-time melalui Redis dan MySQL.

![MineServe Mockup](./mockup.webp)

## Arsitektur Singkat

- **`apps/web`** — Web Hub & Creator Marketplace berbasis **SvelteKit** (Svelte 5 + TypeScript + Bun), lengkap dengan Store API, Google OAuth, MySQL, dan Redis publisher.
- **`plugins/`** — Modul plugin **Java 21** (Gradle Kotlin DSL) untuk jembatan Velocity & Paper (`core-common`, `plugin-bridge-velocity`, `plugin-bridge-paper`) serta contoh plugin gameplay.
- **`infra/`** — Konfigurasi **Docker Compose** (Velocity, Paper, MySQL 8, Redis, Caddy) dan template konfigurasi server.
- **`docs/contracts/`** — Kontrak skema event Redis dan database lintas layanan.

## Perintah Pengembangan

```bash
# Menjalankan web development server
bun run dev:web

# Type-check & svelte-check
bun run check:web

# Build web production
bun run build:web

# Menjalankan unit test web
bun run test:web

# Build plugin Java
bun run build:plugins
```
