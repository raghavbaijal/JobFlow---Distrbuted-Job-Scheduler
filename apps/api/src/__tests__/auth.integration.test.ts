import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { Clock } from '../utils/clock.js';
import { PasswordService } from '../services/password.service.js';
import { JWTService } from '../services/jwt.service.js';
import { SessionService } from '../services/session.service.js';
import { AuthService } from '../services/auth.service.js';
import { RegisterUserUseCase } from '../usecases/auth/register-user.usecase.js';
import { LoginUserUseCase } from '../usecases/auth/login-user.usecase.js';
import { RefreshSessionUseCase } from '../usecases/auth/refresh-session.usecase.js';
import { LogoutUserUseCase } from '../usecases/auth/logout-user.usecase.js';
import { GetCurrentUserUseCase } from '../usecases/auth/get-current-user.usecase.js';
import { AuthController } from '../controllers/auth/auth.controller.js';
import { CurrentUserController } from '../controllers/auth/current-user.controller.js';
import type { IUserRepository } from '../repositories/user.repository.js';
import type { ISessionRepository } from '../repositories/session.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { IOrganizationRepository } from '../repositories/organization.repository.js';
import type { RouterContainer } from '../routes/index.js';
import type { Session, User, Organization, Membership } from '@prisma/client';

// ─── Fixtures ──────────────────────────────────────────────────────────────

const testSecret = 'supersecretjwtkeyslongerthan16characters';
const testRefreshSecret = 'supersecretrefreshkeyslongerthan16characters';

const mockDbUser: User = {
  id: 'user-123',
  email: 'test@example.com',
  passwordHash: '$2b$12$K7v1b1q.7v1b1q.7v1b1q.7v1b1q.7v1b1q.7v1b1q.7v1b1q.7v1b1q.', // valid format dummy hash
  firstName: 'John',
  lastName: 'Doe',
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
  deletedAt: null,
};

const mockDbOrg: Organization = {
  id: 'org-123',
  name: 'Acme Corp',
  slug: 'acme-corp',
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
  deletedAt: null,
};

const mockDbMembership: Membership = {
  id: 'mem-123',
  organizationId: 'org-123',
  userId: 'user-123',
  role: 'OWNER',
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
};

const mockDbSession: Session = {
  id: 'sess-123',
  userId: 'user-123',
  token: 'mock-refresh-token',
  userAgent: 'test-agent',
  ipAddress: '127.0.0.1',
  isRevoked: false,
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  createdAt: new Date('2026-07-04T00:00:00Z'),
  updatedAt: new Date('2026-07-04T00:00:00Z'),
};

// ─── Mock Repository Container ─────────────────────────────────────────────

interface MockRepos {
  userRepo: IUserRepository;
  sessionRepo: ISessionRepository;
  membershipRepo: IMembershipRepository;
  organizationRepo: IOrganizationRepository;
}

function buildMockRepos(): MockRepos {
  return {
    userRepo: {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    } as unknown as IUserRepository,
    sessionRepo: {
      findById: vi.fn(),
      findByToken: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      revokeByToken: vi.fn(),
      revokeAllByUserId: vi.fn(),
    } as unknown as ISessionRepository,
    membershipRepo: {
      findAllByUserId: vi.fn(),
      create: vi.fn(),
      findByUserAndOrg: vi.fn(),
    } as unknown as IMembershipRepository,
    organizationRepo: {
      create: vi.fn(),
      findById: vi.fn(),
    } as unknown as IOrganizationRepository,
  };
}

// ─── Express App Integration Helper ────────────────────────────────────────

