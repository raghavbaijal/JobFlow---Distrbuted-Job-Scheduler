import { Job, JobExecution, JobLog } from '@prisma/client';
import { JobDTO, JobExecutionDTO, JobLogDTO, JobDetailDTO } from 'contracts';

export class JobMapper {
  public static toDTO(job: Job): JobDTO {
    return {
      id: job.id,
      projectId: job.projectId,
      queueId: job.queueId,
      batchId: job.batchId,
      retryPolicyId: job.retryPolicyId,
      cronScheduleId: job.cronScheduleId,
      name: job.name,
      description: job.description,
      idempotencyKey: job.idempotencyKey,
      priority: job.priority,
      payload: job.payload,
      delay: job.delay,
      status: job.status,
      runAt: job.runAt,
      leaseExpiresAt: job.leaseExpiresAt,
      lastWorkerId: job.lastWorkerId,
      metadata: job.metadata ? (job.metadata as Record<string, unknown>) : null,
      tags: job.tags,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    };
  }

  public static toExecutionDTO(exec: JobExecution): JobExecutionDTO {
    return {
      id: exec.id,
      attempt: exec.attempt,
      startedAt: exec.startedAt,
      finishedAt: exec.finishedAt,
      status: exec.status,
      error: exec.error,
    };
  }

  public static toLogDTO(log: JobLog): JobLogDTO {
    return {
      id: log.id,
      level: log.level,
      message: log.message,
      timestamp: log.timestamp,
    };
  }

  public static toDetailDTO(job: Job & { executions: JobExecution[] }): JobDetailDTO {
    return {
      ...this.toDTO(job),
      executions: job.executions.map((e) => this.toExecutionDTO(e)),
    };
  }
}
