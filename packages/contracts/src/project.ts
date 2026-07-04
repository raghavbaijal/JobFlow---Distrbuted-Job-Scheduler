import { z } from 'zod';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const CreateProjectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(255, 'Project name cannot exceed 255 characters'),
  description: z
    .string()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const UpdateProjectSchema = z
  .object({
    name: z
      .string()
      .min(1, 'Project name cannot be empty')
      .max(255, 'Project name cannot exceed 255 characters')
      .optional(),
    description: z
      .string()
      .max(2000, 'Description cannot exceed 2000 characters')
      .nullable()
      .optional(),
    metadata: z.record(z.unknown()).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const ProjectQuerySchema = z.object({
  page: z.coerce.number().int().positive('Page must be a positive integer').default(1),
  limit: z.coerce
    .number()
    .int()
    .positive('Limit must be a positive integer')
    .max(100, 'Limit cannot exceed 100')
    .default(20),
  search: z.string().max(255, 'Search term cannot exceed 255 characters').optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const OrgIdParamSchema = z.object({
  orgId: z.string().uuid('Invalid organization ID format'),
});

export const ProjectParamSchema = z.object({
  orgId: z.string().uuid('Invalid organization ID format'),
  projectId: z.string().uuid('Invalid project ID format'),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;
export type ProjectQuery = z.infer<typeof ProjectQuerySchema>;
export type OrgIdParam = z.infer<typeof OrgIdParamSchema>;
export type ProjectParam = z.infer<typeof ProjectParamSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface ProjectDTO {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  metadata: Record<string, unknown> | null;
  queueCount: number;
  jobCount: number;
  activeWorkerCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedProjectsDTO {
  items: ProjectDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