function buildIntegrationApp(repos: MockRepos, clock: Clock = new Clock()) {
  const passwordService = new PasswordService();
  // Speed up bcrypt hash creation/comparison for testing
  vi.spyOn(passwordService, 'hash').mockResolvedValue('mocked-hash');
  vi.spyOn(passwordService, 'compare').mockResolvedValue(true);

  const jwtService = new JWTService({
    jwtSecret: testSecret,
    jwtExpiresIn: '15m',
    refreshSecret: testRefreshSecret,
    refreshExpiresIn: '7d',
  });

  const sessionService = new SessionService(repos.sessionRepo, clock);
  const authService = new AuthService(
    repos.userRepo,
    passwordService,
    repos.membershipRepo,
    repos.organizationRepo,
  );

  const registerUseCase = new RegisterUserUseCase(
    repos.userRepo,
    repos.membershipRepo,
    repos.organizationRepo,
    passwordService,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const loginUseCase = new LoginUserUseCase(
    repos.userRepo,
    repos.membershipRepo,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const refreshUseCase = new RefreshSessionUseCase(
    repos.userRepo,
    repos.membershipRepo,
    jwtService,
    sessionService,
    authService,
    clock,
  );

  const logoutUseCase = new LogoutUserUseCase(sessionService);
  const getCurrentUserUseCase = new GetCurrentUserUseCase(repos.userRepo, repos.membershipRepo);

  const authController = new AuthController(
    registerUseCase,
    loginUseCase,
    refreshUseCase,
    logoutUseCase,
    false, // isProduction = false for testing cookie security attributes
  );

  const currentUserController = new CurrentUserController(getCurrentUserUseCase);

  const container: RouterContainer = {
    healthController: {
      live: vi.fn(),
      ready: vi.fn(),
      health: vi.fn(),
    } as unknown as RouterContainer['healthController'],
    authController,
    currentUserController,
    organizationController: {
      getOrganizations: vi.fn(),
      getOrganizationById: vi.fn(),
      updateOrganization: vi.fn(),
    } as unknown as RouterContainer['organizationController'],
    projectController: {
      createProject: vi.fn(),
      getProject: vi.fn(),
      listProjects: vi.fn(),
      updateProject: vi.fn(),
      deleteProject: vi.fn(),
      archiveProject: vi.fn(),
      restoreProject: vi.fn(),
    } as unknown as RouterContainer['projectController'],
    queueController: {
      createQueue: vi.fn(),
      getQueue: vi.fn(),
      listQueues: vi.fn(),
      updateQueue: vi.fn(),
      deleteQueue: vi.fn(),
      pauseQueue: vi.fn(),
      resumeQueue: vi.fn(),
    } as unknown as RouterContainer['queueController'],
    retryPolicyController: {
      createRetryPolicy: vi.fn(),
      updateRetryPolicy: vi.fn(),
      deleteRetryPolicy: vi.fn(),
    } as unknown as RouterContainer['retryPolicyController'],
    queueMetricsController: {
      getQueueMetrics: vi.fn(),
    } as unknown as RouterContainer['queueMetricsController'],
    jobController: {
      createJob: vi.fn(),
      listJobs: vi.fn(),
      getJob: vi.fn(),
      updateJob: vi.fn(),
      deleteJob: vi.fn(),
      retryJob: vi.fn(),
      cancelJob: vi.fn(),
      getJobHistory: vi.fn(),
    } as unknown as RouterContainer['jobController'],
    batchController: {
      createBatch: vi.fn(),
    } as unknown as RouterContainer['batchController'],
    scheduleController: {
      scheduleJob: vi.fn(),
      createRecurringJob: vi.fn(),
    } as unknown as RouterContainer['scheduleController'],
    workerController: {
      listWorkers: vi.fn(),
      getWorker: vi.fn(),
      getWorkerJobs: vi.fn(),
      pauseWorker: vi.fn(),
      resumeWorker: vi.fn(),
    } as unknown as RouterContainer['workerController'],
    jwtService,
  };

  const app = createApp(container);
  return { app, jwtService, clock };
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('Authentication Integration Tests', () => {
  let repos: MockRepos;

  beforeEach(() => {
    repos = buildMockRepos();
  });

  describe('POST /auth/register', () => {
    it('successfully registers a user, returns access token, and sets refresh token cookie', async () => {
      vi.spyOn(repos.userRepo, 'findByEmail').mockResolvedValue(null);
      vi.spyOn(repos.userRepo, 'create').mockResolvedValue(mockDbUser);
      vi.spyOn(repos.organizationRepo, 'create').mockResolvedValue(mockDbOrg);
      vi.spyOn(repos.membershipRepo, 'create').mockResolvedValue(mockDbMembership);
      vi.spyOn(repos.sessionRepo, 'create').mockResolvedValue(mockDbSession);
      vi.spyOn(repos.membershipRepo, 'findAllByUserId').mockResolvedValue([
        { ...mockDbMembership, organization: mockDbOrg },
      ]);

      const { app } = buildIntegrationApp(repos);

      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
          firstName: 'John',
          lastName: 'Doe',
          organizationName: 'Acme Corp',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe('test@example.com');

      // Verify cookie attributes
      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies).toBeDefined();
      const refreshCookie = cookies.find((c) => c.startsWith('refresh_token='));
      expect(refreshCookie).toBeDefined();
      expect(refreshCookie).toContain('HttpOnly');
      expect(refreshCookie).toContain('SameSite=Lax');
      expect(refreshCookie).not.toContain('Secure'); // false for development/test config
    });

    it('returns a validation failure 400 response for invalid fields', async () => {
      const { app } = buildIntegrationApp(repos);

      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'not-an-email',
          password: 'short',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /auth/login', () => {
    it('successfully logs in a user and sets refresh token cookie', async () => {
      vi.spyOn(repos.userRepo, 'findByEmail').mockResolvedValue(mockDbUser);
      vi.spyOn(repos.sessionRepo, 'create').mockResolvedValue(mockDbSession);
      vi.spyOn(repos.membershipRepo, 'findAllByUserId').mockResolvedValue([
        { ...mockDbMembership, organization: mockDbOrg },
      ]);

      const { app } = buildIntegrationApp(repos);

      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c) => c.startsWith('refresh_token='))).toBe(true);
    });

    it('returns 401 response for non-existent users', async () => {
      vi.spyOn(repos.userRepo, 'findByEmail').mockResolvedValue(null);

      const { app } = buildIntegrationApp(repos);

      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'ghost@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('POST /auth/refresh', () => {
    it('successfully rotates tokens when a valid refresh cookie is supplied', async () => {
      const { app, jwtService } = buildIntegrationApp(repos);

      const mockRefreshToken = jwtService.generateRefreshToken({
        userId: 'user-123',
        sessionId: 'sess-123',
      });

      vi.spyOn(repos.sessionRepo, 'findByToken').mockResolvedValue(mockDbSession);
      vi.spyOn(repos.sessionRepo, 'update').mockResolvedValue({
        ...mockDbSession,
        id: 'new-sess-123',
      });
      vi.spyOn(repos.userRepo, 'findById').mockResolvedValue(mockDbUser);
      vi.spyOn(repos.membershipRepo, 'findAllByUserId').mockResolvedValue([
        { ...mockDbMembership, organization: mockDbOrg },
      ]);

      const res = await request(app)
        .post('/auth/refresh')
        .set('Cookie', [`refresh_token=${mockRefreshToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c) => c.startsWith('refresh_token='))).toBe(true);
    });

    it('returns 401 response if no refresh token cookie is supplied', async () => {
      const { app } = buildIntegrationApp(repos);

      const res = await request(app).post('/auth/refresh');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toContain('Refresh token not provided');
    });
  });

  describe('POST /auth/logout', () => {
    it('successfully clears the cookie and revokes session', async () => {
      const { app, jwtService } = buildIntegrationApp(repos);

      const mockAccessToken = jwtService.generateAccessToken({
        userId: 'user-123',
        sessionId: 'sess-123',
        organizationIds: ['org-123'],
        roles: ['OWNER'],
        tokenVersion: 1,
      });

      const mockRefreshToken = jwtService.generateRefreshToken({
        userId: 'user-123',
        sessionId: 'sess-123',
      });

      vi.spyOn(repos.sessionRepo, 'findByToken').mockResolvedValue(mockDbSession);
      vi.spyOn(repos.sessionRepo, 'update').mockResolvedValue({
        ...mockDbSession,
        isRevoked: true,
      });
      vi.spyOn(repos.sessionRepo, 'revokeByToken').mockResolvedValue();

      const res = await request(app)
        .post('/auth/logout')
        .set('Authorization', `Bearer ${mockAccessToken}`)
        .set('Cookie', [`refresh_token=${mockRefreshToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const cookies = res.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c) => c.startsWith('refresh_token=;'))).toBe(true);
    });
  });

  describe('GET /auth/me', () => {
    it('returns profile context if user supplies a valid access token', async () => {
      const { app, jwtService } = buildIntegrationApp(repos);

      const mockAccessToken = jwtService.generateAccessToken({
        userId: 'user-123',
        sessionId: 'sess-123',
        organizationIds: ['org-123'],
        roles: ['OWNER'],
        tokenVersion: 1,
      });

      vi.spyOn(repos.userRepo, 'findById').mockResolvedValue(mockDbUser);
      vi.spyOn(repos.membershipRepo, 'findAllByUserId').mockResolvedValue([
        { ...mockDbMembership, organization: mockDbOrg },
      ]);

      const res = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${mockAccessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('test@example.com');
      expect(res.body.data.memberships[0].organizationName).toBe('Acme Corp');
    });

    it('returns 401 response for expired tokens', async () => {
      const clock = new Clock();
      const { app, jwtService } = buildIntegrationApp(repos, clock);

      const mockAccessToken = jwtService.generateAccessToken({
        userId: 'user-123',
        sessionId: 'sess-123',
        organizationIds: ['org-123'],
        roles: ['OWNER'],
        tokenVersion: 1,
      });

      // Shift clock forward past access token expiry (15m)
      vi.spyOn(clock, 'now').mockReturnValue(new Date(Date.now() + 20 * 60 * 1000));

      const res = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${mockAccessToken}`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
