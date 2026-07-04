import { Router } from 'express';
import { OrganizationController } from '../controllers/organization.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { createRequireOrganization } from '../middleware/require-organization.js';
import { createRequireRole } from '../middleware/require-role.js';
import { validateBody } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { UpdateOrganizationSchema } from 'contracts';

export function createOrganizationRouter(
  organizationController: OrganizationController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // GET /organizations (list user's organizations)
  router.get('/', requireAuth, organizationController.getOrganizations);

  // GET /organizations/:id (retrieve organization details)
  router.get(
    '/:id',
    requireAuth,
    createRequireOrganization('id'),
    organizationController.getOrganizationById,
  );

  // PATCH /organizations/:id (update organization name)
  router.patch(
    '/:id',
    requireAuth,
    createRequireRole('param:id', 'ADMIN'),
    validateBody(UpdateOrganizationSchema),
    organizationController.updateOrganization,
  );

  return router;
}
