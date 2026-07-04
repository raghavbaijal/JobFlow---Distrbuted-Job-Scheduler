import { JobStatus } from '@prisma/client';

export interface JobCreatedEvent {
  eventId: string;
  eventName: 'job.created';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    batchId: string | null;
    retryPolicyId: string | null;
    name: string;
    priority: number;
    delay: number;
    status: JobStatus;
    runAt: Date;
    creatorUserId: string;
  };
}

export interface JobScheduledEvent {
  eventId: string;
  eventName: 'job.scheduled';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    runAt: Date;
    schedulerUserId: string;
  };
}

export interface JobCancelledEvent {
  eventId: string;
  eventName: 'job.cancelled';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    cancelledUserId: string;
  };
}

export interface JobRetriedEvent {
  eventId: string;
  eventName: 'job.retried';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    attempt: number;
    retryUserId: string;
  };
}

export interface JobCompletedEvent {
  eventId: string;
  eventName: 'job.completed';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    completedAt: Date;
  };
}

export interface JobFailedEvent {
  eventId: string;
  eventName: 'job.failed';
  timestamp: Date;
  payload: {
    jobId: string;
    projectId: string;
    queueId: string;
    error: string;
    failedAt: Date;
  };
}

export interface BatchCreatedEvent {
  eventId: string;
  eventName: 'batch.created';
  timestamp: Date;
  payload: {
    batchId: string;
    projectId: string;
    queueId: string;
    name: string | null;
    jobIds: string[];
    creatorUserId: string;
  };
}
