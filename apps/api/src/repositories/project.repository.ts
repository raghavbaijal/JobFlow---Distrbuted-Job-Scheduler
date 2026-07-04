import { Project, ProjectStatus, Prisma } from '@prisma/client';
import { prisma } from 'database';

export interface ProjectWithMetrics extends Project {
  queueCount: number;
  jobCount: number;
  activeWorkerCount: number;
}

export type PrismaProjectWithCount = Project & {
  _count?: {
    queues: number;
    jobs: number;
  } | null;
  workers?: {
    id: string;
  }[] | null;
};

export interface IProjectRepository {
  create(data: {
    name: string;
    slug: string;
    description?: string | null;
    metadata?: Record<string, unknown> | null;
    organizationId: string;
  }): Promise<ProjectWithMetrics>;

  findById(id: string): Promise<ProjectWithMetrics | null>;

  findBySlug(organizationId: string, slug: string): Promise<Project | null>;

  update(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      description: string | null;
      metadata: Record<string, unknown> | null;
      status: ProjectStatus;
    }>,
  ): Promise<ProjectWithMetrics>;

  softDelete(id: string): Promise<void>;

  findAll(params: {
    organizationId: string;
    page: number;
    limit: number;
    search?: string;
    status?: ProjectStatus;
    sortBy: 'name' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: ProjectWithMetrics[]; total: number }>;
}

export class PrismaProjectRepository implements IProjectRepository {
  private mapToMetrics(project: PrismaProjectWithCount): ProjectWithMetrics {
    return {
      id: project.id,
      organizationId: project.organizationId,
      name: project.name,
      slug: project.slug,
      description: project.description,
      status: project.status,
      metadata: project.metadata,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      deletedAt: project.deletedAt,
      queueCount: project._count?.queues ?? 0,
      jobCount: project._count?.jobs ?? 0,
      activeWorkerCount: project.workers?.length ?? 0,
    };
  }

  public async create(data: {
    name: string;
    slug: string;
    description?: string | null;
    metadata?: Record<string, unknown> | null;
    organizationId: string;
  }): Promise<ProjectWithMetrics> {
    const project = await prisma.project.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull,
        organizationId: data.organizationId,
      },
      include: {
        _count: {
          select: {
            queues: true,
            jobs: true,
          },
        },
        workers: {
          where: { status: 'ACTIVE' },
          select: { id: true },
        },
      },
    });

    return this.mapToMetrics(project);
  }

  public async findById(id: string): Promise<ProjectWithMetrics | null> {
    const project = await prisma.project.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: {
            queues: true,
            jobs: true,
          },
        },
        workers: {
          where: { status: 'ACTIVE' },
          select: { id: true },
        },
      },
    });

    if (!project) {
      return null;
    }
    return this.mapToMetrics(project);
  }

  public async findBySlug(organizationId: string, slug: string): Promise<Project | null> {
    return prisma.project.findFirst({
      where: { organizationId, slug, deletedAt: null },
    });
  }

  public async update(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      description: string | null;
      metadata: Record<string, unknown> | null;
      status: ProjectStatus;
    }>,
  ): Promise<ProjectWithMetrics> {
    const updateData: Prisma.ProjectUpdateInput = {
      name: data.name,
      slug: data.slug,
      description: data.description,
      status: data.status,
    };

    if (data.metadata !== undefined) {
      updateData.metadata = (data.metadata as Prisma.InputJsonValue) ?? Prisma.DbNull;
    }

    const project = await prisma.project.update({
      where: { id },
      data: updateData,
      include: {
        _count: {
          select: {
            queues: true,
            jobs: true,
          },
        },
        workers: {
          where: { status: 'ACTIVE' },
          select: { id: true },
        },
      },
    });

    return this.mapToMetrics(project);
  }

  public async softDelete(id: string): Promise<void> {
    await prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  public async findAll(params: {
    organizationId: string;
    page: number;
    limit: number;
    search?: string;
    status?: ProjectStatus;
    sortBy: 'name' | 'createdAt' | 'updatedAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ items: ProjectWithMetrics[]; total: number }> {
    const whereClause: {
      organizationId: string;
      deletedAt: null;
      status?: ProjectStatus;
      OR?: Array<{
        name?: { contains: string; mode: 'insensitive' };
        slug?: { contains: string; mode: 'insensitive' };
      }>;
    } = {
      organizationId: params.organizationId,
      deletedAt: null,
    };

    if (params.status) {
      whereClause.status = params.status;
    }

    if (params.search) {
      whereClause.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { slug: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where: whereClause,
        orderBy: {
          [params.sortBy]: params.sortOrder,
        },
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        include: {
          _count: {
            select: {
              queues: true,
              jobs: true,
            },
          },
          workers: {
            where: { status: 'ACTIVE' },
            select: { id: true },
          },
        },
      }),
      prisma.project.count({
        where: whereClause,
      }),
    ]);

    return {
      items: items.map((project) => this.mapToMetrics(project)),
      total,
    };
  }
}
