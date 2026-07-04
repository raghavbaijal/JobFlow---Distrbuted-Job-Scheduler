import { Request, Response, NextFunction } from 'express';
import { loggerContext, LogContext } from 'logger';
import crypto from 'crypto';

import { AuthorizationContext } from '../auth/authorization.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      context?: LogContext;
      authContext?: AuthorizationContext;
    }
  }
}

/**
 * Express middleware that initializes structured Request Context
 * and binds it to AsyncLocalStorage for trace context flow.
 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  const correlationId = (req.headers['x-correlation-id'] as string) || requestId;

  res.setHeader('x-request-id', requestId);
  res.setHeader('x-correlation-id', correlationId);

  const context: LogContext = {
    requestId,
    correlationId,
    ipAddress: req.ip || req.socket.remoteAddress || undefined,
    userAgent: req.headers['user-agent'] || undefined,
  };

  req.context = context;

  loggerContext.run(context, () => {
    next();
  });
}
export type RequestContextMiddleware = typeof requestContextMiddleware;
