import { env } from './config/env.js';
import { Clock } from './utils/clock.js';

// ─── Infrastructure ────────────────────────────────────────────────────────
import { DatabaseHealthService } from './services/db-health.js';

// ─── Repositories ──────────────────────────────────────────────────────────
import { PrismaUserRepository } from './repositories/user.repository.js';
import { PrismaSessionRepository } from './repositories/session.repository.js';
import { PrismaMembershipRepository } from './repositories/membership.repository.js';
import { PrismaOrganizationRepository } from './repositories/organization.repository.js';
import { PrismaProjectRepository } from './repositories/project.repository.js';
import { PrismaQueueRepository } from './repositories/queue.repository.js';
import { PrismaRetryPolicyRepository } from './repositories/retry-policy.repository.js';
import { PrismaQueueMetricsRepository } from './repositories/queue-metrics.repository.js';
import { PrismaJobRepository } from './repositories/job.repository.js';
import { PrismaJobExecutionRepository } from './repositories/job-execution.repository.js';
import { PrismaJobLogRepository } from './repositories/job-log.repository.js';
import { PrismaCronScheduleRepository } from './repositories/cron-schedule.repository.js';
import { PrismaWorkerRepository } from './repositories/worker.repository.js';

// ─── Services ──────────────────────────────────────────────────────────────
import { PasswordService } from './services/password.service.js';
import { JWTService } from './services/jwt.service.js';
import { SessionService } from './services/session.service.js';
import { AuthService } from './services/auth.service.js';

// ─── Use Cases ─────────────────────────────────────────────────────────────
import { RegisterUserUseCase } from './usecases/auth/register-user.usecase.js';
import { LoginUserUseCase } from './usecases/auth/login-user.usecase.js';
import { RefreshSessionUseCase } from './usecases/auth/refresh-session.usecase.js';
import { LogoutUserUseCase } from './usecases/auth/logout-user.usecase.js';
import { GetCurrentUserUseCase } from './usecases/auth/get-current-user.usecase.js';

import { ListOrganizationsUseCase } from './usecases/organization/list-organizations.usecase.js';
import { GetOrganizationUseCase } from './usecases/organization/get-organization.usecase.js';
import { UpdateOrganizationUseCase } from './usecases/organization/update-organization.usecase.js';

import { CreateProjectUseCase } from './usecases/project/create-project.usecase.js';
import { GetProjectUseCase } from './usecases/project/get-project.usecase.js';
import { ListProjectsUseCase } from './usecases/project/list-projects.usecase.js';
import { UpdateProjectUseCase } from './usecases/project/update-project.usecase.js';
import { DeleteProjectUseCase } from './usecases/project/delete-project.usecase.js';
import { ArchiveProjectUseCase } from './usecases/project/archive-project.usecase.js';
import { RestoreProjectUseCase } from './usecases/project/restore-project.usecase.js';

import { CreateQueueUseCase } from './usecases/queue/create-queue.usecase.js';
import { GetQueueUseCase } from './usecases/queue/get-queue.usecase.js';
import { ListQueuesUseCase } from './usecases/queue/list-queues.usecase.js';
import { UpdateQueueUseCase } from './usecases/queue/update-queue.usecase.js';
import { DeleteQueueUseCase } from './usecases/queue/delete-queue.usecase.js';
import { PauseQueueUseCase } from './usecases/queue/pause-queue.usecase.js';
import { ResumeQueueUseCase } from './usecases/queue/resume-queue.usecase.js';

import { CreateRetryPolicyUseCase } from './usecases/retry-policy/create-retry-policy.usecase.js';
import { UpdateRetryPolicyUseCase } from './usecases/retry-policy/update-retry-policy.usecase.js';
import { DeleteRetryPolicyUseCase } from './usecases/retry-policy/delete-retry-policy.usecase.js';

import { GetQueueMetricsUseCase } from './usecases/queue/get-queue-metrics.usecase.js';

