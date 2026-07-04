import { SessionService } from '../../services/session.service.js';

// ─── Input DTOs ────────────────────────────────────────────────────────────

export interface LogoutUserInput {
  /** The refresh token identifying the session to revoke. */
  refreshToken: string;
}

export interface LogoutAllDevicesInput {
  /** The authenticated user's ID. */
  userId: string;
}

// ─── Audit event extension point ───────────────────────────────────────────

/**
 * Placeholder for future AuditLog / Domain Event integration.
 *
 * When the event bus is implemented, call:
 *   eventBus.publish(new UserLoggedOutEvent({ userId, sessionId }))
 *   eventBus.publish(new AllSessionsRevokedEvent({ userId }))
 */
// export interface UserLoggedOutEvent { ... }
// export interface AllSessionsRevokedEvent { ... }

// ─── Use Case ──────────────────────────────────────────────────────────────

/**
 * LogoutUserUseCase supports two logout scopes:
 *
 *  execute()    — single-device logout (revokes the presented refresh token)
 *  logoutAll()  — all-device logout   (revokes every session for the user)
 *
 * Both paths are side-effect only — they return void on success and throw
 * domain exceptions on failure, consistent with the Result pattern contract:
 * the caller wraps the call in a try/catch and maps to Result if needed.
 */
export class LogoutUserUseCase {
  constructor(private readonly sessionService: SessionService) {}

  /**
   * Revokes the session associated with the given refresh token.
   *
   * This is the standard single-device logout path.  The refresh token is
   * invalidated immediately; any subsequent attempt to use it will be
   * rejected at the session-lookup step.
   *
   * Note: we do NOT validate the session before revoking — attempting to
   * revoke an already-revoked session is idempotent and does not constitute
   * an error from the user's perspective.
   */
  public async execute(input: LogoutUserInput): Promise<void> {
    await this.sessionService.revokeSession(input.refreshToken);
  }

  /**
   * Revokes all active sessions for a user.
   *
   * Intended for "logout everywhere" flows (e.g. after password change,
   * account compromise detection, or explicit user request).
   *
   * Future: publish AllSessionsRevokedEvent for audit trail.
   */
  public async logoutAll(input: LogoutAllDevicesInput): Promise<void> {
    await this.sessionService.revokeAllSessions(input.userId);
  }
}
