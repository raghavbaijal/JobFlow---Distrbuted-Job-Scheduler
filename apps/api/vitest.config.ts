import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    env: {
      // Mock environment variables for unit/integration testing
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/scheduler_test?schema=public',
      JWT_SECRET: 'test-jwt-secret-string-of-32-chars-long',
      REFRESH_SECRET: 'test-refresh-secret-string-of-32-chars-long',
      NODE_ENV: 'test',
    },
  },
  resolve: {
    alias: [
      // Only maps relative .js imports starting with . or .. back to .ts source files
      { find: /^(\.\.?\/.*)\.js$/, replacement: '$1.ts' },
    ],
  },
  ssr: {
    // Explicitly treats workspace packages as external, preventing Vitest from compiling their internals
    external: ['config', 'logger', 'shared', 'contracts', 'events', 'database', '@prisma/client'],
  },
});
