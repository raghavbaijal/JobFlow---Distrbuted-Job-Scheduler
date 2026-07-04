import { IOrganizationRepository, OrganizationDetails } from '../../repositories/organization.repository.js';
import { NotFoundError } from '../../utils/errors.js';

export interface GetOrganizationInput {
  organizationId: string;
  userId: string;
}

export class GetOrganizationUseCase {
  constructor(private readonly organizationRepo: IOrganizationRepository) {}

  public async execute(input: GetOrganizationInput): Promise<OrganizationDetails> {
    const details = await this.organizationRepo.getOrganizationDetails(input.organizationId, input.userId);
    if (!details) {
      throw new NotFoundError('Organization not found or you are not a member');
    }
    return details;
  }
}
