# Security Architecture Guide - Distributed Job Scheduler

This document details the security layers, encryption standards, and threat prevention measures implemented in the platform.

---

## 1. Authentication: JWT & Secure Transport

The platform implements stateless, token-based authentication using **JSON Web Tokens (JWT)**:
- **Short-Lived Access Tokens**: Signed with `JWT_SECRET` and expire in 15 minutes. Included in the `Authorization: Bearer <token>` HTTP request headers.
- **Long-Lived Refresh Tokens**: Expire in 7 days. Stored inside secure HTTP-only cookies to protect against Cross-Site Scripting (XSS) attacks.

---

## 2. Authorization: Role-Based Access Control (RBAC)

The application enforces strict resource isolation boundaries:
- **Tenant Boundaries**: Users can only query projects, queues, and jobs belonging to organizations they hold memberships in.
- **Role Hierarchy**:
  - `OWNER`: Full organization control, including deleting projects and organizations.
  - `ADMIN`: Write access to projects, queues, and policies; can pause/resume workers.
  - `MEMBER`: Read-only access to monitoring dashboards; can trigger manual job retries.
- **RBAC Middleware**: Mapped in route handlers using the `requireAuth` and role validation decorators.

---

## 3. Threat Mitigation Middleware

### Rate Limiting
To prevent Distributed Denial of Service (DDoS) and credential brute-forcing, endpoints are protected by rate limiters:
- Authenticated endpoints: Max 100 requests per 15 minutes per IP.
- Auth endpoints (`/auth/login`, `/auth/register`): Max 10 requests per 15 minutes per IP.

### HTTP Security Headers
**Helmet** middleware is configured to secure the Express Gateway:
- Disables `X-Powered-By` headers to prevent framework fingerprinting.
- Enforces Content Security Policy (CSP), XSS Auditor, and Strict-Transport-Security (HSTS) headers.

---

## 4. Cryptographic Hashing

All passwords are cryptographically hashed using **Bcrypt** with a work factor of 12 rounds prior to writing to the database, ensuring resistance to dictionary and rainbow-table attacks.

---

## 5. Input Sanitization & Validation

SQL Injections and parameter pollution are blocked by validating all incoming requests (URL Params, Query strings, and Request bodies) against strict Zod contracts:
- Payloads containing unexpected properties are automatically rejected with `400 Bad Request` prior to reaching application controllers.
- Schema validators sanitize strings to prevent Cross-Site Scripting (XSS) payload injections.
