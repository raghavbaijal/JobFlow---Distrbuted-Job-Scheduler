import { Request, Response, NextFunction } from 'express';
import { CreateProjectUseCase } from '../usecases/project/create-project.usecase.js';
import { GetProjectUseCase } from '../usecases/project/get-project.usecase.js';
import { ListProjectsUseCase } from '../usecases/project/list-projects.usecase.js';
import { UpdateProjectUseCase } from '../usecases/project/update-project.usecase.js';
import { DeleteProjectUseCase } from '../usecases/project/delete-project.usecase.js';
import { ArchiveProjectUseCase } from '../usecases/project/archive-project.usecase.js';
import { RestoreProjectUseCase } from '../usecases/project/restore-project.usecase.js';
import { ProjectMapper } from '../mappers/project.mapper.js';
import { AuthenticationError } from '../utils/errors.js';
import { ProjectStatus } from '@prisma/client';
import { ProjectQuery } from 'contracts';

export class ProjectController {
  constructor(
    private readonly createProjectUseCase: CreateProjectUseCase,
    private readonly getProjectUseCase: GetProjectUseCase,
    private readonly listProjectsUseCase: ListProjectsUseCase,
    private readonly updateProjectUseCase: UpdateProjectUseCase,
    private readonly deleteProjectUseCase: DeleteProjectUseCase,
    private readonly archiveProjectUseCase: ArchiveProjectUseCase,
    private readonly restoreProjectUseCase: RestoreProjectUseCase,
  ) {}

  public createProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId } = req.params;
      const { name, description, metadata } = req.body;

      const project = await this.createProjectUseCase.execute({
        organizationId: orgId,
        name,
        description,
        metadata,
        userId,
      });

      res.status(201).json({
        success: true,
        data: ProjectMapper.toDTO(project),
      });
    } catch (err) {
      next(err);
    }
  };

  public getProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId, projectId } = req.params;

      const project = await this.getProjectUseCase.execute({
        projectId,
        organizationId: orgId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: ProjectMapper.toDTO(project),
      });
    } catch (err) {
      next(err);
    }
  };

  public listProjects = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId } = req.params;
      const { page, limit, search, status, sortBy, sortOrder } = req.query as unknown as ProjectQuery;

      const result = await this.listProjectsUseCase.execute({
        organizationId: orgId,
        userId,
        page,
        limit,
        search,
        status: status as ProjectStatus | undefined,
        sortBy,
        sortOrder,
      });

      res.status(200).json({
        success: true,
        data: {
          items: result.items.map((p) => ProjectMapper.toDTO(p)),
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  public updateProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId, projectId } = req.params;
      const { name, description, metadata } = req.body;

      const project = await this.updateProjectUseCase.execute({
        projectId,
        organizationId: orgId,
        userId,
        name,
        description,
        metadata,
      });

      res.status(200).json({
        success: true,
        data: ProjectMapper.toDTO(project),
      });
    } catch (err) {
      next(err);
    }
  };

  public deleteProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId, projectId } = req.params;

      await this.deleteProjectUseCase.execute({
        projectId,
        organizationId: orgId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: { message: 'Project deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  };

  public archiveProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId, projectId } = req.params;

      const project = await this.archiveProjectUseCase.execute({
        projectId,
        organizationId: orgId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: ProjectMapper.toDTO(project),
      });
    } catch (err) {
      next(err);
    }
  };

  public restoreProject = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { orgId, projectId } = req.params;

      const project = await this.restoreProjectUseCase.execute({
        projectId,
        organizationId: orgId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: ProjectMapper.toDTO(project),
      });
    } catch (err) {
      next(err);
    }
  };
}
