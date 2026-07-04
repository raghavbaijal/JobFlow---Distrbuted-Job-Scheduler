import { Role } from '@prisma/client';
import { IUserRepository } from '../../repositories/user.repository.js';
import { IMembershipRepository } from '../../repositories/membership.repository.js';
import { IOrganizationRepository } from '../../repositories/organization.repository.js';
import { PasswordService } from '../../services/password.service.js';
import { JWTService } from '../../services/jwt.service.js';
import { SessionService } from '../../services/session.service.js';
import { AuthService } from '../../services/auth.service.js';
import { Clock } from '../../utils/clock.js';
import { UUID } from '../../utils/uuid.js';
import { AuthResult } from '../../types/auth.types.js';
import { ConflictError } from '../../utils/errors.js';

// ─── Refresh token TTL ─────────────────────────────────────────────────────
const REFRESH_TTL_DAYS = 7;

// ─── Input DTO ─────────────────────────────────────────────────────────────

export interface RegisterUserInput {
  email: string;
  password: string;
  firstName?: string | null;
  lastName?: string | null;
  /** If omitted, a personal organisation is auto-created. */
  organizationName?: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}

// ─── Use Case ──────────────────────────────────────────────────────────────

/**
 * RegisterUserUseCase orchestrates the full user onboarding workflow:
 *
 *   CreateUser
 *      ↓
 *   CreateOrganization  (personal workspace)
 *      ↓
 *   CreateMembership    (OWNER role)
 *      ↓
 *   CreateSession
 *      ↓
 *   GenerateTokens
 *      ↓
 *   Return AuthResult
 */
export class RegisterUserUseCase {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly membershipRepo: IMembershipRepository,
    private readonly organizationRepo: IOrganizationRepository,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JWTService,
    private readonly sessionService: SessionService,
    private readonly authService: AuthService,
    private readonly clock: Clock,
  ) {}

  public async execute(input: RegisterUserInput): Promise<AuthResult> {
    // ── Guard: duplicate email ──────────────────────────────────────────────
    const existing = await this.userRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email address already exists');
    }

    // ── 1. Hash password (strength validated inside hash()) ────────────────
    const passwordHash = await this.passwordService.hash(input.password);

    // ── 2. Persist user ────────────────────────────────────────────────────
    const user = await this.userRepo.create({
      email: input.email,
      passwordHash,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
    });

    // ── 3. Create personal organisation ────────────────────────────────────
    const orgName = input.organizationName ?? `${user.email}'s workspace`;
    const slug = orgName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60)
      .concat('-', UUID.generate().slice(0, 8));

    const organization = await this.organizationRepo.create({ name: orgName, slug });

    // ── 4. Create OWNER membership ─────────────────────────────────────────
    await this.membershipRepo.create({
      organizationId: organization.id,
      userId: user.id,
      role: Role.OWNER,
    });

    // ── 5. Generate tokens ─────────────────────────────────────────────────
    const sessionId = UUID.generate();

    const accessToken = this.jwtService.generateAccessToken({
      userId: user.id,
      sessionId,
      organizationIds: [organization.id],
      roles: [Role.OWNER],
      tokenVersion: 0,
    });

    const expiresAt = this.clock.addDays(this.clock.now(), REFRESH_TTL_DAYS);
    const refreshToken = this.jwtService.generateRefreshToken({
      userId: user.id,
      sessionId,
    });

    // ── 6. Persist session ─────────────────────────────────────────────────
    const session = await this.sessionService.createSession({
      userId: user.id,
      token: refreshToken,
      expiresAt,
      userAgent: input.userAgent ?? null,
      ipAddress: input.ipAddress ?? null,
    });

    // ── 7. Return AuthResult ───────────────────────────────────────────────
    return {
      user: this.authService.toAuthResultUser(user),
      accessToken,
      refreshToken,
      session,
      expiresAt,
    };
  }
}
