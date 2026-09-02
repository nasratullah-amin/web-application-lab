# API Reference Specification

All API endpoints are mounted under `/api` and consume/produce `application/json` (except file downloads and multipart uploads).

---

## 1. Authentication & Session Endpoints

### `POST /api/auth/register`
Creates a new user account and returns the initial session.
- **Access:** Public
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "email": "analyst@lab.internal",
    "password": "StrongPassword123!",
    "displayName": "Security Analyst"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "user": {
      "id": "uuid",
      "email": "analyst@lab.internal",
      "displayName": "Security Analyst",
      "role": "USER",
      "status": "ACTIVE",
      "permissions": ["project:create", "project:read", ...]
    },
    "csrfToken": "timestamp:random:hmac_signature"
  }
  ```
- **Cookies Set:** `appsec_session` (HttpOnly, SameSite=Lax), `appsec_csrf`

### `POST /api/auth/login`
Authenticates user credentials and establishes a fresh session.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "email": "admin@lab.internal",
    "password": "AdminSecurePass123!"
  }
  ```
- **Response (200 OK):** User details + CSRF token + session cookie.
- **Errors:** `401 INVALID_CREDENTIALS`, `403 ACCOUNT_SUSPENDED`.

### `POST /api/auth/logout`
Revokes the current active session in the database and clears cookies.
- **Access:** Authenticated
- **Headers:** `x-csrf-token: <token>`
- **Response (200 OK):** `{"message": "Logged out successfully"}`

### `GET /api/auth/me`
Returns current session profile, active permissions, and fresh CSRF token.
- **Access:** Authenticated
- **Response (200 OK):** `{"user": { ... }, "csrfToken": "..."}`

### `POST /api/auth/change-password`
Updates user password and revokes all other active sessions for security.
- **Access:** Authenticated
- **Headers:** `x-csrf-token: <token>`
- **Request Body:**
  ```json
  {
    "currentPassword": "OldPassword123!",
    "newPassword": "NewStrongPassword123!"
  }
  ```

---

## 2. Project Management Endpoints

### `GET /api/projects`
Lists projects owned by the authenticated user (or all projects for Admin).
- **Access:** Authenticated (`project:read`)
- **Query Params:** `?page=1&limit=25`

### `POST /api/projects`
Creates a new assessment project.
- **Access:** Authenticated (`project:create`)
- **Headers:** `x-csrf-token: <token>`
- **Request Body:**
  ```json
  {
    "name": "Q3 Infrastructure Assessment",
    "description": "Authorized internal scope validation"
  }
  ```

### `GET /api/projects/:id`
Retrieves project details. Enforces BOLA/IDOR protection.
- **Access:** Project Owner or Admin

### `PATCH /api/projects/:id`
Updates project metadata.
- **Access:** Project Owner or Admin
- **Headers:** `x-csrf-token: <token>`

### `DELETE /api/projects/:id`
Deletes a project and all associated targets, test runs, findings, and reports.
- **Access:** Project Owner or Admin
- **Headers:** `x-csrf-token: <token>`

---

## 3. Target Scope & Authorization Endpoints

### `GET /api/projects/:projectId/targets`
Lists all scoped testing targets inside the project.
- **Access:** Project Owner or Admin

### `POST /api/projects/:projectId/targets`
Registers a new testing target. Starts in `PENDING` authorization status.
- **Access:** Project Owner or Admin
- **Headers:** `x-csrf-token: <token>`
- **Request Body:**
  ```json
  {
    "name": "Customer Portal Staging",
    "url": "https://staging.example.com",
    "environment": "STAGING"
  }
  ```

### `PATCH /api/targets/:id/authorization`
Grants or revokes security testing authorization on a target.
- **Access:** System Administrator (`admin:manage`)
- **Headers:** `x-csrf-token: <token>`
- **Request Body:**
  ```json
  {
    "authorizationStatus": "AUTHORIZED",
    "authorizedScope": "https://staging.example.com"
  }
  ```

### `DELETE /api/targets/:id`
Removes a target from the assessment scope.
- **Access:** Project Owner or Admin
- **Headers:** `x-csrf-token: <token>`

---

## 4. Security Tests & Engine Execution

### `GET /api/security-tests`
Lists all available OWASP WSTG security tests with execution policies.
- **Access:** Authenticated

### `POST /api/projects/:projectId/test-runs`
Initiates an automated security test run against an authorized target.
- **Access:** Authenticated (`security_test:run`)
- **Headers:** `x-csrf-token: <token>`
- **Request Body:**
  ```json
  {
    "targetId": "uuid-of-target",
    "securityTestId": "WSTG-CONF-08"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "testRun": {
      "id": "uuid",
      "status": "COMPLETED",
      "resultSummary": "Completed successfully in 89ms. Identified 0 finding(s).",
      "executionLog": { "messages": [...], "durationMs": 89 }
    },
    "result": { ... }
  }
  ```

### `GET /api/projects/:projectId/test-runs`
Retrieves test run history for a project. Enforces BOLA/IDOR protection.
- **Access:** Project Owner or Admin
- **Query Params:** `?page=1&limit=25`

### `GET /api/test-runs/:id`
Retrieves detailed test run telemetry, findings, and execution logs.
- **Access:** Project Owner or Admin

---

## 5. Vulnerability Findings & Management

### `GET /api/projects/:projectId/findings`
Lists all findings discovered across project test runs.
- **Access:** Project Owner or Admin
- **Query Filters:** `?severity=HIGH&wstgId=WSTG-CONF-08`

### `PATCH /api/findings/:id`
Updates finding remediation status (`OPEN`, `CONFIRMED`, `RESOLVED`, `FALSE_POSITIVE`).
- **Access:** Project Owner, Researcher, or Admin
- **Headers:** `x-csrf-token: <token>`

---

## 6. Evidence File Assets

### `POST /api/projects/:projectId/files`
Uploads evidence artifacts (screenshots, logs).
- **Access:** Project Owner or Admin
- **Headers:** `Content-Type: multipart/form-data`, `x-csrf-token: <token>`
- **Payload Restrictions:** Max 5MB, MIME types: PNG, JPEG, GIF, WEBP, PDF, TXT, JSON.

### `GET /api/projects/:projectId/files`
Lists all evidence assets for a project.
- **Access:** Project Owner or Admin

### `GET /api/files/:id/download`
Downloads evidence file. Validates project membership and path containment.
- **Access:** Project Owner or Admin

---

## 7. System Health & Lab Simulation

### `GET /api/health`
Platform health check and database connectivity diagnostic.
- **Response (200 OK):**
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-09-02T16:56:24.000Z",
    "database": {
      "connected": true,
      "mode": "postgresql"
    },
    "version": "1.0.0",
    "environment": "development"
  }
  ```

### `ALL /api/lab/target-app*`
Ethical testing target node exposing intentional test conditions (permissive CORS, legacy headers, missing flags) for safe assessment demonstration.
