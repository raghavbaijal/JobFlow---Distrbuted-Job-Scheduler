import { IOrganizationRepository, UserOrganization } from '../../repositories/organization.repository.js';

export interface ListOrganizationsInput {
  userId: string;
}

export class ListOrganizationsUseCase {
  constructor(private readonly organizationRepo: IOrganizationRepository) {}

  public async execute(input: ListOrganizationsInput): Promise<UserOrganization[]> {
    return this.organizationRepo.findUserOrganizations(input.userId);
  }
}
