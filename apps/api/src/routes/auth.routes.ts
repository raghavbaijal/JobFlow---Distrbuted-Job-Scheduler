import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/auth/auth.controller.js';
import { CurrentUserController } from '../controllers/auth/current-user.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { RegisterRequestSchema, LoginRequestSchema } from 'contracts';

// ─── Route-specific rate limiters ──────────────────────────────────────────

/**
 * Strict limiter for credential submission endpoints.
 * 10 attempts per 15-minute window per IP.
 */
const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please wait before trying again.',
      details: null,
    },
  },
});

/**
 * Moderate limiter for token refresh.
 * 30 refreshes per 15-minute window per IP.
 */
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many refresh requests. Please slow down.',
      details: null,
    },
  },
});

// ─── Router factory ────────────────────────────────────────────────────────

/**
 * Assembles the /auth route group.
 *
 * Middleware chain for each endpoint:
 *
 *   credentialLimiter → validateBody → controller.method
 *   [requireAuth]     → controller.method    (protected endpoints)
 *
 * The Router itself is stateless — all state lives in the injected services.
 */
export function createAuthRouter(
  authController: AuthController,
  currentUserController: CurrentUserController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // ── Public endpoints ─────────────────────────────────────────────────────

  /**
   * POST /auth/register
   * Creates a new user account, personal organisation, and session.
   * Returns access token in body; refresh token in HTTPOnly cookie.
   */
  router.post(
    '/register',
    credentialLimiter,
    validateBody(RegisterRequestSchema),
    authController.register,
  );

  /**
   * POST /auth/login
   * Authenticates credentials, creates a new session.
   * Returns access token in body; refresh token in HTTPOnly cookie.
   */
  router.post(
    '/login',
    credentialLimiter,
    validateBody(LoginRequestSchema),
    authController.login,
  );

  /**
   * POST /auth/refresh
   * Rotates the refresh token cookie and issues a new access token.
   * Requires a valid refresh_token HTTPOnly cookie.
   */
  router.post('/refresh', refreshLimiter, authController.refresh);

  // ── Protected endpoints ──────────────────────────────────────────────────

  /**
   * POST /auth/logout
   * Revokes the current session.  Clears the refresh token cookie.
   */
  router.post('/logout', requireAuth, authController.logout);

  /**
   * DELETE /auth/sessions
   * Revokes ALL sessions for the authenticated user (logout everywhere).
   */
  router.delete('/sessions', requireAuth, authController.logoutAll);

  /**
   * GET /auth/me
   * Returns the authenticated user profile and organisation memberships.
   */
  router.get('/me', requireAuth, currentUserController.getMe);

  /**
   * GET /auth/sessions
   * Returns active session context derived from the access token.
   * Full session listing is reserved for a future implementation.
   */
  router.get('/sessions', requireAuth, currentUserController.getSessions);

  return router;
}
