# Deployment & Operations Guide

This guide describes how to deploy, configure, and operate the **Web Application Security Testing Lab & Automation Engine** using Docker, Docker Compose, or manual bare-metal setups.

---

## 1. Quickstart with Docker Compose

The simplest and most reliable deployment method is via Docker Compose, which boots an isolated PostgreSQL 16 database and the production Node.js application container.

```bash
# 1. Clone repository and navigate to root directory
cd web-appsec-lab

# 2. Copy environment template and adjust secrets
cp .env.example .env

# 3. Build containers and launch daemon
docker compose up -d --build

# 4. Apply database migrations and seed initial tests and users
docker compose exec app npx prisma migrate deploy
docker compose exec app npx prisma db seed

# 5. Verify service health
curl -s http://localhost:3000/api/health | jq .
```

---

## 2. Docker Architecture & Hardening

The provided `Dockerfile` follows enterprise container security best practices:

- **Multi-Stage Build:**
  - `deps`: Installs full build dependencies.
  - `builder`: Generates Prisma client bindings and bundles the client and server into a self-contained `dist/server.cjs`.
  - `runner`: Lightweight Alpine runtime containing only production assets and pruned production dependencies.
- **Non-Root Execution:** Runs under dedicated system user `appuser` (UID: 1001) and group `appgroup` (GID: 1001).
- **Filesystem Security:** Writable storage is strictly isolated to `/app/uploads`. The application codebase is immutable at runtime.
- **Automated Healthcheck:** Queries `/api/health` every 15 seconds to monitor database connectivity and process responsiveness.

---

## 3. Environment Configuration Reference

All settings can be configured via environment variables or `.env`:

| Variable | Default | Purpose | Production Requirement |
|---|---|---|---|
| `NODE_ENV` | `development` | Runtime environment (`development`, `production`, `test`) | Set to `production` |
| `PORT` | `3000` | HTTP listener port | Must remain `3000` |
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string with schema | Required; point to authoritative DB |
| `REQUIRE_POSTGRES` | `false` | When `true`, refuses startup if PostgreSQL fails | Set to `true` in production |
| `ALLOW_IN_MEMORY_DB` | `true` | Permits in-memory fallback if DB is unreachable | Set to `false` in production |
| `SESSION_SECRET` | *(placeholder)* | Secret for session signing | Minimum 32 random characters |
| `CSRF_SECRET` | *(placeholder)* | Secret for HMAC-SHA256 CSRF verification | Minimum 32 random characters |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed Cross-Origin origin header | Set to domain of frontend client |
| `UPLOAD_DIR` | `./uploads` | Storage directory for evidence files | Persistent volume mount |
| `SECURITY_ENGINE_TIMEOUT_MS` | `5000` | Max timeout per outbound security test probe | 5000 - 15000ms |

---

## 4. Database Setup, Migrations & Seeding

### Initial Schema Migration
```bash
npx prisma migrate dev --name init_schema
```

### Production Migration Deployment
```bash
npx prisma migrate deploy
```

### Seeding Catalog & Default Accounts
```bash
npx prisma db seed
```

Default seeded credentials (for initial development/testing only):
- **Administrator:** `admin@lab.internal` / `AdminSecurePass123!`
- **Researcher:** `researcher@lab.internal` / `ResearcherPass123!`
- **Security Analyst:** `analyst@lab.internal` / `AnalystPass123!`

*Security Note: Change all default passwords immediately after initial deployment.*

---

## 5. Running Tests

Execute the automated Vitest test suite covering Authentication, CSRF, SSRF Guard, File Security, Engine Mappings, and BOLA/IDOR regression tests:

```bash
npm test
```
