import { describe, it, expect, vi } from 'vitest';
import { RefreshSessionUseCase } from '../usecases/auth/refresh-session.usecase.js';
import { AuthenticationError } from '../utils/errors.js';
import type { IUserRepository } from '../repositories/user.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';
import type { JWTService } from '../services/jwt.service.js';
import type { SessionService } from '../services/session.service.js';
import type { AuthService } from '../services/auth.service.js';
import type { Clock } from '../utils/clock.js';
import type { Session } from '@prisma/client';

// ─── Test fixtures ─────────────────────────────────────────────────────────

const FUTURE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1_000);

const mockUser = {
  id: 'user-id-1',
  email: 'user@example.com',
  passwordHash: 'hash',
  firstName: 'Jane',
  lastName: 'Doe',
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
};

const mockSession: Session = {
  id: 'session-id-1',
  userId: 'user-id-1',
  token: 'old-refresh-token',
  userAgent: null,
  ipAddress: null,
  isRevoked: false,
  expiresAt: FUTURE,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockMemberships = [
  {
    id: 'm1',
    organizationId: 'org-id-1',
    userId: 'user-id-1',
    role: 'OWNER',
    createdAt: new Date(),
    updatedAt: new Date(),
    organization: { id: 'org-id-1', name: 'Acme', slug: 'acme', createdAt: new Date(), updatedAt: new Date(), deletedAt: null },
  },
];

// ─── Factory ───────────────────────────────────────────────────────────────

function buildUseCase() {
  const userRepo = {
    findById: vi.fn().mockResolvedValue(mockUser),
    findByEmail: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  } as unknown as IUserRepository;

  const membershipRepo = {
    findAllByUserId: vi.fn().mockResolvedValue(mockMemberships),
    create: vi.fn(),
    findByUserAndOrg: vi.fn(),
  } as unknown as IMembershipRepository;

  const jwtService = {
    verifyRefreshToken: vi.fn().mockReturnValue({ userId: 'user-id-1', sessionId: 'session-id-1' }),
    generateAccessToken: vi.fn().mockReturnValue('new-access-token'),
    generateRefreshToken: vi.fn().mockReturnValue('new-refresh-token'),
  } as unknown as JWTService;

  const sessionService = {
    validateSession: vi.fn().mockResolvedValue(mockSession),
    rotateSession: vi.fn().mockResolvedValue({ ...mockSession, token: 'new-refresh-token', expiresAt: FUTURE }),
  } as unknown as SessionService;

  const authService = {
    toAuthResultUser: vi.fn().mockReturnValue({
      id: mockUser.id,
      email: mockUser.email,
      firstName: mockUser.firstName,
      lastName: mockUser.lastName,
      createdAt: mockUser.createdAt,
    }),
  } as unknown as AuthService;

  const clock = {
    now: vi.fn().mockReturnValue(new Date()),
    addDays: vi.fn().mockReturnValue(FUTURE),
  } as unknown as Clock;

  const useCase = new RefreshSessionUseCase(userRepo, membershipRepo, jwtService, sessionService, authService, clock);
  return { useCase, userRepo, membershipRepo, jwtService, sessionService, authService, clock };
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('RefreshSessionUseCase', () => {
  it('returns a full AuthResult with new tokens on successful refresh', async () => {
    const { useCase } = buildUseCase();
    const result = await useCase.execute({ refreshToken: 'old-refresh-token' });

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
    expect(result.user.email).toBe('user@example.com');
    expect(result.expiresAt).toEqual(FUTURE);
  });

  it('calls rotateSession with old and new tokens', async () => {
    const { useCase, sessionService } = buildUseCase();
    await useCase.execute({ refreshToken: 'old-refresh-token' });

    expect(sessionService.rotateSession).toHaveBeenCalledWith('old-refresh-token', 'new-refresh-token', FUTURE);
  });

  it('throws AuthenticationError when JWT signature is invalid', async () => {
    const { useCase, jwtService } = buildUseCase();
    (jwtService.verifyRefreshToken as ReturnType<typeof vi.fn>).mockImplementation(() => {
      throw new AuthenticationError('Invalid or expired refresh token');
    });

    await expect(useCase.execute({ refreshToken: 'bad-token' })).rejects.toThrow(AuthenticationError);
  });

  it('throws AuthenticationError when session is revoked', async () => {
    const { useCase, sessionService } = buildUseCase();
    (sessionService.validateSession as ReturnType<typeof vi.fn>).mockRejectedValue(
      new AuthenticationError('Session has been revoked'),
    );

    await expect(useCase.execute({ refreshToken: 'old-refresh-token' })).rejects.toThrow(
      'Session has been revoked',
    );
  });

  it('throws AuthenticationError when session has expired', async () => {
    const { useCase, sessionService } = buildUseCase();
    (sessionService.validateSession as ReturnType<typeof vi.fn>).mockRejectedValue(
      new AuthenticationError('Session has expired'),
    );

    await expect(useCase.execute({ refreshToken: 'old-refresh-token' })).rejects.toThrow('Session has expired');
  });

  it('throws AuthenticationError when user no longer exists', async () => {
    const { useCase, userRepo } = buildUseCase();
    (userRepo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    await expect(useCase.execute({ refreshToken: 'old-refresh-token' })).rejects.toThrow(AuthenticationError);
  });

  it('prevents refresh token replay by re-validating the old token', async () => {
    const { useCase, sessionService } = buildUseCase();
    // Simulate replay: second call to validateSession fails
    let calls = 0;
    (sessionService.validateSession as ReturnType<typeof vi.fn>).mockImplementation(() => {
      calls++;
      if (calls > 1) {
        throw new AuthenticationError('Session not found');
      }
      return Promise.resolve(mockSession);
    });

    // First call succeeds, simulating a replayed token on second attempt would fail
    await useCase.execute({ refreshToken: 'old-refresh-token' });
    await expect(useCase.execute({ refreshToken: 'old-refresh-token' })).rejects.toThrow(AuthenticationError);
  });

  it('includes fresh RBAC payload (organizationIds + roles) in access token', async () => {
    const { useCase, jwtService } = buildUseCase();
    await useCase.execute({ refreshToken: 'old-refresh-token' });

    expect(jwtService.generateAccessToken).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationIds: ['org-id-1'],
        roles: ['OWNER'],
      }),
    );
  });
});
