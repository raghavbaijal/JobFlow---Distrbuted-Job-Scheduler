// All API response/entity types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
    details: unknown;
    requestId: string;
    timestamp: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type Role = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  userRole?: Role;
}

export interface Membership {
  id: string;
  organizationId: string;
  userId: string;
  role: Role;
  organization?: Organization;
}

export type ProjectStatus = 'ACTIVE' | 'ARCHIVED';

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string | null;
  status: ProjectStatus;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ProjectWithMetrics extends Project {
  queueCount: number;
  jobCount: number;
  workerCount: number;
}

export type QueueState = 'ACTIVE' | 'PAUSED' | 'DRAINING' | 'DISABLED';

export interface Queue {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  concurrencyLimit: number;
  priority: number;
  maxRetries: number;
  visibilityTimeout: number;
  pollingInterval: number;
  isDefault: boolean;
  metadata: Record<string, unknown> | null;
  isPaused: boolean;
  state: QueueState;
  defaultRetryPolicyId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface QueueWithMetrics extends Queue {
  metrics?: QueueMetrics;
}

export interface QueueMetrics {
  id: string;
  queueId: string;
  queuedJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
  retriedJobs: number;
  throughput: number;
  avgExecutionTime: number;
  updatedAt: string;
}

export type JobStatus =
  | 'CREATED'
  | 'QUEUED'
  | 'SCHEDULED'
  | 'CLAIMED'
  | 'RUNNING'
  | 'RETRY_PENDING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'DEAD_LETTER';

export type BackoffType = 'CONSTANT' | 'LINEAR' | 'EXPONENTIAL';

export interface Job {
  id: string;
  projectId: string;
  queueId: string;
  batchId: string | null;
  retryPolicyId: string | null;
  cronScheduleId: string | null;
  name: string;
  description: string | null;
  idempotencyKey: string | null;
  priority: number;
  payload: Record<string, unknown>;
  delay: number;
  status: JobStatus;
  runAt: string;
  leaseExpiresAt: string | null;
  lastWorkerId: string | null;
  metadata: Record<string, unknown> | null;
  tags: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface JobExecution {
  id: string;
  jobId: string;
  workerId: string | null;
  attempt: number;
  startedAt: string;
  finishedAt: string | null;
  status: JobStatus;
  error: string | null;
  createdAt: string;
}

export type WorkerStatus = 'ACTIVE' | 'INACTIVE';

export interface Worker {
  id: string;
  projectId: string;
  name: string;
  ipAddress: string;
  status: WorkerStatus;
  lastHeartbeatAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerHeartbeat {
  id: string;
  workerId: string;
  heartbeatAt: string;
  cpuUsage: number | null;
  memoryUsage: number | null;
  activeJobs: number;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface RetryPolicy {
  id: string;
  projectId: string;
  name: string;
  maxAttempts: number;
  backoffType: BackoffType;
  backoffDelayMs: number;
  maxBackoffDelayMs: number;
  backoffMultiplier: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface DeadLetterEntry {
  id: string;
  jobId: string;
  reason: string;
  movedAt: string;
  job?: Job;
}

export interface AuthResult {
  accessToken: string;
  user: User;
  organization?: Organization;
  membership?: Membership;
}

export interface AuthContext {
  user: User | null;
  organization: Organization | null;
  membership: Membership | null;
  role: Role | null;
  accessToken: string | null;
  isAuthenticated: boolean;
}
