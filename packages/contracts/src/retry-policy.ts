import { z } from 'zod';
import { BackoffType } from '@prisma/client';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const CreateRetryPolicySchema = z
  .object({
    name: z
      .string()
      .min(1, 'Policy name is required')
      .max(100, 'Policy name cannot exceed 100 characters')
      .regex(/^[a-zA-Z0-9-_]+$/, 'Policy name must only contain alphanumeric characters, hyphens, and underscores'),
    maxAttempts: z
      .number()
      .int()
      .min(1, 'Maximum attempts must be at least 1')
      .max(100, 'Maximum attempts cannot exceed 100')
      .default(3),
    backoffType: z.nativeEnum(BackoffType).default(BackoffType.EXPONENTIAL),
    backoffDelayMs: z
      .number()
      .int()
      .min(50, 'Initial delay must be at least 50 milliseconds')
      .max(3600000, 'Initial delay cannot exceed 1 hour (3600000 milliseconds)')
      .default(1000),
    maxBackoffDelayMs: z
      .number()
      .int()
      .min(50, 'Max delay must be at least 50 milliseconds')
      .max(86400000, 'Max delay cannot exceed 24 hours (86400000 milliseconds)')
      .default(60000),
    backoffMultiplier: z
      .number()
      .min(1.0, 'Backoff multiplier must be at least 1.0')
      .max(10.0, 'Backoff multiplier cannot exceed 10.0')
      .default(2.0),
  })
  .refine((data) => data.backoffDelayMs <= data.maxBackoffDelayMs, {
    message: 'Initial backoff delay cannot exceed maximum backoff delay',
    path: ['backoffDelayMs'],
  });

export const UpdateRetryPolicySchema = z
  .object({
    maxAttempts: z
      .number()
      .int()
      .min(1, 'Maximum attempts must be at least 1')
      .max(100, 'Maximum attempts cannot exceed 100')
      .optional(),
    backoffType: z.nativeEnum(BackoffType).optional(),
    backoffDelayMs: z
      .number()
      .int()
      .min(50, 'Initial delay must be at least 50 milliseconds')
      .max(3600000, 'Initial delay cannot exceed 1 hour (3600000 milliseconds)')
      .optional(),
    maxBackoffDelayMs: z
      .number()
      .int()
      .min(50, 'Max delay must be at least 50 milliseconds')
      .max(86400000, 'Max delay cannot exceed 24 hours (86400000 milliseconds)')
      .optional(),
    backoffMultiplier: z
      .number()
      .min(1.0, 'Backoff multiplier must be at least 1.0')
      .max(10.0, 'Backoff multiplier cannot exceed 10.0')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const RetryPolicyIdParamSchema = z.object({
  policyId: z.string().uuid('Invalid retry policy ID format'),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type CreateRetryPolicyInput = z.infer<typeof CreateRetryPolicySchema>;
export type UpdateRetryPolicyInput = z.infer<typeof UpdateRetryPolicySchema>;
export type RetryPolicyIdParam = z.infer<typeof RetryPolicyIdParamSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface RetryPolicyDTO {
  id: string;
  projectId: string;
  name: string;
  maxAttempts: number;
  backoffType: BackoffType;
  backoffDelayMs: number;
  maxBackoffDelayMs: number;
  backoffMultiplier: number;
  createdAt: Date;
  updatedAt: Date;
}
