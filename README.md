# JobFlow - Distributed Job Scheduler & Monitoring Platform

A production-grade, fault-tolerant distributed job scheduling and worker execution engine built in TypeScript. Designed with Clean Architecture principles, it provides reliable task orchestration, atomic claiming under high concurrency, and real-time monitoring via a professional DevOps dashboard.

---

## 📖 Table of Contents
- [Architecture Overview](#-architecture-overview)
- [Detailed Guides & Docs](#-detailed-guides--docs)
- [System Features Checklist](#-system-features-checklist)
- [Monorepo Workspace Structure](#-monorepo-workspace-structure)
- [Quick Start Guide](#-quick-start-guide)
- [Testing Summary](#-testing-summary)
- [Mermaid System Flows](#-mermaid-system-flows)
- [License](#-license)

---

## 🏛️ Architecture Overview

JobFlow decouples the ingestion gateway, task workers, and telemetry interface. By leveraging database-level optimistic locking and `SKIP LOCKED` queries, worker nodes scale horizontally with zero shared coordination state.

```mermaid
graph TD
    Client[Client App] -->|POST /jobs| API[API Gateway]
    API -->|Read/Write| DB[(PostgreSQL Database)]
    Worker1[Worker Daemon 1] -->|Poll/Update| DB
    Worker2[Worker Daemon 2] -->|Poll/Update| DB
    API -->|WebSockets| Dash[React Dashboard]
```

---

## 📂 Detailed Guides & Docs

We maintain comprehensive documentation for each layer of the platform inside the `/docs` directory:
- 🏛️ [System Architecture Guide](docs/ARCHITECTURE.md) - Deep dive into clean boundaries, DI containers, and lease extensions.
- 🗄️ [Database Schema Reference](docs/DATABASE.md) - Entity details, performance indexes, and optimistic version locking.
- 🔌 [REST API Specifications](docs/API.md) - Endpoint formats, JSON bodies, status codes, and RBAC policies.
- 🐳 [Deployment & Operations Guide](docs/DEPLOYMENT.md) - Local startup, Docker Compose setup, and horizontal scaling strategies.
- 🧪 [Testing Strategy Guide](docs/TESTING.md) - Vitest test suite maps, unit tests, and integration coverage.
- 🛡️ [Security Design Guide](docs/SECURITY.md) - JWT structures, secure cookies, rate limiters, and Helmet.
- 💡 [Design Decisions & Trade-offs](docs/DESIGN_DECISIONS.md) - Tech stack justifications and architectural trade-offs.

---

## 📋 System Features Checklist

### Core Scheduling & Ingestion
- [x] **Immediate & Delayed Jobs**: Ingest tasks for immediate run or schedule them with custom delay parameters.
- [x] **Idempotency Keys**: Unique database constraints prevent duplicate executions under network retries.
- [x] **Cron & Recurring Tasks**: Define persistent schedule intervals for maintenance scripts.
- [x] **Job Batches**: Track completion progress of a group of independent jobs.

### Worker Engine & Fault Tolerance
- [x] **Atomic Claiming**: Avoid double processing using PostgreSQL row-level locks.
- [x] **Visibility Leases**: Workers extend job locks via background heartbeat renewals.
- [x] **Orphan Recovery Reaper**: Reclaims active tasks from crashed worker processes automatically.
- [x] **Flexible Retry Policies**: Linear, constant, or exponential backoffs calculated dynamically on failure.
- [x] **Dead Letter Queue (DLQ)**: Isolates persistently failing jobs to prevent queue pollution.

---

## 📦 Monorepo Workspace Structure

```
├── apps/
│   ├── api/        # Express REST Gateway & Socket.IO Broadcaster
│   ├── dashboard/  # React / TypeScript / Tailwind CSS UI
│   └── worker/     # Background Worker Execution Daemon
├── packages/
│   ├── config/     # Zod-validated environment configurations
│   ├── contracts/  # Shared contracts, schemas, and validators
│   ├── database/   # Prisma Client, migrations, and seeds
│   ├── logger/     # Pino structured logger configs
│   └── shared/     # Standard interfaces, utilities, and constants
```

---

## ⚡ Quick Start Guide

### 1. Installation
Install dependencies across the monorepo workspace:
```bash
npm install
```

### 2. Configuration Setup
Create local configuration files:
```bash
cp .env.example .env
```

### 3. Database Initialization & Seed
Deploy migration schemas and populate seed values:
```bash
npx prisma db push --schema=packages/database/prisma/schema.prisma
npx prisma db seed
```

### 4. Running Services Concurrently
Launch all services in development mode:
```bash
# Start API Gateway (Port 4000)
npm run dev:api

# Start Worker Engine
npm run dev:worker

# Start React Dashboard Panel (Port 5173)
npm run dev:dashboard
```

---

## 🧪 Testing Summary

The test coverage consists of **132 passed tests** covering API routes, concurrency locking, lease heartbeats, and UI render cards:
```bash
# Run the entire test suite
npm run test
```

---

## 📊 Mermaid System Flows

### 1. Authentication Flow
```mermaid
sequenceDiagram
    participant U as Client Browser
    participant API as API Server
    participant DB as PostgreSQL
    
    U->>API: POST /auth/login (credentials)
    API->>DB: Query User & password hash
    DB-->>API: Match successful
    API->>API: Generate Access Token (JWT) & Refresh Token
    API-->>U: Set HTTP-Only Cookie (Refresh) & JSON (Access Token)
```

### 2. Job Lifecycle
```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> QUEUED : Ingest / RunAt Triggered
    QUEUED --> RUNNING : Claimed by Worker
    RUNNING --> COMPLETED : Task Success
    RUNNING --> RETRY_PENDING : Task Failed (Attempts remaining)
    RETRY_PENDING --> QUEUED : Backoff Delay Expired
    RUNNING --> DEAD_LETTER : Task Failed (No attempts left)
    COMPLETED --> [*]
    DEAD_LETTER --> [*]
```

### 3. Worker Lifecycle
```mermaid
sequenceDiagram
    participant W as Worker Daemon
    participant DB as PostgreSQL
    
    W->>DB: Register Node (ACTIVE, metadata)
    loop Every 5 seconds
        W->>DB: Send Heartbeat (active count, resource usage)
    end
    W->>DB: Shutdown Node (INACTIVE / De-register)
```

### 4. Retry & DLQ Flow
```mermaid
graph TD
    TaskFail[Task Execution Fails] --> CheckAttempts{Attempts < MaxAttempts?}
    CheckAttempts -->|Yes| CalculateBackoff[Calculate Backoff Delay]
    CalculateBackoff --> SetRetryPending[Set Status = RETRY_PENDING]
    SetRetryPending --> ScheduleRun[Schedule next runAt]
    CheckAttempts -->|No| MoveDLQ[Set Status = DEAD_LETTER]
    MoveDLQ --> DLQRecord[Create Dead Letter Entry]
```

### 5. Deployment Architecture
```mermaid
graph TD
    subgraph Client Space
        Browser[DevOps Browser]
    end
    
    subgraph Web & Load Balancing
        Nginx[Nginx Reverse Proxy]
    end
    
    subgraph App Cluster
        API1[API Instance 1]
        API2[API Instance 2]
    end
    
    subgraph Storage & Workers
        DB[(PostgreSQL Primary)]
        W1[Worker Node 1]
        W2[Worker Node 2]
    end
    
    Browser -->|HTTPS / WSS| Nginx
    Nginx --> API1
    Nginx --> API2
    API1 --> DB
    API2 --> DB
    W1 --> DB
    W2 --> DB
```



## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
