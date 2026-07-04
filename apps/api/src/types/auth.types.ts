import { Session } from '@prisma/client';

// ─── JWT Payload Interfaces ────────────────────────────────────────────────

/**
 * Payload embedded inside every Access Token.
 *
 * tokenVersion allows mass-invalidation of all tokens for a user by
 * incrementing the stored version in the database and rejecting tokens
 * whose version is lower.
 */
export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
  organizationIds: string[];
  roles: string[];
  tokenVersion: number;
}

/**
 * Payload embedded inside every Refresh Token.
 *
 * Intentionally minimal — only the data required to look up and rotate
 * the session is included.  No RBAC data, to limit exposure if the
 * refresh token is ever intercepted.
 */
export interface RefreshTokenPayload {
  userId: string;
  sessionId: string;
}

// ─── Auth Result DTOs ──────────────────────────────────────────────────────

/**
 * Sanitised user data safe to return to callers.
 *
 * Deliberately excludes: passwordHash, deletedAt, tokenVersion and any
 * other internal database fields.
 */
export interface AuthResultUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
}

/**
 * Complete result returned by any authentication use case.
 *
 * Assembling this DTO is the responsibility of Use Cases, not the
 * AuthService itself — the service only validates credentials and
 * maps the user entity.
 */
export interface AuthResult {
  user: AuthResultUser;
  accessToken: string;
  refreshToken: string;
  session: Session;
  expiresAt: Date;
}
