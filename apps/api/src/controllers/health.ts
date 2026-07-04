import { Request, Response, NextFunction } from 'express';
import { DatabaseHealthService } from '../services/db-health.js';
import os from 'os';

export class HealthController {
  private readonly dbHealthService: DatabaseHealthService;
  private readonly apiVersion = '1.0.0';

  constructor(dbHealthService: DatabaseHealthService) {
    this.dbHealthService = dbHealthService;
  }

  /**
   * GET /live
   * Standard fast check to verify the process is alive.
   */
  public live = (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
    });
  };

  /**
   * GET /ready
   * Checks if critical downstream integrations (like database) are online.
   */
  public ready = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const dbHealth = await this.dbHealthService.getHealthMetrics();
      if (!dbHealth.connected) {
        res.status(503).json({
          status: 'DOWN',
          reason: 'Database connection offline',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      res.status(200).json({
        status: 'UP',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /health
   * Full detailed system diagnostic metrics view.
   */
  public health = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const dbHealth = await this.dbHealthService.getHealthMetrics();
      const status = dbHealth.connected ? 'UP' : 'DOWN';
      const statusCode = dbHealth.connected ? 200 : 503;

      res.status(statusCode).json({
        status,
        apiVersion: this.apiVersion,
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        system: {
          platform: process.platform,
          loadAverage: os.loadavg(),
          freeMemory: os.freemem(),
          totalMemory: os.totalmem(),
        },
        database: dbHealth,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  };
}
