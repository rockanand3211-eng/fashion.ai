import prisma from '../lib/prisma.js';

/** Returns the user's styling profile (from photo extraction), or null if none exists yet. */
export async function getUserProfile(userId) {
  return prisma.userProfile.findUnique({ where: { userId } });
}
