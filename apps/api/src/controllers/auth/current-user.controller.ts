import { Request, Response, NextFunction } from 'express';
import { GetCurrentUserUseCase } from '../../usecases/auth/get-current-user.usecase.js';
import { AuthMapper } from '../../mappers/auth.mapper.js';
import { AuthenticationError } from '../../utils/errors.js';

// ─── Controller ────────────────────────────────────────────────────────────

/**
 * CurrentUserController handles the authenticated user profile endpoints.
 *
 * Relies on requireAuth middleware to have already populated req.authContext
 * before any handler is called.
 */
export class CurrentUserController {
  constructor(private readonly getCurrentUserUseCase: GetCurrentUserUseCase) {}

  // ─── GET /auth/me ─────────────────────────────────────────────────────────

  public getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication context missing');
      }

      const currentUser = await this.getCurrentUserUseCase.execute({ userId });

      res.status(200).json({
        success: true,
        data: AuthMapper.toCurrentUserDTO(currentUser),
      });
    } catch (err) {
      next(err);
    }
  };

  // ─── GET /auth/sessions ───────────────────────────────────────────────────

  /**
   * Returns the active session context from the access token.
   *
   * Future: query SessionRepository for all sessions belonging to the user,
   * including device info, last active timestamps, and revocation status.
   */
  public getSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authContext = req.authContext;
      if (!authContext) {
        throw new AuthenticationError('Authentication context missing');
      }

      // Minimal implementation: surface current session identity from the token.
      // Full session listing belongs to a future GetActiveSessionsUseCase.
      res.status(200).json({
        success: true,
        data: {
          currentSessionId: authContext.sessionId,
          userId: authContext.userId,
          organizationIds: authContext.organizationIds,
        },
      });
    } catch (err) {
      next(err);
    }
  };
}
