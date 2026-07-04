import { describe, it, expect, vi } from 'vitest';
import { GetCurrentUserUseCase, type CurrentUserMembership } from '../usecases/auth/get-current-user.usecase.js';
import { AuthenticationError } from '../utils/errors.js';
import type { IUserRepository } from '../repositories/user.repository.js';
import type { IMembershipRepository } from '../repositories/membership.repository.js';

// ─── Fixtures ──────────────────────────────────────────────────────────────

const mockUser = {
  id: 'user-id-1',
  email: 'jane@example.com',
  passwordHash: 'hash',
  firstName: 'Jane',
  lastName: 'Doe',
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
  deletedAt: null,
};

const mockOrg = {
  id: 'org-id-1',
  name: "Jane's Workspace",
  slug: 'janes-workspace',
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01'),
  deletedAt: null,
};

const mockMemberships = [
  {
    id: 'm-1',
    organizationId: 'org-id-1',
    userId: 'user-id-1',
    role: 'OWNER',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    organization: mockOrg,
  },
];

// ─── Factory ───────────────────────────────────────────────────────────────

function buildUseCase(overrides: {
  user?: typeof mockUser | null;
  memberships?: typeof mockMemberships;
} = {}) {
  const userRepo = {
    findById: vi.fn().mockResolvedValue(overrides.user !== undefined ? overrides.user : mockUser),
    findByEmail: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  } as unknown as IUserRepository;

  const membershipRepo = {
    findAllByUserId: vi.fn().mockResolvedValue(
      overrides.memberships !== undefined ? overrides.memberships : mockMemberships,
    ),
    create: vi.fn(),
    findByUserAndOrg: vi.fn(),
  } as unknown as IMembershipRepository;

  const useCase = new GetCurrentUserUseCase(userRepo, membershipRepo);
  return { useCase, userRepo, membershipRepo };
}

// ─── Tests ─────────────────────────────────────────────────────────────────

describe('GetCurrentUserUseCase', () => {
  it('returns a hydrated CurrentUser DTO for a valid userId', async () => {
    const { useCase } = buildUseCase();
    const result = await useCase.execute({ userId: 'user-id-1' });

    expect(result.id).toBe('user-id-1');
    expect(result.email).toBe('jane@example.com');
    expect(result.firstName).toBe('Jane');
    expect(result.lastName).toBe('Doe');
  });

  it('includes all memberships with organisation details', async () => {
    const { useCase } = buildUseCase();
    const result = await useCase.execute({ userId: 'user-id-1' });

    expect(result.memberships).toHaveLength(1);
    expect(result.memberships[0].organizationId).toBe('org-id-1');
    expect(result.memberships[0].organizationName).toBe("Jane's Workspace");
    expect(result.memberships[0].organizationSlug).toBe('janes-workspace');
    expect(result.memberships[0].role).toBe('OWNER');
  });

  it('does NOT expose passwordHash in the result', async () => {
    const { useCase } = buildUseCase();
    const result = await useCase.execute({ userId: 'user-id-1' });

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('deletedAt');
    expect(result).not.toHaveProperty('updatedAt');
  });

  it('returns an empty memberships array for a user with no organisation', async () => {
    const { useCase } = buildUseCase({ memberships: [] });
    const result = await useCase.execute({ userId: 'user-id-1' });

    expect(result.memberships).toEqual([]);
  });

  it('throws AuthenticationError when user is not found', async () => {
    const { useCase } = buildUseCase({ user: null });

    await expect(useCase.execute({ userId: 'ghost-user' })).rejects.toThrow(AuthenticationError);
    await expect(useCase.execute({ userId: 'ghost-user' })).rejects.toThrow(
      'User not found or session is no longer valid',
    );
  });

  it('calls findById with the correct userId', async () => {
    const { useCase, userRepo } = buildUseCase();
    await useCase.execute({ userId: 'user-id-1' });

    expect(userRepo.findById).toHaveBeenCalledWith('user-id-1');
  });

  it('calls findAllByUserId with the correct userId', async () => {
    const { useCase, membershipRepo } = buildUseCase();
    await useCase.execute({ userId: 'user-id-1' });

    expect(membershipRepo.findAllByUserId).toHaveBeenCalledWith('user-id-1');
  });

  it('handles multiple memberships across different organizations', async () => {
    const secondOrg = { ...mockOrg, id: 'org-id-2', name: 'Beta Corp', slug: 'beta-corp' };
    const multiMemberships = [
      ...mockMemberships,
      { ...mockMemberships[0], id: 'm-2', organizationId: 'org-id-2', role: 'MEMBER', organization: secondOrg },
    ];

    const { useCase } = buildUseCase({ memberships: multiMemberships });
    const result = await useCase.execute({ userId: 'user-id-1' });

    expect(result.memberships).toHaveLength(2);
    expect(result.memberships.map((m: CurrentUserMembership) => m.organizationId)).toContain('org-id-2');
  });
});
