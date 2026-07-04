# Architecture Overview - Distributed Job Scheduler

This document details the architectural patterns, clean architecture boundaries, and structural elements of the Distributed Job Scheduler.

---

## Clean Architecture Layers

The backend follows the **Clean Architecture** paradigm, ensuring that the business logic (Entities, Use Cases) remains decoupled from external frameworks, routers, and database clients.

```mermaid
graph TD
    subgraph Drivers & Adapters
        Express[Express Router]
        Prisma[Prisma Client]
        SocketIO[Socket.IO Gateway]
    end
    
    subgraph Interface Adapters
        Controllers[API Controllers]
        Repositories[Prisma Repositories]
    end
    
    subgraph Application Core
        UseCases[Use Cases]
        Entities[Domain Entities / Rules]
    end
    
    Express --> Controllers
    Controllers --> UseCases
    Repositories --> UseCases
    UseCases --> Entities
    Prisma --> Repositories
    SocketIO --> UseCases
```

1. **Domain Entities**: Pure TypeScript models and types (`packages/contracts`) representing core business concepts: `Job`, `Queue`, `Worker`, `RetryPolicy`, `JobExecution`.
2. **Use Cases (Interactors)**: Business-rule coordinators implementing specific user workflows (e.g., `ClaimJobUseCase`, `CreateJobUseCase`).
3. **Interface Adapters (Controllers & Repositories)**: Mappers that translate request payloads into core data models, and database rows into domain structures.
4. **Frameworks & Drivers**: Express routes, Prisma engine database connectors, and Socket.IO transport gates.

---

## Monorepo Workspace Configuration

The project is structured as a TypeScript monorepo using **npm workspaces**:

```
├── apps/
│   ├── api/        # REST Gateway & Socket.IO Broadcaster
│   ├── dashboard/  # React / TypeScript / Tailwind CSS UI
│   └── worker/     # Daemon Worker Execution Engine
├── packages/
│   ├── config/     # Zod-validated environment config schemas
│   ├── contracts/  # Shared request/response schemas and Zod validators
│   ├── database/   # Prisma Client, migrations, and schema definitions
│   ├── events/     # Monorepo Event Bus (EventEmitter / Socket channels)
│   ├── logger/     # Pino structured logger configuration
│   └── shared/     # Domain interfaces, constants, and utilities
```

---

## Dependency Injection (DI) Setup

All components are wired on boot using a **Dependency Injection Container** (`apps/api/src/container.ts` and `apps/worker/src/container.ts`). There are no global states or raw class imports. 
- Controllers receive Repositories and Use Cases via constructor injection.
- Worker Runtimes are constructed with instances of `JobClaimer`, `LeaseService`, and `ExecutionService`.

---

## Worker Runtime & Execution Loop

The worker engine runs as a lightweight, concurrent processing daemon.

```mermaid
sequenceDiagram
    participant W as Worker Engine
    participant DB as Prisma Repository
    participant EX as Execution Service
    
    loop Polling Interval (e.g., 1000ms)
        W->>DB: Claim jobs (FOR UPDATE SKIP LOCKED)
        alt Jobs Available
            DB-->>W: Return claimed job locked with lease
            W->>EX: Spawn execution (concurrent thread)
            EX->>EX: Run task logic
            alt Success
                EX->>DB: Mark status = COMPLETED, write log
            else Failure
                EX->>DB: Mark status = FAILED/RETRY_PENDING, check retry policies
            end
        else No Jobs
            DB-->>W: Empty list
        end
    end
```

### Heartbeat & Visibility Lease Manager
When a worker claims a job, it locks it with a **visibility lease** (e.g., 30 seconds).
- A background **Heartbeat Service** runs concurrently for every active worker, renewing the lease on active jobs before they expire.
- If a worker crashes or shuts down abruptly, its lease expires, and the database **Orphan Recovery Service** automatically resets the job status back to `QUEUED` so other workers can process it.
