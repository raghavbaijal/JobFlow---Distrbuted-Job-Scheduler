import { Membership, Organization, Role } from '@prisma/client';
import { prisma } from 'database';

// ─── Aggregate Types ───────────────────────────────────────────────────────

/** Membership row joined with its parent Organization row. */
export type MembershipWithOrganization = Membership & {
  organization: Organization;
};

// ─── Interface ─────────────────────────────────────────────────────────────

export interface IMembershipRepository {
  create(data: { organizationId: string; userId: string; role: Role }): Promise<Membership>;
  findByUserAndOrg(userId: string, organizationId: string): Promise<Membership | null>;
  /**
   * Returns all memberships for a user, each including the parent organization.
   */
  findAllByUserId(userId: string): Promise<MembershipWithOrganization[]>;
}

// ─── Implementation ────────────────────────────────────────────────────────

export class PrismaMembershipRepository implements IMembershipRepository {
  public async create(data: { organizationId: string; userId: string; role: Role }): Promise<Membership> {
    return prisma.membership.create({
      data: {
        organizationId: data.organizationId,
        userId: data.userId,
        role: data.role,
      },
    });
  }

  public async findByUserAndOrg(userId: string, organizationId: string): Promise<Membership | null> {
    return prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
    });
  }

  public async findAllByUserId(userId: string): Promise<MembershipWithOrganization[]> {
    return prisma.membership.findMany({
      where: { userId },
      include: {
        organization: true,
      },
    });
  }
}
