import { Router } from 'express';
import { ScheduleController } from '../controllers/schedule.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { ScheduleJobSchema, CreateRecurringJobSchema } from 'contracts';

export function createScheduleRouter(
  scheduleController: ScheduleController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /jobs/:jobId/schedule (Manually schedule runAt datetime)
  router.post(
    '/jobs/:jobId/schedule',
    requireAuth,
    validateBody(ScheduleJobSchema),
    scheduleController.scheduleJob,
  );

  // POST /queues/:queueId/recurring (Create Cron Recurrent Schedule)
  router.post(
    '/queues/:queueId/recurring',
    requireAuth,
    validateBody(CreateRecurringJobSchema),
    scheduleController.createRecurringJob,
  );

  return router;
}
