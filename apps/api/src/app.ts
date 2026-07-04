import express, { Express, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { requestContextMiddleware } from './middleware/request-context.js';
import { errorHandlerMiddleware } from './middleware/error-handler.js';
import { createApiRouter, RouterContainer } from './routes/index.js';
import { NotFoundError } from './utils/errors.js';
import { logger } from 'logger';

/**
 * Creates and configures the Express application container,
 * incorporating basic middleware pipelines and routers.
 */
export function createApp(container: RouterContainer): Express {
  const app = express();

  // Basic security, proxy settings, and header parsing
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(compression());
  app.use(
    cors({
      origin: env.cors.origin,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Track Request Context through AsyncLocalStorage boundary
  app.use(requestContextMiddleware);

  // Structured HTTP request logger middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const startTime = performance.now();

    res.on('finish', () => {
      const durationMs = performance.now() - startTime;
      logger.info({
        method: req.method,
        url: req.originalUrl || req.url,
        status: res.statusCode,
        duration: parseFloat(durationMs.toFixed(2)),
      });
    });

    next();
  });

  // Rate limiter configuration
  const limiter = rateLimit({
    windowMs: env.rateLimit.windowMs,
    max: env.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      const requestId = req.context?.requestId || 'unknown';
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please slow down.',
          details: null,
          requestId,
          timestamp: new Date().toISOString(),
        },
      });
    },
  });
  app.use(limiter);

  // Mount API modules
  app.use('/', createApiRouter(container));

  // Fallthrough 404 Not Found Handler
  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new NotFoundError('The requested resource does not exist'));
  });

  // Global HTTP error response mapping
  app.use(errorHandlerMiddleware);

  return app;
}
