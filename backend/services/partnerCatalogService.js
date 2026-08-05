import prisma from '../lib/prisma.js';

// A "missing piece" is a layering/accent/accessory item, not a core
// Top/Bottom/Footwear replacement — so only these categories are candidates
// for the gap-fill recommendation.
const GAP_FILL_CATEGORIES = ['Outerwear', 'Accessory'];

export async function getPartnerProductCandidates() {
  return prisma.partnerProduct.findMany({
    where: { category: { in: GAP_FILL_CATEGORIES } },
    orderBy: { createdAt: 'desc' },
  });
}
