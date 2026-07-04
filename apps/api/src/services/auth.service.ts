import { User } from '@prisma/client';
import { IUserRepository } from '../repositories/user.repository.js';
import { IMembershipRepository } from '../repositories/membership.repository.js';
import { IOrganizationRepository } from '../repositories/organization.repository.js';
import { PasswordService } from './password.service.js';
import { AuthResultUser } from '../types/auth.types.js';
import { AuthenticationError } from '../utils/errors.js';

// ─── Service ───────────────────────────────────────────────────────────────

/**
 * AuthService coordinates credential-level authentication.
 *
 * Responsibilities:
 *  - Validate user credentials (timing-safe)
 *  - Map User entities to sanitised AuthResultUser DTOs
 *
 * Explicitly NOT responsible for:
 *  - HTTP request/response handling
 *  - Token generation (delegated to JWTService)
 *  - Session persistence (delegated to SessionService)
 *  - Full registration orchestration (delegated to RegisterUser use case)
 *
 * All four repositories are injected at construction to make the service
 * future-ready for the complete registration workflow:
 *
 *   CreateUser → CreateOrganization → CreateMembership → CreateSession → GenerateTokens
 *
 * The membershipRepo and organizationRepo are injected now so that the
 * RegisterUser use case can delegate full orchestration here without
 * changing the constructor signature later.
 */
export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordService: PasswordService,
    // Reserved for RegisterUser orchestration — unused until use cases are implemented
    protected readonly membershipRepo: IMembershipRepository,
    protected readonly organizationRepo: IOrganizationRepository,
  ) {}

  // ─── Public API ───────────────────────────────────────────────────────────

  /**
   * Validates email + password credentials and returns a sanitised user DTO.
   *
   * Security properties:
   *  1. Timing-safe: a dummy BCrypt compare runs even when the user does
   *     not exist, preventing user-enumeration via response-time analysis.
   *  2. Generic error message: the caller never learns *why* authentication
   *     failed — only that it did.
   *  3. The returned AuthResultUser never includes the password hash.
   */
  public async authenticate(email: string, plainText: string): Promise<AuthResultUser> {
    const user = await this.userRepo.findByEmail(email);

    if (!user) {
      // Run a dummy compare so the response time is indistinguishable from
      // the case where the user *does* exist but the password is wrong.
      await this.passwordService.compare(
        plainText,
        '$2b$12$DummyHashDummyHashDummyHashDummyHashDummyHashDumm',
      );
      throw new AuthenticationError('Invalid email or password');
    }

    const matches = await this.passwordService.compare(plainText, user.passwordHash);
    if (!matches) {
      throw new AuthenticationError('Invalid email or password');
    }

    return this.toAuthResultUser(user);
  }

  // ─── Mappers ─────────────────────────────────────────────────────────────

  /**
   * Maps a raw Prisma User entity to a safe AuthResultUser DTO.
   *
   * Explicitly excluded fields: passwordHash, deletedAt, updatedAt.
   * This method is public so Use Cases can reuse it when assembling a
   * full AuthResult without needing to replicate the exclusion logic.
   */
  public toAuthResultUser(user: User): AuthResultUser {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: user.createdAt,
    };
  }
}
