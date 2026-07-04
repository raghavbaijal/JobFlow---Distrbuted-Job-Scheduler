import { describe, it, expect } from 'vitest';
import { bootstrap } from '../bootstrap.js';
import { DatabaseHealthService } from '../services/db-health.js';
import { HealthController } from '../controllers/health.js';

describe('Bootstrap DI Container', () => {
  it('should successfully construct and wire all dependencies', () => {
    const container = bootstrap();

    expect(container).toBeDefined();
    expect(container.dbHealthService).toBeInstanceOf(DatabaseHealthService);
    expect(container.healthController).toBeInstanceOf(HealthController);
  });
});
