import { Request, Response, NextFunction } from 'express';
import { ListOrganizationsUseCase } from '../usecases/organization/list-organizations.usecase.js';
import { GetOrganizationUseCase } from '../usecases/organization/get-organization.usecase.js';
import { UpdateOrganizationUseCase } from '../usecases/organization/update-organization.usecase.js';
import { OrganizationMapper } from '../mappers/organization.mapper.js';
import { AuthenticationError } from '../utils/errors.js';

export class OrganizationController {
  constructor(
    private readonly listOrganizationsUseCase: ListOrganizationsUseCase,
    private readonly getOrganizationUseCase: GetOrganizationUseCase,
    private readonly updateOrganizationUseCase: UpdateOrganizationUseCase,
  ) {}

  public getOrganizations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const orgs = await this.listOrganizationsUseCase.execute({ userId });

      res.status(200).json({
        success: true,
        data: orgs.map((org) => OrganizationMapper.toListItemDTO(org)),
      });
    } catch (err) {
      next(err);
    }
  };

  public getOrganizationById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;

      const org = await this.getOrganizationUseCase.execute({
        organizationId: id,
        userId,
      });

      res.status(200).json({
        success: true,
        data: OrganizationMapper.toDetailDTO(org),
      });
    } catch (err) {
      next(err);
    }
  };

  public updateOrganization = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { id } = req.params;
      const { name } = req.body;

      const org = await this.updateOrganizationUseCase.execute({
        organizationId: id,
        userId,
        name,
      });

      res.status(200).json({
        success: true,
        data: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          createdAt: org.createdAt,
          updatedAt: org.updatedAt,
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
