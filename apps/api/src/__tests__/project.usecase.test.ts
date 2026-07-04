import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateProjectUseCase } from '../usecases/project/create-project.usecase.js';
import { GetProjectUseCase } from '../usecases/project/get-project.usecase.js';
import { ListProjectsUseCase } from '../usecases/project/list-projects.usecase.js';
import { UpdateProjectUseCase } from '../usecases/project/update-project.usecase.js';
import { DeleteProjectUseCase } from '../usecases/project/delete-project.usecase.js';
import { ArchiveProjectUseCase } from '../usecases/project/archive-project.usecase.js';
import { RestoreProjectUseCase } from '../usecases/project/restore-project.usecase.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import { IMembershipRepository } from '../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError, ConflictError } from '../utils/errors.js';
import { Role, ProjectStatus, Project } from '@prisma/client';

describe('Project Use Cases', () => {
  let mockProjectRepo: IProjectRepository;
  let mockMembershipRepo: IMembershipRepository;

  const orgId = 'org-123';
  const userId = 'user-123';
  const projectId = 'proj-123';

  const mockProject: ProjectWithMetrics = {
    id: projectId,
    organizationId: orgId,
    name: 'Project One',
    slug: 'project-one',
    description: 'A test project',
    status: ProjectStatus.ACTIVE,
    metadata: { key: 'value' },
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    queueCount: 1,
    jobCount: 10,
    activeWorkerCount: 2,
  };

  beforeEach(() => {
    mockProjectRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      update: vi.fn(),
      softDelete: vi.fn(),
      findAll: vi.fn(),
    };

    mockMembershipRepo = {
      create: vi.fn(),
      findByUserAndOrg: vi.fn(),
      findAllByUserId: vi.fn(),
    };
  });

  describe('CreateProjectUseCase', () => {
    it('should create project if user is OWNER or ADMIN', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'findBySlug').mockResolvedValue(null);
      vi.spyOn(mockProjectRepo, 'create').mockResolvedValue(mockProject);

      const useCase = new CreateProjectUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        organizationId: orgId,
        name: 'Project One',
        description: 'A test project',
        metadata: { key: 'value' },
        userId,
      });

      expect(result).toEqual(mockProject);
      expect(mockProjectRepo.create).toHaveBeenCalledWith({
        name: 'Project One',
        slug: 'project-one',
        description: 'A test project',
        metadata: { key: 'value' },
        organizationId: orgId,
      });
    });

    it('should generate valid slug from project name', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.OWNER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'findBySlug').mockResolvedValue(null);
      vi.spyOn(mockProjectRepo, 'create').mockResolvedValue(mockProject);

      const useCase = new CreateProjectUseCase(mockProjectRepo, mockMembershipRepo);
      await useCase.execute({
        organizationId: orgId,
        name: 'My Awesome Project!! Version 2',
        userId,
      });

      expect(mockProjectRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        slug: 'my-awesome-project-version-2',
      }));
    });

    it('should throw ConflictError if project slug already exists', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'findBySlug').mockResolvedValue(mockProject);

      const useCase = new CreateProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          organizationId: orgId,
          name: 'Project One',
          userId,
        }),
      ).rejects.toThrow(ConflictError);
    });

    it('should throw AuthorizationError if user is only a MEMBER', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.MEMBER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new CreateProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          organizationId: orgId,
          name: 'Project One',
          userId,
        }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('GetProjectUseCase', () => {
    it('should return project details if user is a member', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.MEMBER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new GetProjectUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ projectId, organizationId: orgId, userId });

      expect(result).toEqual(mockProject);
    });

    it('should throw NotFoundError if project does not exist', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(null);

      const useCase = new GetProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ projectId, organizationId: orgId, userId }),
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw NotFoundError if project belongs to a different organization', async () => {
      const wrongOrgProject = { ...mockProject, organizationId: 'wrong-org' };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(wrongOrgProject);

      const useCase = new GetProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ projectId, organizationId: orgId, userId }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('ListProjectsUseCase', () => {
    it('should list projects with pagination details', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.MEMBER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'findAll').mockResolvedValue({ items: [mockProject], total: 1 });

      const useCase = new ListProjectsUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        organizationId: orgId,
        userId,
        page: 1,
        limit: 20,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(result.items).toEqual([mockProject]);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });
  });

  describe('UpdateProjectUseCase', () => {
    it('should update project if user is ADMIN', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'update').mockResolvedValue({ ...mockProject, name: 'New Name' });

      const useCase = new UpdateProjectUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        projectId,
        organizationId: orgId,
        userId,
        name: 'New Name',
      });

      expect(result.name).toBe('New Name');
    });

    it('should check slug conflict on name update', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.OWNER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'findBySlug').mockResolvedValue({ id: 'other-proj' } as unknown as Project);

      const useCase = new UpdateProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          projectId,
          organizationId: orgId,
          userId,
          name: 'Other Name',
        }),
      ).rejects.toThrow(ConflictError);
    });

    it('should throw AuthorizationError if user is MEMBER', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.MEMBER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new UpdateProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          projectId,
          organizationId: orgId,
          userId,
          name: 'New Name',
        }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('DeleteProjectUseCase', () => {
    it('should soft delete project if user is OWNER', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.OWNER, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'softDelete').mockResolvedValue();

      const useCase = new DeleteProjectUseCase(mockProjectRepo, mockMembershipRepo);
      await useCase.execute({ projectId, organizationId: orgId, userId });

      expect(mockProjectRepo.softDelete).toHaveBeenCalledWith(projectId);
    });

    it('should throw AuthorizationError on delete if user is ADMIN', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new DeleteProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ projectId, organizationId: orgId, userId }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('ArchiveProjectUseCase', () => {
    it('should archive project if user is ADMIN', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'update').mockResolvedValue({ ...mockProject, status: ProjectStatus.ARCHIVED });

      const useCase = new ArchiveProjectUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ projectId, organizationId: orgId, userId });

      expect(result.status).toBe(ProjectStatus.ARCHIVED);
    });
  });

  describe('RestoreProjectUseCase', () => {
    it('should restore project if user is OWNER', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.OWNER, createdAt: new Date(), updatedAt: new Date() };
      const archivedProject = { ...mockProject, status: ProjectStatus.ARCHIVED };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(archivedProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockProjectRepo, 'update').mockResolvedValue({ ...mockProject, status: ProjectStatus.ACTIVE });

      const useCase = new RestoreProjectUseCase(mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ projectId, organizationId: orgId, userId });

      expect(result.status).toBe(ProjectStatus.ACTIVE);
    });

    it('should throw AuthorizationError on restore if user is ADMIN', async () => {
      const mockMembership = { id: 'm-1', organizationId: orgId, userId, role: Role.ADMIN, createdAt: new Date(), updatedAt: new Date() };
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new RestoreProjectUseCase(mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ projectId, organizationId: orgId, userId }),
      ).rejects.toThrow(AuthorizationError);
    });
  });
});
