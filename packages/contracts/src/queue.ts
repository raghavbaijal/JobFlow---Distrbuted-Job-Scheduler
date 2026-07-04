import { z } from 'zod';
import { QueueState } from '@prisma/client';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const CreateQueueSchema = z.object({
  name: z
    .string()
    .min(1, 'Queue name is required')
    .max(100, 'Queue name cannot exceed 100 characters')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Queue name must only contain alphanumeric characters, hyphens, and underscores'),
  description: z
    .string()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional(),
  concurrencyLimit: z
    .number()
    .int()
    .min(1, 'Concurrency limit must be at least 1')
    .max(10000, 'Concurrency limit cannot exceed 10000')
    .default(10),
  priority: z
    .number()
    .int()
    .min(0, 'Priority must be at least 0')
    .max(100, 'Priority cannot exceed 100')
    .default(0),
  maxRetries: z
    .number()
    .int()
    .min(0, 'Maximum retries cannot be negative')
    .max(100, 'Maximum retries cannot exceed 100')
    .default(3),
  visibilityTimeout: z
    .number()
    .int()
    .min(1, 'Visibility timeout must be at least 1 second')
    .max(86400, 'Visibility timeout cannot exceed 24 hours (86400 seconds)')
    .default(30),
  pollingInterval: z
    .number()
    .int()
    .min(50, 'Polling interval must be at least 50 milliseconds')
    .max(3600000, 'Polling interval cannot exceed 1 hour (3600000 milliseconds)')
    .default(1000),
  isDefault: z.boolean().default(false),
  defaultRetryPolicyId: z.string().uuid('Invalid retry policy ID format').nullable().optional(),
  metadata: z.record(z.unknown()).nullable().optional(),
});

export const UpdateQueueSchema = z
  .object({
    description: z
      .string()
      .max(1000, 'Description cannot exceed 1000 characters')
      .nullable()
      .optional(),
    concurrencyLimit: z
      .number()
      .int()
      .min(1, 'Concurrency limit must be at least 1')
      .max(10000, 'Concurrency limit cannot exceed 10000')
      .optional(),
    priority: z
      .number()
      .int()
      .min(0, 'Priority must be at least 0')
      .max(100, 'Priority cannot exceed 100')
      .optional(),
    maxRetries: z
      .number()
      .int()
      .min(0, 'Maximum retries cannot be negative')
      .max(100, 'Maximum retries cannot exceed 100')
      .optional(),
    visibilityTimeout: z
      .number()
      .int()
      .min(1, 'Visibility timeout must be at least 1 second')
      .max(86400, 'Visibility timeout cannot exceed 24 hours (86400 seconds)')
      .optional(),
    pollingInterval: z
      .number()
      .int()
      .min(50, 'Polling interval must be at least 50 milliseconds')
      .max(3600000, 'Polling interval cannot exceed 1 hour (3600000 milliseconds)')
      .optional(),
    isDefault: z.boolean().optional(),
    defaultRetryPolicyId: z.string().uuid('Invalid retry policy ID format').nullable().optional(),
    state: z.nativeEnum(QueueState).optional(),
    metadata: z.record(z.unknown()).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const QueueQuerySchema = z.object({
  page: z.coerce.number().int().positive('Page must be a positive integer').default(1),
  limit: z.coerce
    .number()
    .int()
    .positive('Limit must be a positive integer')
    .max(100, 'Limit cannot exceed 100')
    .default(20),
  search: z.string().max(100, 'Search term cannot exceed 100 characters').optional(),
  state: z.nativeEnum(QueueState).optional(),
  sortBy: z.enum(['name', 'priority', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const QueueIdParamSchema = z.object({
  queueId: z.string().uuid('Invalid queue ID format'),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type CreateQueueInput = z.infer<typeof CreateQueueSchema>;
export type UpdateQueueInput = z.infer<typeof UpdateQueueSchema>;
export type QueueQuery = z.infer<typeof QueueQuerySchema>;
export type QueueIdParam = z.infer<typeof QueueIdParamSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface QueueDTO {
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
  state: QueueState;
  defaultRetryPolicyId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedQueuesDTO {
  items: QueueDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
