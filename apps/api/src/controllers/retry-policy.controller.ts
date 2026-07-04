import { Request, Response, NextFunction } from 'express';
import { CreateRetryPolicyUseCase } from '../usecases/retry-policy/create-retry-policy.usecase.js';
import { UpdateRetryPolicyUseCase } from '../usecases/retry-policy/update-retry-policy.usecase.js';
import { DeleteRetryPolicyUseCase } from '../usecases/retry-policy/delete-retry-policy.usecase.js';
import { RetryPolicyMapper } from '../mappers/retry-policy.mapper.js';
import { AuthenticationError } from '../utils/errors.js';

export class RetryPolicyController {
  constructor(
    private readonly createRetryPolicyUseCase: CreateRetryPolicyUseCase,
    private readonly updateRetryPolicyUseCase: UpdateRetryPolicyUseCase,
    private readonly deleteRetryPolicyUseCase: DeleteRetryPolicyUseCase,
  ) {}

  public createRetryPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { projectId } = req.params;
      const { name, maxAttempts, backoffType, backoffDelayMs, maxBackoffDelayMs, backoffMultiplier } = req.body;

      const policy = await this.createRetryPolicyUseCase.execute({
        projectId,
        name,
        maxAttempts,
        backoffType,
        backoffDelayMs,
        maxBackoffDelayMs,
        backoffMultiplier,
        userId,
      });

      res.status(201).json({
        success: true,
        data: RetryPolicyMapper.toDTO(policy),
      });
    } catch (err) {
      next(err);
    }
  };

  public updateRetryPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { policyId } = req.params;
      const { maxAttempts, backoffType, backoffDelayMs, maxBackoffDelayMs, backoffMultiplier } = req.body;

      const policy = await this.updateRetryPolicyUseCase.execute({
        policyId,
        userId,
        maxAttempts,
        backoffType,
        backoffDelayMs,
        maxBackoffDelayMs,
        backoffMultiplier,
      });

      res.status(200).json({
        success: true,
        data: RetryPolicyMapper.toDTO(policy),
      });
    } catch (err) {
      next(err);
    }
  };

  public deleteRetryPolicy = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.authContext?.userId;
      if (!userId) {
        throw new AuthenticationError('Authentication required');
      }

      const { policyId } = req.params;
      await this.deleteRetryPolicyUseCase.execute({ policyId, userId });

      res.status(200).json({
        success: true,
        data: { message: 'Retry policy deleted successfully' },
      });
    } catch (err) {
      next(err);
    }
  };
}