import { CreateJobUseCase } from './usecases/job/create-job.usecase.js';
import { ScheduleJobUseCase } from './usecases/job/schedule-job.usecase.js';
import { CreateBatchUseCase } from './usecases/job/create-batch.usecase.js';
import { CreateRecurringJobUseCase } from './usecases/job/create-recurring-job.usecase.js';
import { CancelJobUseCase } from './usecases/job/cancel-job.usecase.js';
import { RetryJobUseCase } from './usecases/job/retry-job.usecase.js';
import { DeleteJobUseCase } from './usecases/job/delete-job.usecase.js';
import { GetJobUseCase } from './usecases/job/get-job.usecase.js';
import { ListJobsUseCase } from './usecases/job/list-jobs.usecase.js';
import { GetJobHistoryUseCase } from './usecases/job/get-job-history.usecase.js';
import { UpdateJobUseCase } from './usecases/job/update-job.usecase.js';

import { ListWorkersUseCase } from './usecases/worker/list-workers.usecase.js';
import { GetWorkerUseCase } from './usecases/worker/get-worker.usecase.js';
import { GetWorkerJobsUseCase } from './usecases/worker/get-worker-jobs.usecase.js';
import { PauseWorkerUseCase } from './usecases/worker/pause-worker.usecase.js';
import { ResumeWorkerUseCase } from './usecases/worker/resume-worker.usecase.js';

// ─── Controllers ───────────────────────────────────────────────────────────
import { HealthController } from './controllers/health.js';
import { AuthController } from './controllers/auth/auth.controller.js';
import { CurrentUserController } from './controllers/auth/current-user.controller.js';
import { OrganizationController } from './controllers/organization.controller.js';
import { ProjectController } from './controllers/project.controller.js';
import { QueueController } from './controllers/queue.controller.js';
import { RetryPolicyController } from './controllers/retry-policy.controller.js';
import { QueueMetricsController } from './controllers/queue-metrics.controller.js';
import { JobController } from './controllers/job.controller.js';
import { BatchController } from './controllers/batch.controller.js';
import { ScheduleController } from './controllers/schedule.controller.js';
import { WorkerController } from './controllers/worker.controller.js';

// ─── DI Container ──────────────────────────────────────────────────────────

export interface DIContainer {
  // Infrastructure
  dbHealthService: DatabaseHealthService;
  jwtService: JWTService;

  // Controllers
  healthController: HealthController;
  authController: AuthController;
  currentUserController: CurrentUserController;
  organizationController: OrganizationController;
  projectController: ProjectController;
  queueController: QueueController;
  retryPolicyController: RetryPolicyController;
  queueMetricsController: QueueMetricsController;
  jobController: JobController;
  batchController: BatchController;
  scheduleController: ScheduleController;
  workerController: WorkerController;
}

/**
 * Bootstraps the entire dependency graph in the correct order:
 *
 *   Infrastructure
 *      ↓
 *   Repositories
 *      ↓
 *   Services
 *      ↓
 *   Use Cases
 *      ↓
 *   Controllers
 *
 * No framework dependencies are wired here.
 * No Express objects are created here.
 */
