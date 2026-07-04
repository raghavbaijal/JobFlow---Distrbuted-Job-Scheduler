import { IUserRepository } from '../../repositories/user.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { JWTService } from '../../services/jwt.service.js';
import { SessionService } from '../../services/session.service.js';
import { AuthService } from '../../services/auth.service.js';
import { Clock } from '../../utils/clock.js';
import { UUID } from '../../utils/uuid.js';
import { AuthResult } from '../../types/auth.types.js';

// ─── Refresh token TTL ─────────────────────────────────────────────────────
const REFRESH_TTL_DAYS = 7;

// ─── Input DTO ─────────────────────────────────────────────────────────────

export interface LoginUserInput {
  email: string;
  password: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}

// ─── Use Case ──────────────────────────────────────────────────────────────

/**
 * LoginUserUseCase orchestrates credential validation and session creation:
 *
 *   AuthService.authenticate()    (timing-safe credential check)
 *      ↓
 *   Load memberships              (for RBAC payload)
 *      ↓
 *   GenerateAccessToken
 *      ↓
 *   GenerateRefreshToken
 *      ↓
 *   CreateSession
 *      ↓
 *   Return AuthResult
 */
export class LoginUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly jwtService: JWTService,
    private readonly sessionService: SessionService,
    private readonly authService: AuthService,
    private readonly clock: Clock,
  ) {}

  public async execute(input: LoginUserInput): Promise<AuthResult> {
    // ── 1. Validate credentials (timing-safe, throws on failure) ───────────
    const authUser = await this.authService.authenticate(input.email, input.password);

    // Load the raw user entity for the session; authUser is a safe DTO.
    // We need the raw user here only to pass to the session creation.
    const user = await this.userRepo.findByEmail(input.email);
    // user cannot be null here — authService.authenticate() already succeeded
    // but TypeScript requires the null guard.
    if (!user) {
      throw new Error('Unexpected state: authenticated user not found');
    }

    // ── 2. Load memberships for RBAC ───────────────────────────────────────
    const memberships = await this.membershipRepo.findAllByUserId(user.id);
    const organizationIds = memberships.map((m) => m.organizationId);
    const roles = [...new Set(memberships.map((m) => m.role as string))];

    // ── 3. Generate tokens ─────────────────────────────────────────────────
    const sessionId = UUID.generate();

    const accessToken = this.jwtService.generateAccessToken({
      userId: user.id,
      sessionId,
      organizationIds,
      roles,
      tokenVersion: 0,
    });

    const expiresAt = this.clock.addDays(this.clock.now(), REFRESH_TTL_DAYS);
    const refreshToken = this.jwtService.generateRefreshToken({
      userId: user.id,
      sessionId,
    });

    // ── 4. Persist session ─────────────────────────────────────────────────
    const session = await this.sessionService.createSession({
      userId: user.id,
      token: refreshToken,
      expiresAt,
      userAgent: input.userAgent ?? null,
      ipAddress: input.ipAddress ?? null,
    });

    // ── 5. Return AuthResult ───────────────────────────────────────────────
    return {
      user: authUser,
      accessToken,
      refreshToken,
      session,
      expiresAt,
    };
  }
}
