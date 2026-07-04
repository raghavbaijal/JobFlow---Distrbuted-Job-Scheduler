import { Request, Response, NextFunction } from 'express';
import { Schema } from 'zod';
import { ValidationError } from '../utils/errors.js';

/**
 * Validates request body properties against a Zod schema.
 */
export function validateBody(schema: Schema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new ValidationError('Invalid request body payload', result.error.format()));
    }
    req.body = result.data;
    next();
  };
}

/**
 * Validates request query properties against a Zod schema.
 */
export function validateQuery(schema: Schema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new ValidationError('Invalid request query parameters', result.error.format()));
    }
    req.query = result.data;
    next();
  };
}

/**
 * Validates request URL parameters against a Zod schema.
 */
export function validateParams(schema: Schema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      return next(new ValidationError('Invalid request URL parameters', result.error.format()));
    }
    req.params = result.data;
    next();
  };
}