export function bootstrap(): DIContainer {
  const isProduction = env.nodeEnv === 'production';

  // ── 1. Shared Utilities ───────────────────────────────────────────────────
  const clock = new Clock();

  // ── 2. Infrastructure Services ────────────────────────────────────────────
  const dbHealthService = new DatabaseHealthService();

  // ── 3. Repositories ───────────────────────────────────────────────────────
  const userRepo = new PrismaUserRepository();
  const sessionRepo = new PrismaSessionRepository();
  const membershipRepo = new PrismaMembershipRepository();
  const organizationRepo = new PrismaOrganizationRepository();
  const projectRepo = new PrismaProjectRepository();
  const queueRepo = new PrismaQueueRepository();
  const retryPolicyRepo = new PrismaRetryPolicyRepository();
  const queueMetricsRepo = new PrismaQueueMetricsRepository();
  const jobRepo = new PrismaJobRepository();
  const jobExecutionRepo = new PrismaJobExecutionRepository();
  const jobLogRepo = new PrismaJobLogRepository();
  const cronScheduleRepo = new PrismaCronScheduleRepository();
  const workerRepo = new PrismaWorkerRepository();

  // ── 4. Business Services ──────────────────────────────────────────────────
  const passwordService = new PasswordService();

  const jwtService = new JWTService({
    jwtSecret: env.jwt.secret,
    jwtExpiresIn: env.jwt.expiresIn,
    refreshSecret: env.jwt.refreshSecret,
    refreshExpiresIn: env.jwt.refreshExpiresIn,
  });

  const sessionService = new SessionService(sessionRepo, clock);

  const authService = new AuthService(
    userRepo,
    passwordService,
    membershipRepo,
    organizationRepo,
  );

  // ── 5. Use Cases ──────────────────────────────────────────────────────────
  const registerUseCase = new RegisterUserUseCase(
    userRepo,
    membershipRepo,
    organizationRepo,
    passwordService,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const loginUseCase = new LoginUserUseCase(
    userRepo,
    membershipRepo,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const refreshUseCase = new RefreshSessionUseCase(
    userRepo,
    membershipRepo,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const logoutUseCase = new LogoutUserUseCase(sessionService);

  const getCurrentUserUseCase = new GetCurrentUserUseCase(userRepo, membershipRepo);

  const listOrganizationsUseCase = new ListOrganizationsUseCase(organizationRepo);
  const getOrganizationUseCase = new GetOrganizationUseCase(organizationRepo);
  const updateOrganizationUseCase = new UpdateOrganizationUseCase(organizationRepo, membershipRepo);

  const createProjectUseCase = new CreateProjectUseCase(projectRepo, membershipRepo);
  const getProjectUseCase = new GetProjectUseCase(projectRepo, membershipRepo);
  const listProjectsUseCase = new ListProjectsUseCase(projectRepo, membershipRepo);
  const updateProjectUseCase = new UpdateProjectUseCase(projectRepo, membershipRepo);
  const deleteProjectUseCase = new DeleteProjectUseCase(projectRepo, membershipRepo);
  const archiveProjectUseCase = new ArchiveProjectUseCase(projectRepo, membershipRepo);
  const restoreProjectUseCase = new RestoreProjectUseCase(projectRepo, membershipRepo);

  const createQueueUseCase = new CreateQueueUseCase(queueRepo, projectRepo, membershipRepo, retryPolicyRepo);
  const getQueueUseCase = new GetQueueUseCase(queueRepo, projectRepo, membershipRepo);
  const listQueuesUseCase = new ListQueuesUseCase(queueRepo, projectRepo, membershipRepo);
  const updateQueueUseCase = new UpdateQueueUseCase(queueRepo, projectRepo, membershipRepo, retryPolicyRepo);
  const deleteQueueUseCase = new DeleteQueueUseCase(queueRepo, projectRepo, membershipRepo);
  const pauseQueueUseCase = new PauseQueueUseCase(queueRepo, projectRepo, membershipRepo);
  const resumeQueueUseCase = new ResumeQueueUseCase(queueRepo, projectRepo, membershipRepo);

  const createRetryPolicyUseCase = new CreateRetryPolicyUseCase(retryPolicyRepo, projectRepo, membershipRepo);
  const updateRetryPolicyUseCase = new UpdateRetryPolicyUseCase(retryPolicyRepo, projectRepo, membershipRepo);
  const deleteRetryPolicyUseCase = new DeleteRetryPolicyUseCase(retryPolicyRepo, projectRepo, membershipRepo);

  const getQueueMetricsUseCase = new GetQueueMetricsUseCase(queueMetricsRepo, queueRepo, projectRepo, membershipRepo);

  const createJobUseCase = new CreateJobUseCase(jobRepo, projectRepo, queueRepo, membershipRepo, retryPolicyRepo);
  const getJobUseCase = new GetJobUseCase(jobRepo, projectRepo, membershipRepo);
  const listJobsUseCase = new ListJobsUseCase(jobRepo, projectRepo, queueRepo, membershipRepo);
  const updateJobUseCase = new UpdateJobUseCase(jobRepo, projectRepo, membershipRepo);
  const deleteJobUseCase = new DeleteJobUseCase(jobRepo, projectRepo, membershipRepo);
  const retryJobUseCase = new RetryJobUseCase(jobRepo, projectRepo, membershipRepo);
  const cancelJobUseCase = new CancelJobUseCase(jobRepo, projectRepo, membershipRepo);
  const getJobHistoryUseCase = new GetJobHistoryUseCase(jobRepo, projectRepo, membershipRepo, jobExecutionRepo, jobLogRepo);
  const scheduleJobUseCase = new ScheduleJobUseCase(jobRepo, projectRepo, membershipRepo);
  const createBatchUseCase = new CreateBatchUseCase(jobRepo, projectRepo, queueRepo, membershipRepo, retryPolicyRepo);
  const createRecurringJobUseCase = new CreateRecurringJobUseCase(cronScheduleRepo, projectRepo, queueRepo, membershipRepo, jobRepo);

  const listWorkersUseCase = new ListWorkersUseCase(workerRepo, projectRepo, membershipRepo);
  const getWorkerUseCase = new GetWorkerUseCase(workerRepo, projectRepo, membershipRepo);
  const getWorkerJobsUseCase = new GetWorkerJobsUseCase(workerRepo, projectRepo, membershipRepo);
  const pauseWorkerUseCase = new PauseWorkerUseCase(workerRepo, projectRepo, membershipRepo);
  const resumeWorkerUseCase = new ResumeWorkerUseCase(workerRepo, projectRepo, membershipRepo);

  // ── 6. Controllers ────────────────────────────────────────────────────────
  const healthController = new HealthController(dbHealthService);

  const authController = new AuthController(
    registerUseCase,
    loginUseCase,
    refreshUseCase,
    logoutUseCase,
    isProduction,
  );

  const currentUserController = new CurrentUserController(getCurrentUserUseCase);

  const organizationController = new OrganizationController(
    listOrganizationsUseCase,
    getOrganizationUseCase,
    updateOrganizationUseCase,
  );

  const projectController = new ProjectController(
    createProjectUseCase,
    getProjectUseCase,
    listProjectsUseCase,
    updateProjectUseCase,
    deleteProjectUseCase,
    archiveProjectUseCase,
    restoreProjectUseCase,
  );

  const queueController = new QueueController(
    createQueueUseCase,
    getQueueUseCase,
    listQueuesUseCase,
    updateQueueUseCase,
    deleteQueueUseCase,
    pauseQueueUseCase,
    resumeQueueUseCase,
  );

  const retryPolicyController = new RetryPolicyController(
    createRetryPolicyUseCase,
    updateRetryPolicyUseCase,
    deleteRetryPolicyUseCase,
  );

  const queueMetricsController = new QueueMetricsController(
    getQueueMetricsUseCase,
  );

  const jobController = new JobController(
    createJobUseCase,
    getJobUseCase,
    listJobsUseCase,
    updateJobUseCase,
    deleteJobUseCase,
    retryJobUseCase,
    cancelJobUseCase,
    getJobHistoryUseCase,
  );

  const batchController = new BatchController(createBatchUseCase);

  const scheduleController = new ScheduleController(scheduleJobUseCase, createRecurringJobUseCase);

  const workerController = new WorkerController(
    listWorkersUseCase,
    getWorkerUseCase,
    getWorkerJobsUseCase,
    pauseWorkerUseCase,
    resumeWorkerUseCase,
  );

  return {
    dbHealthService,
    jwtService,
    healthController,
    authController,
    currentUserController,
    organizationController,
    projectController,
    queueController,
    retryPolicyController,
    queueMetricsController,
    jobController,
    batchController,
    scheduleController,
    workerController,
  };
}
