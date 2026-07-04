import { Request, Response, NextFunction } from 'express';
import { RegisterUserUseCase } from '../../usecases/auth/register-user.usecase.js';
import { LoginUserUseCase } from '../../usecases/auth/login-user.usecase.js';
import { RefreshSessionUseCase } from '../../usecases/auth/refresh-session.usecase.js';
import { LogoutUserUseCase } from '../../usecases/auth/logout-user.usecase.js';
import { AuthMapper } from '../../mappers/auth.mapper.js';

// ─── Constants ─────────────────────────────────────────────────────────────

/** HTTPOnly cookie name that carries the refresh token. */
const REFRESH_COOKIE = 'refresh_token';

/** Refresh token cookie TTL — must match JWT refreshExpiresIn. */
const REFRESH_COOKIE_TTL_MS = 7 * 24 * 60 * 60 * 1_000;

// ─── Controller ────────────────────────────────────────────────────────────

/**
 * AuthController orchestrates authentication flows.
 *
 * Responsibilities (ONLY):
 *   - Extract validated body from req.body (validated upstream by middleware)
 *   - Call the appropriate use case
 *   - Set the refresh token HTTPOnly cookie
 *   - Return standardised JSON responses
 *
 * Never: accesses Prisma, hashes passwords, signs JWTs, or runs business logic.
 */
export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUserUseCase,
    private readonly loginUseCase: LoginUserUseCase,
    private readonly refreshUseCase: RefreshSessionUseCase,
    private readonly logoutUseCase: LogoutUserUseCase,
    private readonly isProduction: boolean,
  ) {}

  // ─── POST /auth/register ─────────────────────────────────────────────────

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.registerUseCase.execute({
        email: req.body.email as string,
        password: req.body.password as string,
        firstName: (req.body.firstName as string | undefined) ?? null,
        lastName: (req.body.lastName as string | undefined) ?? null,
        organizationName: req.body.organizationName as string | undefined,
        userAgent: req.headers['user-agent'] ?? null,
        ipAddress: req.ip ?? null,
      });

      this.setRefreshCookie(res, result.refreshToken, result.expiresAt);

      res.status(201).json({
        success: true,
        data: AuthMapper.toAuthResponse(result),
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── POST /auth/login ────────────────────────────────────────────────────

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.loginUseCase.execute({
        email: req.body.email as string,
        password: req.body.password as string,
        userAgent: req.headers['user-agent'] ?? null,
        ipAddress: req.ip ?? null,
      });

      this.setRefreshCookie(res, result.refreshToken, result.expiresAt);

      res.status(200).json({
        success: true,
        data: AuthMapper.toAuthResponse(result),
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── POST /auth/refresh ──────────────────────────────────────────────────

  public refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

      if (!refreshToken) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Refresh token not provided',
            details: null,
            requestId: req.context?.requestId ?? 'unknown',
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      const result = await this.refreshUseCase.execute({
        refreshToken,
        userAgent: req.headers['user-agent'] ?? null,
        ipAddress: req.ip ?? null,
      });

      this.setRefreshCookie(res, result.refreshToken, result.expiresAt);

      res.status(200).json({
        success: true,
        data: AuthMapper.toAuthResponse(result),
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── POST /auth/logout ───────────────────────────────────────────────────

  public logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const refreshToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

      // Revoke session if a refresh token cookie is present.
      // Tolerate missing cookie gracefully — the client may have already cleared it.
      if (refreshToken) {
        await this.logoutUseCase.execute({ refreshToken });
      }

      this.clearRefreshCookie(res);

      res.status(200).json({
        success: true,
        data: { message: 'Logged out successfully' },
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── DELETE /auth/sessions (logout all devices) ──────────────────────────

  public logoutAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
            details: null,
            requestId: req.context?.requestId ?? 'unknown',
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      await this.logoutUseCase.logoutAll({ userId });
      this.clearRefreshCookie(res);

      res.status(200).json({
        success: true,
        data: { message: 'All sessions revoked successfully' },
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── Private: Cookie helpers ─────────────────────────────────────────────

  private setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
      expires: expiresAt,
      path: '/auth',
    });
  }

  private clearRefreshCookie(res: Response): void {
    // maxAge: 0 forces immediate expiry across all browsers
    res.cookie(REFRESH_COOKIE, '', {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
      maxAge: 0,
      path: '/auth',
    });
  }
}

// Prevent accidental unused assignment warning in TS
void REFRESH_COOKIE_TTL_MS;
