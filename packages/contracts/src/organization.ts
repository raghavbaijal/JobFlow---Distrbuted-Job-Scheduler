import { z } from 'zod';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const UpdateOrganizationSchema = z.object({
  name: z
    .string()
    .min(1, 'Organization name cannot be empty')
    .max(255, 'Organization name cannot exceed 255 characters'),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type UpdateOrganizationInput = z.infer<typeof UpdateOrganizationSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface OrganizationDTO {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationDetailDTO extends OrganizationDTO {
  memberCount: number;
  projectCount: number;
  userRole: string;
}

export interface OrganizationListItemDTO {
  id: string;
  name: string;
  slug: string;
  userRole: string;
  createdAt: Date;
}
