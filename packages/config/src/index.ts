import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';

// Load environment variables from process root
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid PostgreSQL connection URL'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be a secure string of at least 16 characters'),
  REFRESH_SECRET: z.string().min(16, 'REFRESH_SECRET must be a secure string of at least 16 characters'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment configuration variables:');
    console.error(JSON.stringify(result.error.format(), null, 2));
    throw new Error('Environment validation failed. Fix configurations before booting server.');
  }

  return result.data;
};

const env = parseEnv();

export const config = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  databaseUrl: env.DATABASE_URL,
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: '15m',
    refreshSecret: env.REFRESH_SECRET,
    refreshExpiresIn: '7d',
  },
  cors: {
    origin: env.CORS_ORIGIN,
  },
  rateLimit: {
    max: env.API_RATE_LIMIT_MAX,
    windowMs: env.API_RATE_LIMIT_WINDOW_MS,
  },
};

export type Config = typeof config;
