import jwt, { SignOptions } from 'jsonwebtoken';
import { AccessTokenPayload, RefreshTokenPayload } from '../types/auth.types.js';
import { AuthenticationError } from '../utils/errors.js';

// ─── Configuration ─────────────────────────────────────────────────────────

export interface JWTServiceOptions {
  jwtSecret: string;
  /** ms-compatible duration string, e.g. "15m", "1h" */
  jwtExpiresIn: string;
  refreshSecret: string;
  /** ms-compatible duration string, e.g. "7d", "30d" */
  refreshExpiresIn: string;
}

// ─── Service ───────────────────────────────────────────────────────────────

export class JWTService {
  private readonly options: JWTServiceOptions;

  constructor(options: JWTServiceOptions) {
    this.options = options;
  }

  /**
   * Generates a signed Access Token carrying full RBAC context.
   *
   * The tokenVersion field enables mass-invalidation: once the stored
   * version for a user is incremented, all previously issued tokens will
   * be rejected at the verification step.
   */
  public generateAccessToken(payload: AccessTokenPayload): string {
    const opts: SignOptions = {
      expiresIn: this.options.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload as object, this.options.jwtSecret, opts);
  }

  /**
   * Generates a signed Refresh Token carrying minimal identity payload.
   *
   * Intentionally omits organizationIds, roles and tokenVersion to limit
   * exposure if the token is ever intercepted.
   */
  public generateRefreshToken(payload: RefreshTokenPayload): string {
    const opts: SignOptions = {
      expiresIn: this.options.refreshExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload as object, this.options.refreshSecret, opts);
  }

  /**
   * Verifies and decodes an Access Token.
   * Throws AuthenticationError if the token is invalid, expired or
   * signed with a different secret.
   */
  public verifyAccessToken(token: string): AccessTokenPayload {
    try {
      return jwt.verify(token, this.options.jwtSecret) as AccessTokenPayload;
    } catch {
      throw new AuthenticationError('Invalid or expired access token');
    }
  }

  /**
   * Verifies and decodes a Refresh Token.
   * Throws AuthenticationError if the token is invalid, expired or
   * signed with a different secret.
   */
  public verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      return jwt.verify(token, this.options.refreshSecret) as RefreshTokenPayload;
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }
}
