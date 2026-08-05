import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma.js', () => ({
  default: {
    partnerProduct: {
      findMany: vi.fn(),
    },
  },
}));

import prisma from '../lib/prisma.js';
import { getPartnerProductCandidates } from '../services/partnerCatalogService.js';

describe('getPartnerProductCandidates', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('queries only Outerwear/Accessory partner products, newest first', async () => {
    prisma.partnerProduct.findMany.mockResolvedValue([]);

    await getPartnerProductCandidates();

    expect(prisma.partnerProduct.findMany).toHaveBeenCalledWith({
      where: { category: { in: ['Outerwear', 'Accessory'] } },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('returns whatever Prisma resolves', async () => {
    const products = [{ id: 'p1', category: 'Outerwear' }];
    prisma.partnerProduct.findMany.mockResolvedValue(products);

    const result = await getPartnerProductCandidates();

    expect(result).toBe(products);
  });
});
