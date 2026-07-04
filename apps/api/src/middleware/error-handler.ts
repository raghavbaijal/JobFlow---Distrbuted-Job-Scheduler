import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';
import { logger } from 'logger';

/**
 * Global Express Exception Handler.
 * Formats errors into a standardized response JSON contract.
 */
export function errorHandlerMiddleware(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) {
  const requestId = req.context?.requestId || 'unknown';
  const timestamp = new Date().toISOString();

  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let details: unknown = null;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err.name === 'ZodError' || err.constructor.name === 'ZodError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation Failed';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    details = (err as any).format ? (err as any).format() : (err as any).errors || null;
  }

  // Structured logger automatically inherits requestId & correlationId from AsyncLocalStorage context
  logger.error({
    msg: err.message,
    statusCode,
    code,
    details: details ? JSON.stringify(details) : undefined,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
      requestId,
      timestamp,
    },
  });
}
export type ErrorHandlerMiddleware = typeof errorHandlerMiddleware;
