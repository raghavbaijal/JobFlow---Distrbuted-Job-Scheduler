import pino from 'pino';
import { AsyncLocalStorage } from 'async_hooks';

export interface LogContext {
  requestId?: string;
  correlationId?: string;
  userId?: string;
  orgId?: string;
  ipAddress?: string;
  userAgent?: string;
}

// Thread-safe request logging context
export const loggerContext = new AsyncLocalStorage<LogContext>();

export const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  // Inject context fields automatically to all logs run in context scope
  mixin() {
    const context = loggerContext.getStore();
    return context
      ? {
          requestId: context.requestId,
          correlationId: context.correlationId,
          userId: context.userId,
          orgId: context.orgId,
          ip: context.ipAddress,
          userAgent: context.userAgent,
        }
      : {};
  },
  transport:
    process.env.NODE_ENV !== 'production'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            ignore: 'pid,hostname',
            translateTime: 'SYS:standard',
          },
        }
      : undefined,
});

export type Logger = typeof logger;
