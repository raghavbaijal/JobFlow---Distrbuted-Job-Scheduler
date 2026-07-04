import { z } from 'zod';

export const WorkerStatusSchema = z.enum(['ACTIVE', 'INACTIVE']);

export const WorkerQuerySchema = z.object({
  projectId: z.string().uuid('Invalid project ID format').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: WorkerStatusSchema.optional(),
});

export const RegisterWorkerSchema = z.object({
  projectId: z.string().uuid('Invalid project ID format'),
  name: z.string().min(1, 'Worker name is required'),
  ipAddress: z.string().ip({ version: 'v4' }).or(z.string().ip({ version: 'v6' })).default('127.0.0.1'),
});

export const HeartbeatRequestSchema = z.object({
  cpuUsage: z.number().min(0).max(100).optional(),
  memoryUsage: z.number().nonnegative().optional(),
  activeJobs: z.number().int().nonnegative(),
  metadata: z.record(z.any()).optional(),
});

export type WorkerStatus = z.infer<typeof WorkerStatusSchema>;
export type WorkerQuery = z.infer<typeof WorkerQuerySchema>;
export type RegisterWorkerInput = z.infer<typeof RegisterWorkerSchema>;
export type HeartbeatInput = z.infer<typeof HeartbeatRequestSchema>;

export interface WorkerDTO {
  id: string;
  projectId: string;
  name: string;
  ipAddress: string;
  status: WorkerStatus;
  lastHeartbeatAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerHeartbeatDTO {
  id: string;
  workerId: string;
  heartbeatAt: string;
  cpuUsage: number | null;
  memoryUsage: number | null;
  activeJobs: number;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}
