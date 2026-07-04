import { Request, Response, NextFunction } from 'express';
import { requireOrganization } from '../auth/authorization.js';
import { AuthenticationError } from '../utils/errors.js';

// ─── Factory ───────────────────────────────────────────────────────────────

/**
 * Factory that creates an Express membership-guard middleware.
 *
 * Verifies that the authenticated user is a member of the target
 * organisation.  Does NOT check roles — use createRequireRole for that.
 *
 * Must be placed AFTER requireAuth in the middleware chain.
 *
 * @param organizationIdParam
 *   The name of the route parameter that contains the organisation ID.
 *   Defaults to 'organizationId'.
 *
 * Example:
 *   router.get('/orgs/:organizationId/projects',
 *     requireAuth,
 *     createRequireOrganization('organizationId'),
 *     projectController.list,
 *   );
 *
 * Future extension point:
 *   requireProject(projectId) — verify project access within an org.
 *   Signature reserved:
 *     createRequireProject(projectIdParam: string)
 */
export function createRequireOrganization(organizationIdParam: string = 'organizationId') {
  return function requireOrganizationMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void {
    try {
      const authContext = req.authContext;
      if (!authContext) {
        throw new AuthenticationError('requireOrganization must be used after requireAuth');
      }

      const organizationId = req.params[organizationIdParam];
      if (!organizationId) {
        throw new AuthenticationError(
          `Route parameter '${organizationIdParam}' is missing from the request`,
        );
      }

      requireOrganization(authContext, organizationId);
      next();
    } catch (err) {
      next(err);
    }
  };
}
