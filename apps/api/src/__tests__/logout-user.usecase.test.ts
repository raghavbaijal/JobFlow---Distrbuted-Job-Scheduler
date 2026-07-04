import { describe, it, expect, vi } from 'vitest';
import { LogoutUserUseCase } from '../usecases/auth/logout-user.usecase.js';
import type { SessionService } from '../services/session.service.js';

// ─── Factory ───────────────────────────────────────────────────────────────

function buildUseCase() {
  const sessionService = {
    revokeSession: vi.fn().mockResolvedValue(undefined),
    revokeAllSessions: vi.fn().mockResolvedValue(undefined),
  } as unknown as SessionService;

  const useCase = new LogoutUserUseCase(sessionService);
  return { useCase, sessionService };
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('LogoutUserUseCase', () => {
  describe('execute() — single device logout', () => {
    it('revokes the session by refresh token', async () => {
      const { useCase, sessionService } = buildUseCase();
      await useCase.execute({ refreshToken: 'some-refresh-token' });

      expect(sessionService.revokeSession).toHaveBeenCalledOnce();
      expect(sessionService.revokeSession).toHaveBeenCalledWith('some-refresh-token');
    });

    it('resolves void without error on successful revocation', async () => {
      const { useCase } = buildUseCase();
      await expect(useCase.execute({ refreshToken: 'some-refresh-token' })).resolves.toBeUndefined();
    });

    it('propagates errors from sessionService.revokeSession', async () => {
      const { useCase, sessionService } = buildUseCase();
      (sessionService.revokeSession as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Database connection lost'),
      );

      await expect(useCase.execute({ refreshToken: 'token' })).rejects.toThrow('Database connection lost');
    });

    it('is idempotent — revoking an already-revoked token does not throw', async () => {
      const { useCase, sessionService } = buildUseCase();
      // Session service is tolerant of double-revoke
      (sessionService.revokeSession as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);

      await expect(useCase.execute({ refreshToken: 'already-revoked' })).resolves.toBeUndefined();
    });
  });

  describe('logoutAll() — all-device logout', () => {
    it('revokes all sessions for a user by userId', async () => {
      const { useCase, sessionService } = buildUseCase();
      await useCase.logoutAll({ userId: 'user-id-1' });

      expect(sessionService.revokeAllSessions).toHaveBeenCalledOnce();
      expect(sessionService.revokeAllSessions).toHaveBeenCalledWith('user-id-1');
    });

    it('resolves void without error', async () => {
      const { useCase } = buildUseCase();
      await expect(useCase.logoutAll({ userId: 'user-id-1' })).resolves.toBeUndefined();
    });

    it('propagates infrastructure errors from revokeAllSessions', async () => {
      const { useCase, sessionService } = buildUseCase();
      (sessionService.revokeAllSessions as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Timeout'),
      );

      await expect(useCase.logoutAll({ userId: 'user-id-1' })).rejects.toThrow('Timeout');
    });
  });
});
