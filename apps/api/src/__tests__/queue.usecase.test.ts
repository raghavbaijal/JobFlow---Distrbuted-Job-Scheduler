import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateQueueUseCase } from '../usecases/queue/create-queue.usecase.js';
import { GetQueueUseCase } from '../usecases/queue/get-queue.usecase.js';
import { ListQueuesUseCase } from '../usecases/queue/list-queues.usecase.js';
import { UpdateQueueUseCase } from '../usecases/queue/update-queue.usecase.js';
import { DeleteQueueUseCase } from '../usecases/queue/delete-queue.usecase.js';
import { PauseQueueUseCase } from '../usecases/queue/pause-queue.usecase.js';
import { ResumeQueueUseCase } from '../usecases/queue/resume-queue.usecase.js';
import { GetQueueMetricsUseCase } from '../usecases/queue/get-queue-metrics.usecase.js';
import type { IQueueRepository } from '../repositories/queue.repository.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { IRetryPolicyRepository } from '../repositories/retry-policy.repository.js';
import type { IQueueMetricsRepository } from '../repositories/queue-metrics.repository.js';
import { NotFoundError, AuthorizationError, ConflictError, ValidationError } from '../utils/errors.js';
import { Role, QueueState, Queue, Membership } from '@prisma/client';

describe('Queue Use Cases', () => {
  let mockQueueRepo: IQueueRepository;
  let mockProjectRepo: IProjectRepository;
  let mockMembershipRepo: IMembershipRepository;
  let mockRetryPolicyRepo: IRetryPolicyRepository;
  let mockMetricsRepo: IQueueMetricsRepository;

  const projectId = 'proj-123';
  const orgId = 'org-123';
  const userId = 'user-123';
  const queueId = 'queue-123';

  const mockProject: ProjectWithMetrics = {
    id: projectId,
    organizationId: orgId,
    name: 'Test Project',
    slug: 'test-project',
    description: null,
    status: 'ACTIVE',
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    queueCount: 0,
    jobCount: 0,
    activeWorkerCount: 0,
  };

  const mockQueue: Queue = {
    id: queueId,
    projectId,
    name: 'test-queue',
    description: 'A test queue',
    concurrencyLimit: 10,
    priority: 0,
    maxRetries: 3,
    visibilityTimeout: 30,
    pollingInterval: 1000,
    isDefault: false,
    metadata: null,
    isPaused: false,
    state: QueueState.ACTIVE,
    defaultRetryPolicyId: null,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockQueueRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByName: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAll: vi.fn(),
      claimNextJobs: vi.fn(),
      incrementRunningCount: vi.fn(),
      decrementRunningCount: vi.fn(),
      updateQueueState: vi.fn(),
    };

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

    mockRetryPolicyRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByName: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAllByProjectId: vi.fn(),
    };

    mockMetricsRepo = {
      getMetrics: vi.fn(),
    };
  });

  describe('CreateQueueUseCase', () => {
    it('successfully creates queue if user is OWNER/ADMIN', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'findByName').mockResolvedValue(null);
      vi.spyOn(mockQueueRepo, 'create').mockResolvedValue(mockQueue);

      const useCase = new CreateQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo, mockRetryPolicyRepo);
      const result = await useCase.execute({
        projectId,
        name: 'test-queue',
        userId,
      });

      expect(result).toEqual(mockQueue);
    });

    it('throws ConflictError if queue name already exists in project', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'findByName').mockResolvedValue(mockQueue);

      const useCase = new CreateQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo, mockRetryPolicyRepo);

      await expect(
        useCase.execute({ projectId, name: 'test-queue', userId }),
      ).rejects.toThrow(ConflictError);
    });

    it('throws AuthorizationError if user is only MEMBER', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new CreateQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo, mockRetryPolicyRepo);

      await expect(
        useCase.execute({ projectId, name: 'test-queue', userId }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('GetQueueUseCase', () => {
    it('retrieves queue details successfully', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new GetQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ queueId, userId });

      expect(result).toEqual(mockQueue);
    });
  });

  describe('PauseQueueUseCase', () => {
    it('sets queue state to PAUSED', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'update').mockResolvedValue({ ...mockQueue, state: QueueState.PAUSED });

      const useCase = new PauseQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ queueId, userId });

      expect(result.state).toBe(QueueState.PAUSED);
    });
  });

  describe('ResumeQueueUseCase', () => {
    it('sets queue state to ACTIVE', async () => {
      const pausedQueue = { ...mockQueue, state: QueueState.PAUSED };
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(pausedQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'update').mockResolvedValue({ ...mockQueue, state: QueueState.ACTIVE });

      const useCase = new ResumeQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ queueId, userId });

      expect(result.state).toBe(QueueState.ACTIVE);
    });
  });

  describe('DeleteQueueUseCase', () => {
    it('successfully deletes queue if user is OWNER', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'delete').mockResolvedValue();

      const useCase = new DeleteQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      await useCase.execute({ queueId, userId });

      expect(mockQueueRepo.delete).toHaveBeenCalledWith(queueId);
    });

    it('throws AuthorizationError if user is ADMIN', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new DeleteQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ queueId, userId }),
      ).rejects.toThrow(AuthorizationError);
    });
  });

  describe('ListQueuesUseCase', () => {
    it('successfully lists queues for project', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'findAll').mockResolvedValue({ items: [mockQueue], total: 1 });

      const useCase = new ListQueuesUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        projectId,
        userId,
        page: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'asc',
      });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('UpdateQueueUseCase', () => {
    it('successfully updates queue settings if OWNER/ADMIN', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockQueueRepo, 'update').mockResolvedValue({ ...mockQueue, concurrencyLimit: 50 });

      const useCase = new UpdateQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo, mockRetryPolicyRepo);
      const result = await useCase.execute({
        queueId,
        userId,
        concurrencyLimit: 50,
      });

      expect(result.concurrencyLimit).toBe(50);
    });

    it('throws ValidationError if updated defaultRetryPolicyId does not exist in project', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockRetryPolicyRepo, 'findById').mockResolvedValue(null);

      const useCase = new UpdateQueueUseCase(mockQueueRepo, mockProjectRepo, mockMembershipRepo, mockRetryPolicyRepo);

      await expect(
        useCase.execute({
          queueId,
          userId,
          defaultRetryPolicyId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('GetQueueMetricsUseCase', () => {
    it('successfully returns queue metrics', async () => {
      const mockMetrics = {
        queueId,
        queuedJobs: 5,
        scheduledJobs: 0,
        runningJobs: 1,
        completedJobs: 100,
        failedJobs: 2,
        retriedJobs: 1,
        deadLetterJobs: 0,
        workerCount: 1,
        averageExecutionTime: 120,
        throughput: 0.1,
        lastProcessedAt: new Date(),
      };

      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockMetricsRepo, 'getMetrics').mockResolvedValue(mockMetrics);

      const useCase = new GetQueueMetricsUseCase(mockMetricsRepo, mockQueueRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({ queueId, userId });

      expect(result).toEqual(mockMetrics);
    });

    it('throws NotFoundError if metrics repo returns null', async () => {
      vi.spyOn(mockQueueRepo, 'findById').mockResolvedValue(mockQueue);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockMetricsRepo, 'getMetrics').mockResolvedValue(null);

      const useCase = new GetQueueMetricsUseCase(mockMetricsRepo, mockQueueRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ queueId, userId }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
