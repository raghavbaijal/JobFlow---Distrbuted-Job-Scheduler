import { z } from 'zod';

// Simple regex checking for 5 whitespace-separated fields for standard cron expressions
const CRON_REGEX = /^(\S+\s+){4}\S+$/;

export const CreateRecurringJobSchema = z.object({
  name: z
    .string()
    .min(1, 'Schedule name is required')
    .max(100, 'Schedule name cannot exceed 100 characters')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Schedule name must only contain alphanumeric characters, hyphens, and underscores'),
  cronExpression: z
    .string()
    .min(5, 'Cron expression must be a valid 5-field cron statement')
    .refine((val) => CRON_REGEX.test(val.trim()), {
      message: 'Invalid cron expression format. Must contain 5 fields: minute hour day-of-month month day-of-week',
    }),
  payload: z.unknown().refine((val) => val !== undefined, {
    message: 'Job payload is required and must be valid JSON',
  }),
});

export type CreateRecurringJobInput = z.infer<typeof CreateRecurringJobSchema>;

export interface CronScheduleDTO {
  id: string;
  projectId: string;
  queueId: string;
  name: string;
  cronExpression: string;
  nextRunAt: Date;
  payload: unknown;
  createdAt: Date;
  updatedAt: Date;
}
