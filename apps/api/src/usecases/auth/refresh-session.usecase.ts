import { IUserRepository } from '../../repositories/user.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { JWTService } from '../../services/jwt.service.js';
import { SessionService } from '../../services/session.service.js';
import { AuthService } from '../../services/auth.service.js';
import { Clock } from '../../utils/clock.js';
import { AuthResult } from '../../types/auth.types.js';
import { AuthenticationError } from '../../utils/errors.js';

// ─── Refresh token TTL ─────────────────────────────────────────────────────
const REFRESH_TTL_DAYS = 7;

// ─── Input DTO ─────────────────────────────────────────────────────────────

export interface RefreshSessionInput {
  refreshToken: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}

// ─── Use Case ──────────────────────────────────────────────────────────────

/**
 * RefreshSessionUseCase implements refresh token rotation:
 *
 *   Verify JWT signature
 *      ↓
 *   Validate session (revocation + expiry check)
 *      ↓
 *   Load user
 *      ↓
 *   Load memberships  (for fresh RBAC payload)
 *      ↓
 *   Issue new access token
 *      ↓
 *   Issue new refresh token
 *      ↓
 *   Rotate session    (atomically invalidates old token)
 *      ↓
 *   Return AuthResult
 *
 * Security notes:
 *  - Every successful refresh produces a *new* refresh token.  The old
 *    token is stored in the session record before rotation; any attempt
 *    to replay it will fail at the session-lookup step because the stored
 *    token no longer matches.
 *  - The tokenVersion field in the JWT payload is preserved for future
 *    mass-invalidation support (increment user.tokenVersion in the DB
 *    and all pre-existing access tokens will be rejected at verification).
 */
export class RefreshSessionUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly jwtService: JWTService,
    private readonly sessionService: SessionService,
    private readonly authService: AuthService,
    private readonly clock: Clock,
  ) {}

  public async execute(input: RefreshSessionInput): Promise<AuthResult> {
    // ── 1. Verify JWT signature (throws AuthenticationError on failure) ────
    const payload = this.jwtService.verifyRefreshToken(input.refreshToken);

    // ── 2–6. Validate session: not revoked, not expired ───────────────────
    // validateSession throws AuthenticationError for any invalid state.
    // This also prevents refresh token replay: once rotated the old token
    // is no longer the active token on the session record.
    await this.sessionService.validateSession(input.refreshToken);

    // ── 3. Load user ───────────────────────────────────────────────────────
    const user = await this.userRepo.findById(payload.userId);
    if (!user) {
      throw new AuthenticationError('User account no longer exists');
    }

    // ── 4. Load fresh memberships for up-to-date RBAC payload ────────────
    const memberships = await this.membershipRepo.findAllByUserId(user.id);
    const organizationIds = memberships.map((m) => m.organizationId);
    const roles = [...new Set(memberships.map((m) => m.role as string))];

    // ── 5–6. Issue new tokens ──────────────────────────────────────────────
    const newRefreshToken = this.jwtService.generateRefreshToken({
      userId: user.id,
      sessionId: payload.sessionId,
    });

    const newAccessToken = this.jwtService.generateAccessToken({
      userId: user.id,
      sessionId: payload.sessionId,
      organizationIds,
      roles,
      // Future: replace 0 with user.tokenVersion read from the database
      tokenVersion: 0,
    });

    // ── 7. Rotate session (old token → new token) ──────────────────────────
    const newExpiresAt = this.clock.addDays(this.clock.now(), REFRESH_TTL_DAYS);
    const session = await this.sessionService.rotateSession(
      input.refreshToken,
      newRefreshToken,
      newExpiresAt,
    );

    // ── 8. Return full AuthResult ──────────────────────────────────────────
    return {
      user: this.authService.toAuthResultUser(user),
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      session,
      expiresAt: newExpiresAt,
    };
  }
}
