import { z } from 'zod';
import { CreateJobSchema, JobDTO } from './job.js';

export const CreateBatchSchema = z.object({
  name: z
    .string()
    .min(1, 'Batch name cannot be empty')
    .max(100, 'Batch name cannot exceed 100 characters')
    .optional(),
  jobs: z
    .array(CreateJobSchema)
    .min(1, 'Batch must contain at least 1 job')
    .max(1000, 'Batch cannot exceed 1000 jobs in a single request'),
});

export type CreateBatchInput = z.infer<typeof CreateBatchSchema>;

export interface BatchDTO {
  id: string;
  projectId: string;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
  jobs: JobDTO[];
}
