# Architectural Design Decisions - Distributed Job Scheduler

This document details the rationale behind key technology choices, design patterns, and engineering trade-offs made during development.

---

## 1. Core Technology Stack

### PostgreSQL + Prisma ORM
- **PostgreSQL**: Selected over Redis/MongoDB to provide strong ACID transactions. The scheduling logic requires absolute consistency for visibility leases, retries, and worker tracking. PostgreSQL also supports `JSONB` for flexible task payloads and raw SQL locking commands (`FOR UPDATE SKIP LOCKED`).
- **Prisma ORM**: Provides a type-safe database client synced automatically with migrations. It streamlines relational mappings between organizations, memberships, projects, and queues.

### TypeScript + Express
- **TypeScript**: Shared types across the API gateway, background workers, and React dashboard ensure that schema changes (e.g., job states or payload contracts) are caught at compile time.
- **Express**: A lightweight and battle-tested framework. Decoupling routing from controllers makes it easy to enforce Clean Architecture boundaries and custom middleware pipelines (Auth, validation, rate-limiting).

---

## 2. Front-End Dashboard Architecture

### React + TanStack Query (React Query)
- **TanStack Query**: Abstracting state management into server-state caches eliminates complex Redux setups. It handles query caching, query dependencies (e.g., project dropdowns filtering queue lists), loading skeletons, and manual query invalidations seamlessly.
- **Shadcn UI + Tailwind CSS**: Standardizes dashboard layouts, delivering Stripe-like dark modes, popover selectors, and table structures.

---

## 3. High-Concurrency Design Patterns

### `SELECT ... FOR UPDATE SKIP LOCKED`
Traditional queues suffer from race conditions or lock contention when multiple worker threads poll concurrently. By using `SKIP LOCKED`:
- Workers read database rows and immediately skip locks held by other active workers.
- This unlocks linear horizontal scaling: adding more worker processes directly increases processing throughput without database locks clogging.

### Optimistic Lock Versioning
To prevent dirty writes or dual-claiming between independent database connections, the `Job` table holds an integer `version` field. Updates check that the version hasn't mutated since the row was queried:
`WHERE id = :id AND version = :version`

---

## 4. Fault Tolerance & Reliability

### Visibility Leases & Heartbeats
Jobs are claimed for a specific lock duration (visibility lease). 
- If a worker dies mid-task (e.g., out-of-memory or system crash), it stops sending heartbeat renewals.
- The **Orphan Recovery Service** automatically identifies expired leases and resets their status to `QUEUED` to prevent tasks from being orphaned permanently.

---

## 5. Trade-Offs & Future Enhancements

### Database Polling vs. Event-Driven Push
- **Trade-off**: The worker engine uses short-interval polling (e.g., every 1s) to query PostgreSQL. While extremely simple, this generates constant read traffic on the database.
- **Alternative**: Moving to a hybrid PostgreSQL `LISTEN / NOTIFY` or integrating Redis streams for hot-path queue signaling would reduce empty polling database roundtrips.
