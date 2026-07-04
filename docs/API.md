# API Documentation - Distributed Job Scheduler

This document details the REST API endpoints, JSON request/response formats, status codes, and RBAC authorization headers.

---

## Authentication Endpoints

### 1. User Registration
- **Endpoint**: `POST /auth/register`
- **Request Body**:
  ```json
  {
    "email": "user@domain.com",
    "password": "securepassword",
    "firstName": "John",
    "lastName": "Doe",
    "organizationName": "Stripe Systems Inc."
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbG...",
      "user": { "id": "uuid", "email": "user@domain.com" }
    }
  }
  ```

### 2. User Login
- **Endpoint**: `POST /auth/login`
- **Request Body**:
  ```json
  {
    "email": "user@domain.com",
    "password": "securepassword"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "eyJhbG...",
      "user": { "id": "uuid" },
      "organization": { "id": "uuid", "name": "Stripe Systems Inc." }
    }
  }
  ```

---

## Projects & Queues

### 1. List Projects
- **Endpoint**: `GET /projects`
- **Headers**: `Authorization: Bearer <token>`
- **Query Params**: `organizationId=<orgId>`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "items": [
        {
          "id": "project-uuid",
          "name": "Billing Service",
          "status": "ACTIVE"
        }
      ],
      "total": 1,
      "page": 1,
      "limit": 20
    }
  }
  ```

### 2. Create Queue
- **Endpoint**: `POST /projects/:projectId/queues`
- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
  ```json
  {
    "name": "email-notifications",
    "concurrencyLimit": 15,
    "maxRetries": 3,
    "visibilityTimeout": 45
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "queue-uuid",
      "projectId": "project-uuid",
      "name": "email-notifications",
      "concurrencyLimit": 15,
      "state": "ACTIVE"
    }
  }
  ```

### 3. Pause Queue
- **Endpoint**: `POST /queues/:queueId/pause`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "queue-uuid",
      "state": "PAUSED"
    }
  }
  ```

---

## Jobs & Scheduling

### 1. Ingest Job
- **Endpoint**: `POST /queues/:queueId/jobs`
- **Request Body**:
  ```json
  {
    "name": "send-welcome-email",
    "payload": {
      "userId": "usr_99",
      "template": "welcome"
    },
    "priority": 10,
    "delay": 0
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "job-uuid",
      "status": "QUEUED",
      "priority": 10
    }
  }
  ```

### 2. Retry Failed Job
- **Endpoint**: `POST /jobs/:jobId/retry`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "job-uuid",
      "status": "QUEUED"
    }
  }
  ```

---

## Workers & Monitoring

### 1. List Workers
- **Endpoint**: `GET /workers`
- **Query Params**: `projectId=<projId>&page=1&limit=20`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "items": [
        {
          "id": "worker-uuid",
          "name": "worker-node-1",
          "ipAddress": "127.0.0.1",
          "status": "ACTIVE",
          "lastHeartbeatAt": "2026-07-04T12:00:00Z"
        }
      ]
    }
  }
  ```

### 2. Get Queue Metrics
- **Endpoint**: `GET /queues/:queueId/metrics`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "queuedJobs": 0,
      "runningJobs": 1,
      "completedJobs": 42,
      "failedJobs": 2,
      "throughput": 12.5,
      "avgExecutionTime": 145
    }
  }
  ```
