# Deployment & Operations Guide - Distributed Job Scheduler

This guide covers local environment startup, production infrastructure setups, scaling parameters, and system health checks.

---

## Local Setup

### Prerequisites
- **Node.js**: v18 or newer
- **npm**: v9 or newer
- **PostgreSQL**: Running locally on port 5432 (default user/password: `postgres:root`)

### 1. Configuration Setup
Copy the example environment file and adjust variables:
```bash
cp .env.example .env
```

### 2. Install Workspaces Dependencies
From the repository root, install dependencies across all workspace projects:
```bash
npm install
```

### 3. Generate Database Client & Seed
Initialize tables and seed metadata:
```bash
# Push Prisma schema to local database
npx prisma db push --schema=packages/database/prisma/schema.prisma

# Seed database with projects, queues, and credentials
npx prisma db seed
```

### 4. Running Services Locally
Start all components concurrently in dev mode:
```bash
# Start API Gateway (Port 4000)
npm run dev:api

# Start Worker Daemon
npm run dev:worker

# Start React Dashboard Panel (Port 5173)
npm run dev:dashboard
```

---

## Production Deployment via Docker Compose

Run the entire cluster locally or on a staging server using Docker:
```bash
docker-compose up --build
```

This boots:
1. **`db`**: PostgreSQL 15 alpine container (exposed on port 5432).
2. **`api`**: REST Gateway & Socket.IO telemetry engine (exposed on port 4000).
3. **`worker`**: Background processing worker node.

---

## Scaling Strategies

```mermaid
graph TD
    LB[Reverse Proxy / Load Balancer]
    API1[API Instance 1]
    API2[API Instance 2]
    DB[(PostgreSQL Database)]
    W1[Worker Node 1]
    W2[Worker Node 2]
    W3[Worker Node 3]
    
    LB --> API1
    LB --> API2
    API1 --> DB
    API2 --> DB
    W1 --> DB
    W2 --> DB
    W3 --> DB
```

### 1. Scaling API Gateways
- **Stateless Design**: API gateways are completely stateless. Sessions are validated using JWTs.
- **Load Balancing**: Deploy multiple instances of the API Gateway container behind Nginx or AWS ALB, utilizing round-robin load balancing.

### 2. Scaling Worker Daemon Nodes
- **No Shared Coordination State**: Workers do not talk to each other. They only pull from the PostgreSQL database using optimistic lock updates and `SKIP LOCKED` queries.
- **Horizontal Scaling**: Scale worker count by spinning up extra worker instances:
  ```bash
  docker-compose up --scale worker=5 -d
  ```

---

## Health Checks & Recovery

### 1. API Health Check Endpoint
- **Endpoint**: `GET http://localhost:4000/health` (or `/live`, `/ready`)
- **Status (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "status": "UP",
      "uptime": 14502
    }
  }
  ```

### 2. Worker Lifecycle Monitoring
The API database query polls active worker nodes. A worker is flagged as `INACTIVE` if no heartbeats are logged within a 30-second window.
- The **Orphan Recovery Reaper** sweeps database records every 10 seconds to release locked leases from disconnected worker nodes.
