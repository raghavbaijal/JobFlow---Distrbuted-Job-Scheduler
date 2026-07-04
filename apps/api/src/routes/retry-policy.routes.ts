import { Router } from 'express';
import { RetryPolicyController } from '../controllers/retry-policy.controller.js';
import { createRequireAuth } from '../middleware/require-auth.js';
import { validateBody } from '../middleware/validation.js';
import { JWTService } from '../services/jwt.service.js';
import { CreateRetryPolicySchema, UpdateRetryPolicySchema } from 'contracts';

export function createRetryPolicyRouter(
  retryPolicyController: RetryPolicyController,
  jwtService: JWTService,
): Router {
  const router = Router();
  const requireAuth = createRequireAuth(jwtService);

  // POST /projects/:projectId/retry-policies (Create Retry Policy)
  router.post(
    '/projects/:projectId/retry-policies',
    requireAuth,
    validateBody(CreateRetryPolicySchema),
    retryPolicyController.createRetryPolicy,
  );

  // PATCH /retry-policies/:policyId (Update Retry Policy)
  router.patch(
    '/retry-policies/:policyId',
    requireAuth,
    validateBody(UpdateRetryPolicySchema),
    retryPolicyController.updateRetryPolicy,
  );

  // DELETE /retry-policies/:policyId (Delete Retry Policy)
  router.delete(
    '/retry-policies/:policyId',
    requireAuth,
    retryPolicyController.deleteRetryPolicy,
  );

  return router;
}
