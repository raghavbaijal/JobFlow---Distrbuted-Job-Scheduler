import { Organization, Role } from '@prisma/client';
import { prisma } from 'database';

export interface UserOrganization {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  role: Role;
}

export interface OrganizationDetails {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
  memberCount: number;
  projectCount: number;
  role: Role;
}

export interface IOrganizationRepository {
  create(data: { name: string; slug: string }): Promise<Organization>;
  findById(id: string): Promise<Organization | null>;
  findBySlug(slug: string): Promise<Organization | null>;
  update(id: string, data: { name: string; slug?: string }): Promise<Organization>;
  findUserOrganizations(userId: string): Promise<UserOrganization[]>;
  getOrganizationDetails(id: string, userId: string): Promise<OrganizationDetails | null>;
}

export class PrismaOrganizationRepository implements IOrganizationRepository {
  public async create(data: { name: string; slug: string }): Promise<Organization> {
    return prisma.organization.create({
      data: {
        name: data.name,
        slug: data.slug,
      },
    });
  }

  public async findById(id: string): Promise<Organization | null> {
    return prisma.organization.findFirst({
      where: { id, deletedAt: null },
    });
  }

  public async findBySlug(slug: string): Promise<Organization | null> {
    return prisma.organization.findFirst({
      where: { slug, deletedAt: null },
    });
  }

  public async update(id: string, data: { name: string; slug?: string }): Promise<Organization> {
    return prisma.organization.update({
      where: { id },
      data,
    });
  }

  public async findUserOrganizations(userId: string): Promise<UserOrganization[]> {
    const memberships = await prisma.membership.findMany({
      where: {
        userId,
        organization: { deletedAt: null },
      },
      include: {
        organization: true,
      },
    });

    return memberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      createdAt: m.organization.createdAt,
      updatedAt: m.organization.updatedAt,
      role: m.role,
    }));
  }

  public async getOrganizationDetails(id: string, userId: string): Promise<OrganizationDetails | null> {
    const org = await prisma.organization.findFirst({
      where: { id, deletedAt: null },
      include: {
        memberships: {
          select: { role: true, userId: true },
        },
        _count: {
          select: {
            memberships: true,
            projects: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    if (!org) {
      return null;
    }

    const userMembership = org.memberships.find((m) => m.userId === userId);
    if (!userMembership) {
      return null;
    }

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
      memberCount: org._count.memberships,
      projectCount: org._count.projects,
      role: userMembership.role,
    };
  }
}
