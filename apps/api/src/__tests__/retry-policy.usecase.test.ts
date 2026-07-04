import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CreateRetryPolicyUseCase } from '../usecases/retry-policy/create-retry-policy.usecase.js';
import { UpdateRetryPolicyUseCase } from '../usecases/retry-policy/update-retry-policy.usecase.js';
import { DeleteRetryPolicyUseCase } from '../usecases/retry-policy/delete-retry-policy.usecase.js';
import type { IRetryPolicyRepository } from '../repositories/retry-policy.repository.js';
import { IProjectRepository, ProjectWithMetrics } from '../repositories/project.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import { AuthorizationError, ConflictError, ValidationError } from '../utils/errors.js';
import { Role, BackoffType, RetryPolicy, Membership } from '@prisma/client';

describe('Retry Policy Use Cases', () => {
  let mockRetryPolicyRepo: IRetryPolicyRepository;
  let mockProjectRepo: IProjectRepository;
  let mockMembershipRepo: IMembershipRepository;

  const projectId = 'proj-123';
  const orgId = 'org-123';
  const userId = 'user-123';
  const policyId = 'policy-123';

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

  const mockPolicy: RetryPolicy = {
    id: policyId,
    projectId,
    name: 'exponential-backoff',
    maxAttempts: 5,
    backoffType: BackoffType.EXPONENTIAL,
    backoffDelayMs: 1000,
    maxBackoffDelayMs: 60000,
    backoffMultiplier: 2.0,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    mockRetryPolicyRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByName: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findAllByProjectId: vi.fn(),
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
  });

  describe('CreateRetryPolicyUseCase', () => {
    it('successfully creates retry policy if user is ADMIN', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockRetryPolicyRepo, 'findByName').mockResolvedValue(null);
      vi.spyOn(mockRetryPolicyRepo, 'create').mockResolvedValue(mockPolicy);

      const useCase = new CreateRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        projectId,
        name: 'exponential-backoff',
        maxAttempts: 5,
        backoffType: BackoffType.EXPONENTIAL,
        backoffDelayMs: 1000,
        maxBackoffDelayMs: 60000,
        backoffMultiplier: 2.0,
        userId,
      });

      expect(result).toEqual(mockPolicy);
    });

    it('throws ValidationError if backoffDelayMs > maxBackoffDelayMs', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new CreateRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          projectId,
          name: 'invalid-policy',
          maxAttempts: 3,
          backoffType: BackoffType.CONSTANT,
          backoffDelayMs: 5000,
          maxBackoffDelayMs: 2000,
          backoffMultiplier: 1.0,
          userId,
        }),
      ).rejects.toThrow(ValidationError);
    });

    it('throws ConflictError if policy name already exists in project', async () => {
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockRetryPolicyRepo, 'findByName').mockResolvedValue(mockPolicy);

      const useCase = new CreateRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          projectId,
          name: 'exponential-backoff',
          maxAttempts: 5,
          backoffType: BackoffType.EXPONENTIAL,
          backoffDelayMs: 1000,
          maxBackoffDelayMs: 60000,
          backoffMultiplier: 2.0,
          userId,
        }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('UpdateRetryPolicyUseCase', () => {
    it('successfully updates retry policy config if user is ADMIN', async () => {
      vi.spyOn(mockRetryPolicyRepo, 'findById').mockResolvedValue(mockPolicy);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockRetryPolicyRepo, 'update').mockResolvedValue({ ...mockPolicy, maxAttempts: 10 });

      const useCase = new UpdateRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);
      const result = await useCase.execute({
        policyId,
        userId,
        maxAttempts: 10,
      });

      expect(result.maxAttempts).toBe(10);
    });

    it('throws ValidationError if updated backoff bounds are invalid', async () => {
      vi.spyOn(mockRetryPolicyRepo, 'findById').mockResolvedValue(mockPolicy);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new UpdateRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({
          policyId,
          userId,
          backoffDelayMs: 70000,
        }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('DeleteRetryPolicyUseCase', () => {
    it('successfully deletes retry policy if user is OWNER', async () => {
      vi.spyOn(mockRetryPolicyRepo, 'findById').mockResolvedValue(mockPolicy);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);
      vi.spyOn(mockRetryPolicyRepo, 'delete').mockResolvedValue();

      const useCase = new DeleteRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);
      await useCase.execute({ policyId, userId });

      expect(mockRetryPolicyRepo.delete).toHaveBeenCalledWith(policyId);
    });

    it('throws AuthorizationError on delete if user is ADMIN', async () => {
      vi.spyOn(mockRetryPolicyRepo, 'findById').mockResolvedValue(mockPolicy);
      vi.spyOn(mockProjectRepo, 'findById').mockResolvedValue(mockProject);
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue({
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Membership);

      const useCase = new DeleteRetryPolicyUseCase(mockRetryPolicyRepo, mockProjectRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ policyId, userId }),
      ).rejects.toThrow(AuthorizationError);
    });
  });
});
