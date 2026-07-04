import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateProjectUseCase } from '../usecases/project/create-project.usecase.js';
import { GetProjectUseCase } from '../usecases/project/get-project.usecase.js';
import { ListProjectsUseCase } from '../usecases/project/list-projects.usecase.js';
import { UpdateProjectUseCase } from '../usecases/project/update-project.usecase.js';
import { DeleteProjectUseCase } from '../usecases/project/delete-project.usecase.js';
import { ArchiveProjectUseCase } from '../usecases/project/archive-project.usecase.js';
import { RestoreProjectUseCase } from '../usecases/project/restore-project.usecase.js';
import { ListOrganizationsUseCase } from '../usecases/organization/list-organizations.usecase.js';
import { GetOrganizationUseCase } from '../usecases/organization/get-organization.usecase.js';
import { UpdateOrganizationUseCase } from '../usecases/organization/update-organization.usecase.js';
import { OrganizationController } from '../controllers/organization.controller.js';
import { ProjectController } from '../controllers/project.controller.js';
import type { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IOrganizationRepository } from '../repositories/organization.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { RouterContainer } from '../routes/index.js';
import { ProjectStatus, Role } from '@prisma/client';

const testSecret = 'supersecretjwtkeyslongerthan16characters';
const testRefreshSecret = 'supersecretrefreshkeyslongerthan16characters';

const orgId = 'org-12300000-0000-0000-0000-000000000000';
const projectId = 'proj-12300000-0000-0000-0000-000000000000';

const mockDbProject: ProjectWithMetrics = {
  id: projectId,
  organizationId: orgId,
  name: 'Test Project',
  slug: 'test-project',
  description: 'Integration test description',
  status: ProjectStatus.ACTIVE,
  metadata: { key: 'value' },
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
  deletedAt: null,
  queueCount: 2,
  jobCount: 40,
  activeWorkerCount: 1,
};

interface MockRepos {
  projectRepo: IProjectRepository;
  organizationRepo: IOrganizationRepository;
  membershipRepo: IMembershipRepository;
}

function buildMockRepos(): MockRepos {
  return {
    projectRepo: {
      create: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      update: vi.fn(),
      softDelete: vi.fn(),
      findAll: vi.fn(),
    } as unknown as IProjectRepository,
    organizationRepo: {
      create: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      update: vi.fn(),
      findUserOrganizations: vi.fn(),
      getOrganizationDetails: vi.fn(),
    } as unknown as IOrganizationRepository,
    membershipRepo: {
      create: vi.fn(),
      findByUserAndOrg: vi.fn(),
      findAllByUserId: vi.fn(),
    } as unknown as IMembershipRepository,
  };
}

function buildApp(repos: MockRepos) {
  const jwtService = new JWTService({
    jwtSecret: testSecret,
    jwtExpiresIn: '15m',
    refreshSecret: testRefreshSecret,
    refreshExpiresIn: '7d',
  });

  const listOrganizationsUseCase = new ListOrganizationsUseCase(repos.organizationRepo);
  const getOrganizationUseCase = new GetOrganizationUseCase(repos.organizationRepo);
  const updateOrganizationUseCase = new UpdateOrganizationUseCase(repos.organizationRepo, repos.membershipRepo);

  const createProjectUseCase = new CreateProjectUseCase(repos.projectRepo, repos.membershipRepo);
  const getProjectUseCase = new GetProjectUseCase(repos.projectRepo, repos.membershipRepo);
  const listProjectsUseCase = new ListProjectsUseCase(repos.projectRepo, repos.membershipRepo);
  const updateProjectUseCase = new UpdateProjectUseCase(repos.projectRepo, repos.membershipRepo);
  const deleteProjectUseCase = new DeleteProjectUseCase(repos.projectRepo, repos.membershipRepo);
  const archiveProjectUseCase = new ArchiveProjectUseCase(repos.projectRepo, repos.membershipRepo);
  const restoreProjectUseCase = new RestoreProjectUseCase(repos.projectRepo, repos.membershipRepo);

  const organizationController = new OrganizationController(
    listOrganizationsUseCase,
    getOrganizationUseCase,
    updateOrganizationUseCase,
  );

  const projectController = new ProjectController(
    createProjectUseCase,
    getProjectUseCase,
    listProjectsUseCase,
    updateProjectUseCase,
    deleteProjectUseCase,
    archiveProjectUseCase,
    restoreProjectUseCase,
  );

  const container: RouterContainer = {
    healthController: {
      live: vi.fn(),
      ready: vi.fn(),
      health: vi.fn(),
    } as unknown as RouterContainer['healthController'],
    authController: {
      register: vi.fn(),
      login: vi.fn(),
      refresh: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
    } as unknown as RouterContainer['authController'],
    currentUserController: {
      getMe: vi.fn(),
      getSessions: vi.fn(),
    } as unknown as RouterContainer['currentUserController'],
    organizationController,
    projectController,
    queueController: {
      createQueue: vi.fn(),
      getQueue: vi.fn(),
      listQueues: vi.fn(),
      updateQueue: vi.fn(),
      deleteQueue: vi.fn(),
      pauseQueue: vi.fn(),
      resumeQueue: vi.fn(),
    } as unknown as RouterContainer['queueController'],
    retryPolicyController: {
      createRetryPolicy: vi.fn(),
      updateRetryPolicy: vi.fn(),
      deleteRetryPolicy: vi.fn(),
    } as unknown as RouterContainer['retryPolicyController'],
    queueMetricsController: {
      getQueueMetrics: vi.fn(),
    } as unknown as RouterContainer['queueMetricsController'],
    jobController: {
      createJob: vi.fn(),
      listJobs: vi.fn(),
      getJob: vi.fn(),
      updateJob: vi.fn(),
      deleteJob: vi.fn(),
      retryJob: vi.fn(),
      cancelJob: vi.fn(),
      getJobHistory: vi.fn(),
    } as unknown as RouterContainer['jobController'],
    batchController: {
      createBatch: vi.fn(),
    } as unknown as RouterContainer['batchController'],
    scheduleController: {
      scheduleJob: vi.fn(),
      createRecurringJob: vi.fn(),
    } as unknown as RouterContainer['scheduleController'],
    workerController: {
      listWorkers: vi.fn(),
      getWorker: vi.fn(),
      getWorkerJobs: vi.fn(),
      pauseWorker: vi.fn(),
      resumeWorker: vi.fn(),
    } as unknown as RouterContainer['workerController'],
    jwtService,
  };

  const app = createApp(container);
  return { app, jwtService };
}

