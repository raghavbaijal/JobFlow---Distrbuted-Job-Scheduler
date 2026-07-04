import { IOrganizationRepository } from '../../repositories/organization.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { NotFoundError, AuthorizationError } from '../../utils/errors.js';
import { Organization } from '@prisma/client';

export interface UpdateOrganizationInput {
  organizationId: string;
  userId: string;
  name: string;
}

export class UpdateOrganizationUseCase {
  constructor(
    private readonly organizationRepo: IOrganizationRepository,
    private readonly membershipRepo: IMembershipRepository,
  ) {}

  public async execute(input: UpdateOrganizationInput): Promise<Organization> {
    const membership = await this.membershipRepo.findByUserAndOrg(input.userId, input.organizationId);
    if (!membership) {
      throw new NotFoundError('Organization not found or you are not a member');
    }

    if (membership.role !== 'OWNER' && membership.role !== 'ADMIN') {
      throw new AuthorizationError('You do not have permission to update this organization');
    }

    return this.organizationRepo.update(input.organizationId, { name: input.name });
  }
}
