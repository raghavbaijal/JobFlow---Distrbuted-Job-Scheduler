import { Router } from 'express';
import { HealthController } from '../controllers/health.js';

/**
 * Factory for health routes. Injects the controller instance.
 */
export function createHealthRouter(healthController: HealthController): Router {
  const router = Router();

  router.get('/', healthController.health);
  router.get('/health', healthController.health);
  router.get('/ready', healthController.ready);
  router.get('/live', healthController.live);

  return router;
}
