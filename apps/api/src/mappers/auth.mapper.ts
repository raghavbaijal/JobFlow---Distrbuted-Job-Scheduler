import { AuthResult, AuthResultUser } from '../types/auth.types.js';
import { CurrentUser } from '../usecases/auth/get-current-user.usecase.js';
import { AuthResponseDTO, CurrentUserDTO } from 'contracts';

// ─── Auth Mapper ───────────────────────────────────────────────────────────

/**
 * AuthMapper converts domain objects into HTTP-safe response DTOs.
 *
 * Core contract: the refresh token is NEVER included in any response body.
 * It is always set via an HTTPOnly cookie by the controller.
 */
export class AuthMapper {
  /**
   * Maps an AuthResult to an HTTP-safe AuthResponseDTO.
   *
   * The refreshToken field is intentionally dropped here — it flows
   * only through the HTTPOnly cookie path in the controller.
   */
  public static toAuthResponse(result: AuthResult): AuthResponseDTO {
    return {
      user: {
        id: result.user.id,
        email: result.user.email,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        createdAt: result.user.createdAt,
      },
      accessToken: result.accessToken,
      expiresAt: result.expiresAt,
    };
  }

  /**
   * Maps an AuthResultUser to a safe UserDTO for embed use cases.
   */
  public static toUserDTO(user: AuthResultUser): AuthResponseDTO['user'] {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      createdAt: user.createdAt,
    };
  }

  /**
   * Maps a CurrentUser use-case output to an HTTP-safe CurrentUserDTO.
   * The CurrentUser DTO is already sanitised — this method provides
   * an explicit translation boundary between domain and HTTP layers.
   */
  public static toCurrentUserDTO(currentUser: CurrentUser): CurrentUserDTO {
    return {
      id: currentUser.id,
      email: currentUser.email,
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
      createdAt: currentUser.createdAt,
      memberships: currentUser.memberships.map((m) => ({
        organizationId: m.organizationId,
        organizationName: m.organizationName,
        organizationSlug: m.organizationSlug,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
    };
  }
}
