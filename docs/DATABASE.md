# Database Schema Guide - Distributed Job Scheduler

This document details the PostgreSQL schema structures, indexes, foreign keys, and concurrency controls used to coordinate distributed workers.

---

## Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ MEMBERSHIP : has
    USER ||--o{ MEMBERSHIP : holds
    ORGANIZATION ||--o{ PROJECT : contains
    PROJECT ||--o{ QUEUE : includes
    PROJECT ||--o{ RETRY_POLICY : defines
    PROJECT ||--o{ WORKER : manages
    QUEUE ||--o{ JOB : buffer
    RETRY_POLICY ||--o{ JOB : rules
    JOB ||--o{ JOB_EXECUTION : tracks
    JOB ||--o{ DEAD_LETTER_ENTRY : isolates
```

---

## Tables & Schema Reference

### 1. `Organization`
Represents tenant boundaries:
- `id` (UUID, Primary Key)
- `name` (String, Organization Name)
- `slug` (String, Unique Slug)
- `createdAt` / `updatedAt` / `deletedAt`

### 2. `Project`
Sub-tenant environments inside an organization:
- `id` (UUID, Primary Key)
- `organizationId` (UUID, Foreign Key -> Organization)
- `name` (String)
- `status` (Enum: `ACTIVE`, `ARCHIVED`)

### 3. `Queue`
Buffers where jobs are queued:
- `id` (UUID, Primary Key)
- `projectId` (UUID, Foreign Key -> Project)
- `name` (String, Alphanumeric/Hyphens)
- `concurrencyLimit` (Integer, default 10)
- `priority` (Integer, default 0)
- `maxRetries` (Integer, default 3)
- `visibilityTimeout` (Integer, default 30)
- `state` (Enum: `ACTIVE`, `PAUSED`, `DRAINING`, `DISABLED`)

### 4. `Job`
Unit of work representing immediate, scheduled, or cron tasks:
- `id` (UUID, Primary Key)
- `queueId` (UUID, Foreign Key -> Queue)
- `status` (Enum: `CREATED`, `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `DEAD_LETTER`, etc.)
- `priority` (Integer, default 0)
- `payload` (JSONB)
- `runAt` (DateTime, used for scheduling)
- `leaseExpiresAt` (DateTime, nullable)
- `lastWorkerId` (UUID, nullable)
- `version` (Integer, default 1, used for optimistic locking)
- `idempotencyKey` (String, nullable)

### 5. `JobExecution`
History tracker for each execution attempt:
- `id` (UUID, Primary Key)
- `jobId` (UUID, Foreign Key -> Job)
- `workerId` (String, nullable)
- `attempt` (Integer)
- `status` (Enum)
- `error` (String, nullable)
- `startedAt` / `finishedAt`

---

## Performance & Concurrency Strategy

### Indexed Fields (Crucial for Polling Performance)
- **`Job` Status & Execution**:
  - Index on `[status, runAt, priority]` -> Speeds up the query used by workers to claim eligible jobs:
    `WHERE status = 'QUEUED' AND runAt <= NOW() ORDER BY priority DESC, runAt ASC`
  - Index on `leaseExpiresAt` -> Speeds up lease-recovery background reapers identifying dead locks.
- **Idempotency**:
  - Unique composite index on `[projectId, idempotencyKey]` -> Prevents duplicate job creation at the database engine level.

### Concurrency Lock Control: Optimistic Locking & SKIP LOCKED
1. **Atomic Claiming (`SKIP LOCKED`)**:
   When worker processes request jobs, they lock rows using:
   `SELECT ... FOR UPDATE SKIP LOCKED`
   This prevents workers from blocking each other's queries, allowing maximum horizontal scalability.
2. **Version Checks**:
   Updates to job states enforce version controls:
   `UPDATE jobs SET status = 'CLAIMED', version = version + 1 WHERE id = :id AND version = :currentVersion`
   If another thread mutated the row in the split second before update, the transaction fails safely.
