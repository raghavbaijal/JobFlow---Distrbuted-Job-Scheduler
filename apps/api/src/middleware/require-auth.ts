import { Request, Response, NextFunction } from 'express';
import { JWTService } from '../services/jwt.service.js';
import { buildAuthContext } from '../auth/authorization.js';
import { AuthenticationError } from '../utils/errors.js';
import { loggerContext } from 'logger';

// ─── Factory ───────────────────────────────────────────────────────────────

/**
 * Factory that creates an Express middleware verifying Bearer access tokens.
 *
 * On success:
 *   - Attaches the decoded AuthorizationContext to req.authContext
 *   - Enriches the AsyncLocalStorage log context with userId and orgId
 *   - Calls next()
 *
 * On failure:
 *   - Calls next(AuthenticationError) — handled by global error middleware
 *
 * Design notes:
 *   - Stateless: validates only the JWT signature and expiry, does NOT query
 *     the Session table.  This keeps protected route latency at ~0ms overhead.
 *   - The refresh endpoint uses its own cookie-based validation path and does
 *     NOT use this middleware.
 */
export function createRequireAuth(jwtService: JWTService) {
  return function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AuthenticationError('Authorization header missing or malformed');
      }

      const token = authHeader.slice(7).trim();
      const payload = jwtService.verifyAccessToken(token);
      const authContext = buildAuthContext(payload);

      req.authContext = authContext;

      // Enrich the AsyncLocalStorage log context so all downstream log calls
      // automatically carry userId and orgId without manual threading.
      const store = loggerContext.getStore();
      if (store) {
        store.userId = authContext.userId;
        store.orgId = authContext.organizationIds[0];
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
