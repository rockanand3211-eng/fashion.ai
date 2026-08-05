import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma.js', () => ({
  default: {
    userProfile: {
      findUnique: vi.fn(),
    },
  },
}));

import prisma from '../lib/prisma.js';
import { getUserProfile } from '../services/userProfileService.js';

describe('getUserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('queries by userId', async () => {
    prisma.userProfile.findUnique.mockResolvedValue(null);

    await getUserProfile('user-1');

    expect(prisma.userProfile.findUnique).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
  });

  it('returns whatever Prisma resolves', async () => {
    const profile = { id: 'p1', userId: 'user-1', bodyShape: 'Hourglass' };
    prisma.userProfile.findUnique.mockResolvedValue(profile);

    const result = await getUserProfile('user-1');

    expect(result).toBe(profile);
  });
});
