# Testing Strategy & Execution Guide - Distributed Job Scheduler

This guide details the test structure, types of verification suites implemented, and commands used to validate engine correctness.

---

## Testing Framework & Tooling

The project uses **Vitest** for running unit and integration tests:
- Fast multi-threaded test execution.
- Native ES module support matching workspace setups.
- In-memory mock structures for database transactions.

---

## Test Suites Map

### 1. API Integration Tests (`apps/api/src/__tests__`)
Validates endpoint routes, request body parsing validation, and controllers:
- `auth.test.ts`: Verifies user registration, duplicate email rejection, password hashing, and token issue.
- `project.test.ts`: Verifies project workspace creations, soft deletions, and RBAC visibility bounds.
- `queue.test.ts`: Verifies queue limits mutations, pausing, and metrics queries.

### 2. Worker Engine Tests (`apps/worker/src/__tests__`)
Validates background claiming, lease handshakes, and job lifecycles:
- `claim.test.ts`: Verifies that `FOR UPDATE SKIP LOCKED` claims return the highest priority queued jobs first.
- `lease.test.ts`: Verifies that the heartbeat service successfully extends active locks prior to expiration.
- `recovery.test.ts`: Verifies that orphaned leases are recovered and returned to the queue pool.

### 3. Dashboard UI Component Tests (`apps/dashboard/src/__tests__`)
Validates frontend layouts, route guards, and rendering:
- `dashboard.test.tsx`: Asserts metrics cards display the right numbers under loaded conditions.

---

## Test Command Executions

### Run All Tests
Execute all tests across all monorepo workspaces:
```bash
npm run test
```
*Expected Result: All 132 tests pass successfully.*

### Run Tests with Coverage Report
Generate file coverage matrices:
```bash
npm run test -- --coverage
```

### Run Tests in Watch Mode
Live reload test runs during development:
```bash
npm run test -- --watch
```
