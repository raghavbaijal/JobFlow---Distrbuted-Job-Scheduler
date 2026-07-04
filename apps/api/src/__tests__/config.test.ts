import { describe, it, expect } from 'vitest';
import { env } from '../config/env.js';

describe('Configuration Loader', () => {
  it('should resolve validated environment variables successfully', () => {
    expect(env).toBeDefined();
    expect(env.port).toBeTypeOf('number');
    expect(env.nodeEnv).toMatch(/development|production|test/);
    expect(env.jwt.secret).toBeTypeOf('string');
    expect(env.jwt.refreshSecret).toBeTypeOf('string');
  });
});
