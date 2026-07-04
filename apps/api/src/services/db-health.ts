import { checkDatabaseConnection } from 'database';

export class DatabaseHealthService {
  /**
   * Evaluates the health, availability, and latency of the database.
   */
  public async getHealthMetrics() {
    const start = performance.now();
    const isConnected = await checkDatabaseConnection();
    const latencyMs = performance.now() - start;

    return {
      connected: isConnected,
      latencyMs: isConnected ? parseFloat(latencyMs.toFixed(2)) : -1,
      status: isConnected ? 'UP' : 'DOWN',
    };
  }
}
