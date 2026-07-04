import { ProjectWithMetrics } from '../repositories/project.repository.js';
import { ProjectDTO } from 'contracts';

export class ProjectMapper {
  public static toDTO(project: ProjectWithMetrics): ProjectDTO {
    return {
      id: project.id,
      organizationId: project.organizationId,
      name: project.name,
      slug: project.slug,
      description: project.description,
      status: project.status,
      metadata: project.metadata ? (project.metadata as Record<string, unknown>) : null,
      queueCount: project.queueCount,
      jobCount: project.jobCount,
      activeWorkerCount: project.activeWorkerCount,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }
}
