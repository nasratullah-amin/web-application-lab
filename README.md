# Web Application Security Testing Lab & Automation Engine

An enterprise-ready security assessment platform and automated vulnerability validation engine mapped directly to the **OWASP Web Security Testing Guide (WSTG v4.2)**.

The platform provides multi-tenant project isolation, rigorous authorization controls (BOLA/IDOR prevention), multi-layer Server-Side Request Forgery (SSRF) defenses, signed cryptographic session management, and structured vulnerability telemetry.

---

## Key Features

- **OWASP WSTG Test Engine:** Automated execution of passive audits and safe active probes covering security headers (`WSTG-CONF-07`), server fingerprinting (`WSTG-INFO-02`), sensitive file exposure (`WSTG-CONF-05`), cookie security attributes (`WSTG-SESS-02`), HTTP verb tampering (`WSTG-APIT-01`), and CORS policy validation (`WSTG-CONF-08`).
- **Strict Authorization & IDOR/BOLA Defenses:** Business-layer access validation ensures users can only view, modify, and execute tests against projects and targets they own, with administrative oversight for authorized personnel.
- **Deep SSRF Protection (`SsrfGuard`):** Multi-tier validation preventing engine abuse against RFC 1918 subnets, IPv4/IPv6 loopbacks, cloud metadata endpoints (`169.254.169.254`, `metadata.google.internal`), unauthorized port ranges, and unapproved protocol schemes.
- **Robust Session & CSRF Security:** Argon2id password hashing, cryptographically random session tokens stored as SHA-256 digests, automatic session rotation upon login, session revocation on password changes, and HMAC-SHA256 signed CSRF protection for all state-changing endpoints.
- **Authoritative PostgreSQL Persistence:** Production architecture utilizing Prisma ORM with typed migrations, relational data integrity, and strict controls preventing silent fallback to ephemeral storage in production environments.
- **Full Docker Support:** Production-hardened multi-stage `Dockerfile` running under a dedicated non-root user, bundled with `docker-compose.yml` featuring PostgreSQL health checks and persistent volume mounts.

---

## Technology Stack

- **Backend:** Node.js (v20+), TypeScript, Express.js
- **Database & ORM:** PostgreSQL 16, Prisma ORM
- **Testing Framework:** Vitest (unit, integration, and security regression suites)
- **Containerization:** Docker, Docker Compose (multi-stage Alpine builds)
- **Frontend / Client:** React 18, Tailwind CSS, Lucide Icons, Vite

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 14+ (or Docker)
- npm 9+

### Local Installation

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <repository-url>
   cd web-appsec-lab
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your PostgreSQL database URL, session secrets, and CSRF secrets.

3. **Initialize database schema and seed data:**
   ```bash
   npx prisma migrate dev --name init_schema
   npx prisma db seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   The application and API will be available at `http://localhost:3000`.

---

## Docker Deployment

To launch the full production environment with PostgreSQL and the security engine container:

```bash
# 1. Build and start services in the background
docker compose up -d --build

# 2. Verify container health
curl -s http://localhost:3000/api/health
```

The application runs inside an isolated container under non-privileged user `appuser` (UID 1001) with persistent volumes mounted for database storage (`postgres_data`) and evidence uploads (`app_uploads`).

---

## Running the Security & Unit Test Suite

The test suite covers authentication lifecycle, session fixation, CSRF middleware, SSRF Guard blocking, file upload security, WSTG engine dispatch, and BOLA/IDOR regression tests.

```bash
# Execute all test suites
npm test
```

Current test status: **42/42 tests passing** across 6 test modules:
- `tests/auth.test.ts` (Authentication, password policy, Argon2id, session lifecycle)
- `tests/csrf.test.ts` (HMAC CSRF tokens, tampering defense, middleware enforcement)
- `tests/ssrf.test.ts` (IPv4 RFC 1918, IPv6, loopbacks, metadata, dangerous schemes, port filtering)
- `tests/rbac-idor.test.ts` (Role-based access control, project boundaries, TestRun BOLA regression)
- `tests/file-security.test.ts` (Path traversal prevention, SHA-256 evidence hashing, file access boundaries)
- `tests/security-engine.test.ts` (Target authorization verification, SSRF engine blocking, WSTG-CONF-08 execution)

---

## Security Test Catalog Reference

| Test Identifier | Category | Test Name | Execution Policy |
|---|---|---|---|
| `WSTG-CONF-07` | Configuration Management | HTTP Strict Transport Security & Security Headers | `SAFE_PASSIVE` |
| `WSTG-INFO-02` | Information Gathering | Web Server & Technology Header Fingerprinting | `SAFE_PASSIVE` |
| `WSTG-CONF-05` | Configuration Management | Sensitive Path & Configuration Exposure Probe | `SAFE_ACTIVE_PROBE` |
| `WSTG-SESS-02` | Session Management | Cookie Security Attributes Audit | `SAFE_PASSIVE` |
| `WSTG-APIT-01` | API Testing | HTTP Methods & Verb Tampering Verification | `SAFE_ACTIVE_PROBE` |
| `WSTG-CONF-08` | Configuration Management | Cross-Origin Resource Sharing (CORS) Validation | `SAFE_PASSIVE` |

---

## Documentation

Comprehensive technical documentation is maintained in the `docs/` directory:

- [System & Security Architecture](docs/ARCHITECTURE.md)
- [Complete API Reference](docs/API.md)
- [Deployment & Operations Guide](docs/DEPLOYMENT.md)

---

## Security & Ethical Testing Policy

This platform is engineered exclusively for authorized security research, educational laboratory training, and defensive posture evaluation. Active test probes must only be executed against targets for which explicit, written authorization has been obtained. Unauthorized port scanning or vulnerability probing against third-party systems is strictly prohibited.
