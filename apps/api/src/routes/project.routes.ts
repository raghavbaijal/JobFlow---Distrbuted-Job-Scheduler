import { Router, Request, Response, NextFunction } from 'express';
import { ProjectController } from '../controllers/project.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { createRequireOrganization } from '../middleware/require-organization.js';
import { createRequireRole } from '../middleware/require-role.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateProjectSchema, UpdateProjectSchema, ProjectQuerySchema } from 'contracts';
import { AuthenticationError } from '../utils/errors.js';

/**
 * Middleware to resolve organization context from query, headers, or default auth context.
 * Propagates organizationId to req.params.orgId so that standard guards can process it.
 */
function resolveOrganizationContext(req: Request, _res: Response, next: NextFunction): void {
  const orgId =
    (req.query.organizationId as string) ||
    (req.headers['x-organization-id'] as string) ||
    req.authContext?.organizationIds[0];

  if (!orgId) {
    return next(
      new AuthenticationError(
        'Organization context not found. Provide organizationId query param or x-organization-id header.',
      ),
    );
  }

  req.params.orgId = orgId;
  next();
}

export function createProjectRouter(
  projectController: ProjectController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /projects (Create Project)
  router.post(
    '/',
    requireAuth,
    resolveOrganizationContext,
    createRequireRole('param:orgId', 'ADMIN'),
    validateBody(CreateProjectSchema),
    projectController.createProject,
  );

  // GET /projects (List Projects)
  router.get(
    '/',
    requireAuth,
    resolveOrganizationContext,
    createRequireOrganization('orgId'),
    validateQuery(ProjectQuerySchema),
    projectController.listProjects,
  );

  // GET /projects/:id (Get Project Details)
  router.get(
    '/:projectId',
    requireAuth,
    // First, resolve the project to check its orgId so we can assert organization membership.
    // To do this simply, the controller will verify the project belongs to the resolved orgId.
    resolveOrganizationContext,
    createRequireOrganization('orgId'),
    projectController.getProject,
  );

  // PATCH /projects/:id (Update Project)
  router.patch(
    '/:projectId',
    requireAuth,
    resolveOrganizationContext,
    createRequireRole('param:orgId', 'ADMIN'),
    validateBody(UpdateProjectSchema),
    projectController.updateProject,
  );

  // DELETE /projects/:id (Soft Delete Project)
  router.delete(
    '/:projectId',
    requireAuth,
    resolveOrganizationContext,
    createRequireRole('param:orgId', 'OWNER'),
    projectController.deleteProject,
  );

  // POST /projects/:id/archive (Archive Project)
  router.post(
    '/:projectId/archive',
    requireAuth,
    resolveOrganizationContext,
    createRequireRole('param:orgId', 'ADMIN'),
    projectController.archiveProject,
  );

  // POST /projects/:id/restore (Restore Project)
  router.post(
    '/:projectId/restore',
    requireAuth,
    resolveOrganizationContext,
    createRequireRole('param:orgId', 'OWNER'),
    projectController.restoreProject,
  );

  return router;
}
