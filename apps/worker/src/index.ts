import dotenv from 'dotenv';
import { WorkerRuntime } from './runtime.js';
import { WorkerRegistry } from './registry.js';
import { JobClaimer } from './claim.js';
import { ExecutionService } from './execution.js';
import { LeaseService } from './lease.js';
import { HeartbeatService } from './heartbeat.js';
import { ShutdownService } from './shutdown.js';
import { RetryEngine } from './retry.js';
import { DeadLetterService } from './dlq.js';

dotenv.config();

async function main() {
  const projectId = process.env.PROJECT_ID;
  const queueId = process.env.QUEUE_ID;

  if (!projectId || !queueId) {
    // In local development/testing, we can log and exit or just use defaults
    process.exit(0);
  }

  // DI setup
  const registry = new WorkerRegistry();
  const claimer = new JobClaimer();
  const retryEngine = new RetryEngine();
  const dlqService = new DeadLetterService();
  const executionService = new ExecutionService(retryEngine, dlqService);
  const leaseService = new LeaseService();
  const heartbeatService = new HeartbeatService();
  const shutdownService = new ShutdownService();

  const runtime = new WorkerRuntime(
    {
      projectId,
      queueId,
      concurrency: process.env.CONCURRENCY ? parseInt(process.env.CONCURRENCY) : 5,
      pollingIntervalMs: process.env.POLLING_INTERVAL_MS ? parseInt(process.env.POLLING_INTERVAL_MS) : 1000,
      batchSize: process.env.BATCH_SIZE ? parseInt(process.env.BATCH_SIZE) : 5,
      visibilityTimeoutSec: process.env.VISIBILITY_TIMEOUT_SEC ? parseInt(process.env.VISIBILITY_TIMEOUT_SEC) : 30,
      heartbeatIntervalMs: process.env.HEARTBEAT_INTERVAL_MS ? parseInt(process.env.HEARTBEAT_INTERVAL_MS) : 5000,
      gracefulTimeoutMs: process.env.GRACEFUL_TIMEOUT_MS ? parseInt(process.env.GRACEFUL_TIMEOUT_MS) : 10000,
      workerName: process.env.WORKER_NAME,
    },
    registry,
    claimer,
    executionService,
    leaseService,
    heartbeatService,
    shutdownService,
  );

  await runtime.start();
}

main().catch(() => {
  process.exit(1);
});
