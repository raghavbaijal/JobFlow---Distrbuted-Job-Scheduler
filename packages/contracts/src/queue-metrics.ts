export interface QueueMetricsDTO {
  queueId: string;
  queuedJobs: number;
  scheduledJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
  retriedJobs: number;
  deadLetterJobs: number;
  workerCount: number;
  averageExecutionTime: number; // in milliseconds
  throughput: number; // processed per second (e.g. over last hour or standard)
  lastProcessedAt: Date | null;
}
