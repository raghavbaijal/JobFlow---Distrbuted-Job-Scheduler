import { z } from 'zod';

// ─── Request Schemas ───────────────────────────────────────────────────────

export const RegisterRequestSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  firstName: z.string().min(1, 'First name cannot be empty').max(100).optional(),
  lastName: z.string().min(1, 'Last name cannot be empty').max(100).optional(),
  organizationName: z.string().min(1, 'Organisation name cannot be empty').max(255).optional(),
});

export const LoginRequestSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

// ─── Inferred Types ────────────────────────────────────────────────────────

export type RegisterInput = z.infer<typeof RegisterRequestSchema>;
export type LoginInput = z.infer<typeof LoginRequestSchema>;

// ─── Response DTOs ─────────────────────────────────────────────────────────

export interface UserDTO {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
}


export interface MembershipDTO {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
  createdAt: Date;
}

export interface AuthResponseDTO {
  user: UserDTO;
  accessToken: string;
  expiresAt: Date;
}

export interface CurrentUserMembershipDTO {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
  joinedAt: Date;
}

export interface CurrentUserDTO {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
  memberships: CurrentUserMembershipDTO[];
}
