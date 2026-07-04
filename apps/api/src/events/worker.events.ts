
export interface WorkerStartedEvent {
  eventId: string;
  eventName: 'worker.started';
  timestamp: Date;
  payload: {
    workerId: string;
    projectId: string;
    name: string;
    ipAddress: string;
  };
}

export interface WorkerStoppedEvent {
  eventId: string;
  eventName: 'worker.stopped';
  timestamp: Date;
  payload: {
    workerId: string;
    projectId: string;
    name: string;
  };
}

export interface WorkerHeartbeatEvent {
  eventId: string;
  eventName: 'worker.heartbeat';
  timestamp: Date;
  payload: {
    workerId: string;
    cpuUsage: number | null;
    memoryUsage: number | null;
    activeJobs: number;
  };
}

export interface JobClaimedEvent {
  eventId: string;
  eventName: 'job.claimed';
  timestamp: Date;
  payload: {
    jobId: string;
    workerId: string;
    leaseExpiresAt: Date;
  };
}

export interface JobDeadLetterEvent {
  eventId: string;
  eventName: 'job.deadletter';
  timestamp: Date;
  payload: {
    jobId: string;
    workerId: string | null;
    reason: string;
    attemptCount: number;
  };
}
