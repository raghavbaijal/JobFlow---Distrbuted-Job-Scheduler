import { Request, Response, NextFunction } from 'express';
import { requireRole, AppRole } from '../auth/authorization.js';
import { AuthenticationError } from '../utils/errors.js';

// ─── Factory ───────────────────────────────────────────────────────────────

/**
 * Factory that creates an Express RBAC role-guard middleware.
 *
 * Must be placed AFTER requireAuth in the middleware chain.
 *
 * @param organizationIdSource
 *   How to resolve the organisation ID to check against.
 *   - 'param:<name>'  — read from req.params.<name>
 *   - 'body:<name>'   — read from req.body.<name>
 *   - 'context'       — use the first organisation from the auth context
 *     (suitable for single-org endpoints)
 *
 * @param minimumRole  The lowest role that satisfies this guard.
 *
 * Role hierarchy (highest to lowest):
 *   OWNER > ADMIN > MEMBER
 *
 * Example:
 *   router.delete('/orgs/:orgId/members/:memberId',
 *     requireAuth,
 *     createRequireRole('param:orgId', 'ADMIN'),
 *     memberController.removeMember,
 *   );
 */
export function createRequireRole(
  organizationIdSource: `param:${string}` | `body:${string}` | 'context',
  minimumRole: AppRole,
) {
  return function requireRoleMiddleware(req: Request, _res: Response, next: NextFunction): void {
    try {
      const authContext = req.authContext;
      if (!authContext) {
        throw new AuthenticationError('requireRole must be used after requireAuth');
      }

      const organizationId = resolveOrgId(req, organizationIdSource);

      requireRole(authContext, organizationId, minimumRole);
      next();
    } catch (err) {
      next(err);
    }
  };
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function resolveOrgId(
  req: Request,
  source: `param:${string}` | `body:${string}` | 'context',
): string {
  if (source === 'context') {
    const orgId = req.authContext?.organizationIds[0];
    if (!orgId) {
      throw new AuthenticationError('No organisation found in authentication context');
    }
    return orgId;
  }

  const [kind, key] = source.split(':') as ['param' | 'body', string];

  const value =
    kind === 'param'
      ? (req.params[key] as string | undefined)
      : (req.body as Record<string, unknown>)[key];

  if (!value || typeof value !== 'string') {
    throw new AuthenticationError(`Organisation ID not found at ${source}`);
  }

  return value;
}
