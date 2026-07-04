import { IUserRepository } from '../../repositories/user.repository.js';
import { IMembershipRepository, MembershipWithOrganization } from '../../repositories/membership.repository.js';
import { AuthenticationError } from '../../utils/errors.js';

// ─── Output DTOs ───────────────────────────────────────────────────────────

export interface CurrentUserMembership {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
  joinedAt: Date;
}

/**
 * A fully-hydrated, sanitised representation of the authenticated user.
 *
 * Explicitly excluded fields: passwordHash, deletedAt, updatedAt,
 * tokenVersion, and all internal FK identifiers not needed by the client.
 */
export interface CurrentUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
  memberships: CurrentUserMembership[];
}

// ─── Input DTO ─────────────────────────────────────────────────────────────

export interface GetCurrentUserInput {
  /** The user ID extracted from a verified access token payload. */
  userId: string;
}

// ─── Use Case ──────────────────────────────────────────────────────────────

/**
 * GetCurrentUserUseCase loads the authenticated user and their organization
 * memberships in a single coordinated read:
 *
 *   Find user by ID
 *      ↓
 *   Find memberships  (includes organization rows)
 *      ↓
 *   Build CurrentUser DTO  (no sensitive fields)
 *      ↓
 *   Return CurrentUser
 *
 * Uses only repository interfaces — no Prisma access, no HTTP context.
 */
export class GetCurrentUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: GetCurrentUserInput): Promise<CurrentUser> {
    // ── 1. Load user ───────────────────────────────────────────────────────
    const user = await this.userRepo.findById(input.userId);
    if (!user) {
      // The access token referenced a user that has since been deleted.
      throw new AuthenticationError('User not found or session is no longer valid');
    }

    // ── 2. Load memberships (with organisation rows) ───────────────────────
    const memberships = await this.membershipRepo.findAllByUserId(user.id);

    // ── 3. Assemble sanitised DTO ──────────────────────────────────────────
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: user.createdAt,
      memberships: memberships.map(this.toMembershipDTO),
    };
  }

  // ─── Private mappers ─────────────────────────────────────────────────────

  private toMembershipDTO(m: MembershipWithOrganization): CurrentUserMembership {
    return {
      organizationId: m.organizationId,
      organizationName: m.organization.name,
      organizationSlug: m.organization.slug,
      role: m.role as string,
      joinedAt: m.createdAt,
    };
  }
}