describe('Organizations & Projects HTTP Integration Tests', () => {
  let repos: MockRepos;

  beforeEach(() => {
    repos = buildMockRepos();
  });

  function getAccessToken(jwtService: JWTService, role: Role = Role.OWNER) {
    return jwtService.generateAccessToken({
      userId: 'user-123',
      sessionId: 'sess-123',
      organizationIds: [orgId],
      roles: [role],
      tokenVersion: 1,
    });
  }

  describe('POST /projects', () => {
    it('successfully creates project with owner role', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.spyOn(repos.projectRepo, 'findBySlug').mockResolvedValue(null);
      vi.spyOn(repos.projectRepo, 'create').mockResolvedValue(mockDbProject);

      const res = await request(app)
        .post(`/projects?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Test Project',
          description: 'Integration test description',
          metadata: { key: 'value' },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(projectId);
      expect(res.body.data.slug).toBe('test-project');
    });

    it('returns 403 Forbidden if user has MEMBER role (creation restricted to owner/admin)', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.MEMBER);

      const res = await request(app)
        .post(`/projects?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Member Project' });

      expect(res.status).toBe(403);
    });

    it('returns 409 Conflict if project with the same slug/name already exists', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.spyOn(repos.projectRepo, 'findBySlug').mockResolvedValue(mockDbProject);

      const res = await request(app)
        .post(`/projects?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Test Project' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });
  });

  describe('GET /projects', () => {
    it('successfully retrieves a list of projects with pagination', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.MEMBER);

      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.spyOn(repos.projectRepo, 'findAll').mockResolvedValue({
        items: [mockDbProject],
        total: 1,
      });

      const res = await request(app)
        .get(`/projects?organizationId=${orgId}&page=1&limit=10`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.total).toBe(1);
    });
  });

  describe('GET /projects/:projectId', () => {
    it('successfully retrieves project details', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.MEMBER);

      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockDbProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const res = await request(app)
        .get(`/projects/${projectId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.queueCount).toBe(2);
      expect(res.body.data.jobCount).toBe(40);
    });
  });

  describe('DELETE /projects/:projectId', () => {
    it('successfully soft deletes project if user is OWNER', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.OWNER);

      vi.spyOn(repos.projectRepo, 'findById').mockResolvedValue(mockDbProject);
      vi.spyOn(repos.membershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId: 'user-123',
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      vi.spyOn(repos.projectRepo, 'softDelete').mockResolvedValue();

      const res = await request(app)
        .delete(`/projects/${projectId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('returns 403 Forbidden for soft delete if user is ADMIN', async () => {
      const { app, jwtService } = buildApp(repos);
      const token = getAccessToken(jwtService, Role.ADMIN);

      const res = await request(app)
        .delete(`/projects/${projectId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
