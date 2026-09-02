# System & Security Architecture

The **Web Application Security Testing Lab & Automation Engine** is an enterprise-grade platform designed for authorized security assessments, continuous vulnerability discovery, and OWASP Web Security Testing Guide (WSTG) compliance validation.

---

## 1. High-Level System Architecture

```
[ Client / Browser / API Consumer ]
              │
              │  HTTPS + HTTP-Only Strict Session Cookies + Double-Submit CSRF Header
              ▼
   ┌────────────────────────────────────────────────────────┐
   │                  Express Reverse Proxy Layer           │
   │  - Strict Content Security Policy & Security Headers   │
   │  - Strict Same-Origin / Configured CORS Filter         │
   │  - Global Rate Limiter & Body Payload Size Constraints │
   └──────────────────────────┬─────────────────────────────┘
                              │
                              ▼
   ┌────────────────────────────────────────────────────────┐
   │             Security & Authorization Pipeline          │
   │  - Cryptographic Session Validator (SHA-256 in DB)     │
   │  - HMAC-SHA256 Double-Submit CSRF Token Verifier       │
   │  - Role-Based Access Control (RBAC) (USER/RESEARCH/ADM)│
   │  - Object-Level Ownership & BOLA/IDOR Access Enforcer  │
   └──────────────────────────┬─────────────────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
   ┌──────────────────────────┐   ┌──────────────────────────┐
   │     Business Services    │   │  Security Test Engine    │
   │  - Project Management    │   │  - Target Scope Auth     │
   │  - Target Inventory      │   │  - Deep SSRF Guard       │
   │  - Findings & Reports    │   │  - WSTG Test Dispatchers │
   │  - Evidence File Vault   │   │  - Structured Findings   │
   └──────────┬───────────────┘   └──────────┬───────────────┘
              │                              │
              ├──────────────────────────────┘
              ▼
   ┌────────────────────────────────────────────────────────┐
   │                 Data Persistence Layer                 │
   │  - Authoritative PostgreSQL via Prisma ORM             │
   │  - Deterministic In-Memory Store (Explicit Test Mode)  │
   │  - Append-Only Immutable Security Audit Log            │
   └────────────────────────────────────────────────────────┘
```

---

## 2. Threat Model & Security Boundaries

### 2.1 Asset Sensitivity
- **User Credentials:** Stored using high-iteration Argon2id hashes with unique cryptographically random salts.
- **Session Keys:** 256-bit entropy random tokens; only SHA-256 hashes are stored in the database.
- **Security Assessment Findings:** Vulnerabilities identified across targets are strictly tenant-isolated to the owning organization/project.
- **Audit Logs:** Immutable audit trail recording all authentication events, privilege usage, test executions, and target scope changes.

### 2.2 Attack Surface Defenses
1. **Broken Object-Level Authorization (BOLA / IDOR):**
   - Every service operation (`ProjectService`, `TargetService`, `TestRunService`, `FindingService`, `ReportService`, `FileService`) strictly validates user ownership and permissions at the business layer prior to querying or mutating database records.
   - Cross-project access by non-admin users triggers immediate `FORBIDDEN_PROJECT_ACCESS` exceptions and emits security audit log entries.
2. **Server-Side Request Forgery (SSRF):**
   - Testing engines are inherently susceptible to SSRF when probing remote endpoints.
   - The platform routes every outbound network probe through `SsrfGuard`, enforcing DNS resolution, blocking private RFC 1918 subnets, loopbacks (`127.0.0.1`, `::1`), link-local metadata endpoints (`169.254.169.254`), non-HTTP schemes (`file://`, `gopher://`, `dict://`), and unapproved network ports.
3. **Cross-Site Request Forgery (CSRF):**
   - State-changing HTTP requests (`POST`, `PUT`, `DELETE`, `PATCH`) require an `x-csrf-token` header containing a valid HMAC-SHA256 signature calculated against a secure server secret.
4. **Session Management:**
   - Sessions are rotated upon every successful authentication to eliminate Session Fixation vulnerabilities.
   - Session cookies utilize `HttpOnly`, `SameSite=Lax`, and `Secure` (production) attributes.
   - Changing user password automatically revokes all existing active sessions.

---

## 3. OWASP WSTG Test Catalog & Execution Engine

The security testing engine implements passive inspection and safe active probes mapped directly to OWASP Web Security Testing Guide v4.2 specifications:

| WSTG ID | Test Name | Policy | Objective & Scope |
|---|---|---|---|
| **WSTG-CONF-07** | HTTP Strict Transport Security & Security Headers | `SAFE_PASSIVE` | Verifies HSTS, Content-Security-Policy (CSP), X-Content-Type-Options, X-Frame-Options, and Referrer-Policy. |
| **WSTG-INFO-02** | Fingerprint Web Server & Technology Disclosures | `SAFE_PASSIVE` | Identifies server banners, `X-Powered-By` disclosures, and framework versions. |
| **WSTG-CONF-05** | Sensitive Path & Configuration Exposure Probe | `SAFE_ACTIVE_PROBE` | Probes for exposed administrative panels, `.env` configuration files, and `.git/HEAD` repository leaks. |
| **WSTG-SESS-02** | Cookie Security Attributes Verification | `SAFE_PASSIVE` | Validates `HttpOnly`, `Secure`, and `SameSite` flags on all `Set-Cookie` directives. |
| **WSTG-APIT-01** | HTTP Methods & Verb Tampering Verification | `SAFE_ACTIVE_PROBE` | Tests for dangerous HTTP verbs (`TRACE`, `DEBUG`, arbitrary verbs) and verifies `OPTIONS` responses. |
| **WSTG-CONF-08** | Cross-Origin Resource Sharing (CORS) Policy Validation | `SAFE_PASSIVE` | Evaluates dynamic origin reflection, wildcard CORS with credentials, and `null` origin trust. |

### Pre-Execution Prerequisites
Before any test is dispatched:
1. The project must be resolved and verified for user access.
2. The target must belong to the project.
3. The target's `authorizationStatus` must be `AUTHORIZED`. Targets in `PENDING` or `REVOKED` state are blocked from execution.
4. The target URL is parsed and resolved through `SsrfGuard`.

---

## 4. Database Architecture & Persistence Strategy

### Authoritative PostgreSQL Database
In standard and production deployments, PostgreSQL is the authoritative datastore managed through Prisma ORM migrations.
- **Relational Integrity:** Foreign key cascades, unique constraints on emails and sessions, and typed status enumerations.
- **No Silent Fallback in Production:** If PostgreSQL fails to connect when `NODE_ENV=production` or `REQUIRE_POSTGRES=true`, the application immediately halts startup to prevent silent data loss or ephemeral state bifurcations.

### Explicit In-Memory Store Mode
- An in-memory data store is provided strictly for continuous integration testing and offline development where a live PostgreSQL instance is not provisioned.
- When running in in-memory mode, `/api/health` indicates `mode: "in_memory_ephemeral"` with an explicit degradation notice.
