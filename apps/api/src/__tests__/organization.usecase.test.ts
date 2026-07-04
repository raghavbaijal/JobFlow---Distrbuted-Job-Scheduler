import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ListOrganizationsUseCase } from '../usecases/organization/list-organizations.usecase.js';
import { GetOrganizationUseCase } from '../usecases/organization/get-organization.usecase.js';
import { UpdateOrganizationUseCase } from '../usecases/organization/update-organization.usecase.js';
import { IOrganizationRepository } from '../repositories/organization.repository.js';
import { IMembershipRepository } from '../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../utils/errors.js';
import { Role } from '@prisma/client';

describe('Organization Use Cases', () => {
  let mockOrganizationRepo: IOrganizationRepository;
  let mockMembershipRepo: IMembershipRepository;

  beforeEach(() => {
    mockOrganizationRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      update: vi.fn(),
      findUserOrganizations: vi.fn(),
      getOrganizationDetails: vi.fn(),
    };

    mockMembershipRepo = {
      create: vi.fn(),
      findByUserAndOrg: vi.fn(),
      findAllByUserId: vi.fn(),
    };
  });

  describe('ListOrganizationsUseCase', () => {
    it('should retrieve list of organizations for a user', async () => {
      const mockUserOrgs = [
        {
          id: 'org-1',
          name: 'Org One',
          slug: 'org-one',
          createdAt: new Date(),
          updatedAt: new Date(),
          role: Role.OWNER,
        },
      ];

      vi.spyOn(mockOrganizationRepo, 'findUserOrganizations').mockResolvedValue(mockUserOrgs);

      const useCase = new ListOrganizationsUseCase(mockOrganizationRepo);
      const result = await useCase.execute({ userId: 'user-1' });

      expect(result).toEqual(mockUserOrgs);
      expect(mockOrganizationRepo.findUserOrganizations).toHaveBeenCalledWith('user-1');
    });
  });

  describe('GetOrganizationUseCase', () => {
    it('should retrieve organization details if user is a member', async () => {
      const mockDetails = {
        id: 'org-1',
        name: 'Org One',
        slug: 'org-one',
        createdAt: new Date(),
        updatedAt: new Date(),
        memberCount: 5,
        projectCount: 2,
        role: Role.MEMBER,
      };

      vi.spyOn(mockOrganizationRepo, 'getOrganizationDetails').mockResolvedValue(mockDetails);

      const useCase = new GetOrganizationUseCase(mockOrganizationRepo);
      const result = await useCase.execute({ organizationId: 'org-1', userId: 'user-1' });

      expect(result).toEqual(mockDetails);
      expect(mockOrganizationRepo.getOrganizationDetails).toHaveBeenCalledWith('org-1', 'user-1');
    });

    it('should throw NotFoundError if organization does not exist or user is not a member', async () => {
      vi.spyOn(mockOrganizationRepo, 'getOrganizationDetails').mockResolvedValue(null);

      const useCase = new GetOrganizationUseCase(mockOrganizationRepo);

      await expect(
        useCase.execute({ organizationId: 'org-1', userId: 'user-1' }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('UpdateOrganizationUseCase', () => {
    const orgId = 'org-1';
    const userId = 'user-1';
    const updatedName = 'New Org Name';

    it('should update organization name if user is OWNER', async () => {
      const mockMembership = {
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.OWNER,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUpdatedOrg = {
        id: orgId,
        name: updatedName,
        slug: 'org-one',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };

      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockOrganizationRepo, 'update').mockResolvedValue(mockUpdatedOrg);

      const useCase = new UpdateOrganizationUseCase(mockOrganizationRepo, mockMembershipRepo);
      const result = await useCase.execute({ organizationId: orgId, userId, name: updatedName });

      expect(result).toEqual(mockUpdatedOrg);
      expect(mockOrganizationRepo.update).toHaveBeenCalledWith(orgId, { name: updatedName });
    });

    it('should update organization name if user is ADMIN', async () => {
      const mockMembership = {
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.ADMIN,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockUpdatedOrg = {
        id: orgId,
        name: updatedName,
        slug: 'org-one',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };

      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);
      vi.spyOn(mockOrganizationRepo, 'update').mockResolvedValue(mockUpdatedOrg);

      const useCase = new UpdateOrganizationUseCase(mockOrganizationRepo, mockMembershipRepo);
      const result = await useCase.execute({ organizationId: orgId, userId, name: updatedName });

      expect(result).toEqual(mockUpdatedOrg);
    });

    it('should throw AuthorizationError if user is only MEMBER', async () => {
      const mockMembership = {
        id: 'mem-1',
        organizationId: orgId,
        userId,
        role: Role.MEMBER,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(mockMembership);

      const useCase = new UpdateOrganizationUseCase(mockOrganizationRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ organizationId: orgId, userId, name: updatedName }),
      ).rejects.toThrow(AuthorizationError);
    });

    it('should throw NotFoundError if user is not a member of the organization', async () => {
      vi.spyOn(mockMembershipRepo, 'findByUserAndOrg').mockResolvedValue(null);

      const useCase = new UpdateOrganizationUseCase(mockOrganizationRepo, mockMembershipRepo);

      await expect(
        useCase.execute({ organizationId: orgId, userId, name: updatedName }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
