import { OrganizationDetails, UserOrganization } from '../repositories/organization.repository.js';
import { OrganizationListItemDTO, OrganizationDetailDTO } from 'contracts';

export class OrganizationMapper {
  public static toListItemDTO(org: UserOrganization): OrganizationListItemDTO {
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      userRole: org.role,
      createdAt: org.createdAt,
    };
  }

  public static toDetailDTO(org: OrganizationDetails): OrganizationDetailDTO {
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      memberCount: org.memberCount,
      projectCount: org.projectCount,
      userRole: org.role,
      createdAt: org.createdAt,
      updatedAt: org.updatedAt,
    };
  }
}
