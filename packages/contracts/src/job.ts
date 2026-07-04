import { z } from 'zod';
import { JobStatus } from '@prisma/client';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const CreateJobSchema = z.object({
  name: z
    .string()
    .min(1, 'Job name is required')
    .max(100, 'Job name cannot exceed 100 characters'),
  description: z
    .string()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional(),
  payload: z.unknown().refine((val) => val !== undefined, {
    message: 'Job payload is required and must be valid JSON',
  }),
  priority: z
    .number()
    .int()
    .min(0, 'Priority must be at least 0')
    .max(100, 'Priority cannot exceed 100')
    .default(0),
  delay: z
    .number()
    .int()
    .min(0, 'Delay cannot be negative')
    .default(0),
  idempotencyKey: z
    .string()
    .max(255, 'Idempotency key cannot exceed 255 characters')
    .optional(),
  tags: z.array(z.string().max(50)).default([]),
  retryPolicyId: z.string().uuid('Invalid retry policy ID').optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export const UpdateJobSchema = z.object({
  priority: z
    .number()
    .int()
    .min(0, 'Priority must be at least 0')
    .max(100, 'Priority cannot exceed 100')
    .optional(),
  tags: z.array(z.string().max(50)).optional(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export const JobQuerySchema = z.object({
  page: z.coerce.number().int().positive('Page must be a positive integer').default(1),
  limit: z.coerce
    .number()
    .int()
    .positive('Limit must be a positive integer')
    .max(100, 'Limit cannot exceed 100')
    .default(20),
  search: z.string().max(100, 'Search term cannot exceed 100 characters').optional(),
  status: z.nativeEnum(JobStatus).optional(),
  batchId: z.string().uuid('Invalid batch ID format').optional(),
  tags: z.array(z.string()).optional(),
  sortBy: z.enum(['name', 'priority', 'runAt', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const JobIdParamSchema = z.object({
  jobId: z.string().uuid('Invalid job ID format'),
});

export const ScheduleJobSchema = z.object({
  runAt: z.coerce.date().refine((date) => date.getTime() > Date.now() - 5000, {
    message: 'Scheduling time must be in the future',
  }),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type CreateJobInput = z.infer<typeof CreateJobSchema>;
export type UpdateJobInput = z.infer<typeof UpdateJobSchema>;
export type JobQuery = z.infer<typeof JobQuerySchema>;
export type JobIdParam = z.infer<typeof JobIdParamSchema>;
export type ScheduleJobInput = z.infer<typeof ScheduleJobSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface JobExecutionDTO {
  id: string;
  attempt: number;
  startedAt: Date;
  finishedAt: Date | null;
  status: JobStatus;
  error: string | null;
}

export interface JobLogDTO {
  id: string;
  level: string;
  message: string;
  timestamp: Date;
}

export interface JobDTO {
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
  payload: unknown;
  delay: number;
  status: JobStatus;
  runAt: Date;
  leaseExpiresAt: Date | null;
  lastWorkerId: string | null;
  metadata: Record<string, unknown> | null;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface JobDetailDTO extends JobDTO {
  executions: JobExecutionDTO[];
}

export interface PaginatedJobsDTO {
  items: JobDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
