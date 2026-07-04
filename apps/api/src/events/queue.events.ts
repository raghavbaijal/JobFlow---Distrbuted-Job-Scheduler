import { QueueState, BackoffType } from '@prisma/client';

export interface QueueCreatedEvent {
  eventId: string;
  eventName: 'queue.created';
  timestamp: Date;
  payload: {
    queueId: string;
    projectId: string;
    name: string;
    concurrencyLimit: number;
    priority: number;
    maxRetries: number;
    visibilityTimeout: number;
    pollingInterval: number;
    isDefault: boolean;
    state: QueueState;
    defaultRetryPolicyId: string | null;
    metadata: Record<string, unknown> | null;
    creatorUserId: string;
  };
}

export interface QueueUpdatedEvent {
  eventId: string;
  eventName: 'queue.updated';
  timestamp: Date;
  payload: {
    queueId: string;
    projectId: string;
    editorUserId: string;
    changes: Partial<{
      description: string | null;
      concurrencyLimit: number;
      priority: number;
      maxRetries: number;
      visibilityTimeout: number;
      pollingInterval: number;
      isDefault: boolean;
      state: QueueState;
      defaultRetryPolicyId: string | null;
      metadata: Record<string, unknown> | null;
    }>;
  };
}

export interface QueueDeletedEvent {
  eventId: string;
  eventName: 'queue.deleted';
  timestamp: Date;
  payload: {
    queueId: string;
    projectId: string;
    deletedByUserId: string;
  };
}

export interface QueuePausedEvent {
  eventId: string;
  eventName: 'queue.paused';
  timestamp: Date;
  payload: {
    queueId: string;
    projectId: string;
    pausedByUserId: string;
  };
}

export interface QueueResumedEvent {
  eventId: string;
  eventName: 'queue.resumed';
  timestamp: Date;
  payload: {
    queueId: string;
    projectId: string;
    resumedByUserId: string;
  };
}

export interface RetryPolicyUpdatedEvent {
  eventId: string;
  eventName: 'retry-policy.updated';
  timestamp: Date;
  payload: {
    policyId: string;
    projectId: string;
    editorUserId: string;
    changes: Partial<{
      maxAttempts: number;
      backoffType: BackoffType;
      backoffDelayMs: number;
      maxBackoffDelayMs: number;
      backoffMultiplier: number;
    }>;
  };
}
