import { Session } from '@prisma/client';
import { ISessionRepository } from '../repositories/session.repository.js';
import { Clock } from '../utils/clock.js';
import { AuthenticationError } from '../utils/errors.js';

// ─── Service ───────────────────────────────────────────────────────────────

export class SessionService {
  private readonly sessionRepo: ISessionRepository;
  private readonly clock: Clock;

  constructor(sessionRepo: ISessionRepository, clock: Clock) {
    this.sessionRepo = sessionRepo;
    this.clock = clock;
  }

  /**
   * Persists a new session record in the database.
   *
   * The caller is responsible for generating and signing the refresh
   * token before passing it here — this method only stores it.
   */
  public async createSession(data: {
    userId: string;
    token: string;
    expiresAt: Date;
    userAgent?: string | null;
    ipAddress?: string | null;
  }): Promise<Session> {
    return this.sessionRepo.create(data);
  }

  /**
   * Rotates a session by invalidating the current refresh token and
   * persisting the new one atomically.
   *
   * Implementation note: the old token is validated *before* writing
   * the new one so that a revoked or expired session never gets rotated.
   */
  public async rotateSession(oldToken: string, newToken: string, newExpiresAt: Date): Promise<Session> {
    const session = await this.validateSession(oldToken);

    return this.sessionRepo.update(session.id, {
      token: newToken,
      expiresAt: newExpiresAt,
    });
  }

  /**
   * Revokes a single session identified by its refresh token.
   * Used for single-device logout.
   */
  public async revokeSession(token: string): Promise<void> {
    await this.sessionRepo.revokeByToken(token);
  }

  /**
   * Revokes every active session belonging to a user.
   * Used for "logout all devices" flows.
   */
  public async revokeAllSessions(userId: string): Promise<void> {
    await this.sessionRepo.revokeAllByUserId(userId);
  }

  /**
   * Validates a session is active, not revoked, and not expired.
   *
   * Uses the injected Clock instead of `new Date()` so that test suites
   * can control time deterministically.
   */
  public async validateSession(token: string): Promise<Session> {
    const session = await this.sessionRepo.findByToken(token);

    if (!session) {
      throw new AuthenticationError('Session not found');
    }

    if (session.isRevoked) {
      throw new AuthenticationError('Session has been revoked');
    }

    if (session.expiresAt.getTime() < this.clock.now().getTime()) {
      throw new AuthenticationError('Session has expired');
    }

    return session;
  }
}
