import { Router } from 'express';
import { JobController } from '../controllers/job.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody, validateQuery } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateJobSchema, UpdateJobSchema, JobQuerySchema } from 'contracts';

export function createJobRouter(
  jobController: JobController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /queues/:queueId/jobs (Create Job)
  router.post(
    '/queues/:queueId/jobs',
    requireAuth,
    validateBody(CreateJobSchema),
    jobController.createJob,
  );

  // GET /queues/:queueId/jobs (List Jobs)
  router.get(
    '/queues/:queueId/jobs',
    requireAuth,
    validateQuery(JobQuerySchema),
    jobController.listJobs,
  );

  // GET /jobs/:jobId (Get Job Details)
  router.get(
    '/jobs/:jobId',
    requireAuth,
    jobController.getJob,
  );

  // PATCH /jobs/:jobId (Update Job Config)
  router.patch(
    '/jobs/:jobId',
    requireAuth,
    validateBody(UpdateJobSchema),
    jobController.updateJob,
  );

  // DELETE /jobs/:jobId (Delete Job)
  router.delete(
    '/jobs/:jobId',
    requireAuth,
    jobController.deleteJob,
  );

  // POST /jobs/:jobId/retry (Retry Failed/Cancelled Job)
  router.post(
    '/jobs/:jobId/retry',
    requireAuth,
    jobController.retryJob,
  );

  // POST /jobs/:jobId/cancel (Cancel Queued/Running Job)
  router.post(
    '/jobs/:jobId/cancel',
    requireAuth,
    jobController.cancelJob,
  );

  // GET /jobs/:jobId/history (Get Job Execution History)
  router.get(
    '/jobs/:jobId/history',
    requireAuth,
    jobController.getJobHistory,
  );

  return router;
}
