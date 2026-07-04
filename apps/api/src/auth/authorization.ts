import { AccessTokenPayload } from '../types/auth.types.js';
import { AuthenticationError, AuthorizationError } from '../utils/errors.js';

// ─── Authorization Context ─────────────────────────────────────────────────

/**
 * The authorization context is derived from a verified access token.
 *
 * It is constructed by the authentication middleware (not yet implemented)
 * and passed to use cases / controllers that need RBAC checks.
 *
 * This interface is intentionally framework-independent — it knows nothing
 * about Express Request objects.
 */
export interface AuthorizationContext {
  userId: string;
  sessionId: string;
  organizationIds: string[];
  roles: string[];
  tokenVersion: number;
}

// ─── Supported Roles ───────────────────────────────────────────────────────

export const ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

/** Role hierarchy: higher index = more permissions. */
const ROLE_HIERARCHY: AppRole[] = [ROLES.MEMBER, ROLES.ADMIN, ROLES.OWNER];

// ─── Helpers ───────────────────────────────────────────────────────────────

/**
 * Builds an AuthorizationContext from a verified access token payload.
 */
export function buildAuthContext(payload: AccessTokenPayload): AuthorizationContext {
  return {
    userId: payload.userId,
    sessionId: payload.sessionId,
    organizationIds: payload.organizationIds,
    roles: payload.roles,
    tokenVersion: payload.tokenVersion,
  };
}

// ─── Guards ────────────────────────────────────────────────────────────────

/**
 * Asserts that a valid authentication context is present.
 *
 * Throws AuthenticationError if the context is absent (unauthenticated).
 */
export function requireAuth(context: AuthorizationContext | null | undefined): asserts context is AuthorizationContext {
  if (!context) {
    throw new AuthenticationError('Authentication required');
  }
}

/**
 * Asserts that the authenticated user holds the specified role within a
 * given organisation.
 *
 * Roles are evaluated hierarchically: OWNER satisfies ADMIN, ADMIN
 * satisfies MEMBER.
 *
 * Throws AuthorizationError if the user does not meet the requirement.
 */
export function requireRole(
  context: AuthorizationContext,
  organizationId: string,
  minimumRole: AppRole,
): void {
  requireOrganization(context, organizationId);

  const userRoles = context.roles as AppRole[];
  const minimumIndex = ROLE_HIERARCHY.indexOf(minimumRole);

  const satisfies = userRoles.some((r) => {
    const idx = ROLE_HIERARCHY.indexOf(r);
    return idx >= minimumIndex;
  });

  if (!satisfies) {
    throw new AuthorizationError(
      `This action requires at least the '${minimumRole}' role in the requested organisation`,
    );
  }
}

/**
 * Asserts that the authenticated user is a member of the given organisation.
 *
 * Throws AuthorizationError if the user does not belong to the organisation.
 */
export function requireOrganization(context: AuthorizationContext, organizationId: string): void {
  if (!context.organizationIds.includes(organizationId)) {
    throw new AuthorizationError('You do not have access to this organisation');
  }
}

/**
 * Extension point: future requireProject() guard.
 *
 * Once the Project domain is implemented, this guard can verify that
 * the authenticated user has access to a specific project within their
 * organisation.
 *
 * Signature reserved:
 *   requireProject(context, organizationId, projectId, minimumRole?)
 */
// export function requireProject(...) { ... }
