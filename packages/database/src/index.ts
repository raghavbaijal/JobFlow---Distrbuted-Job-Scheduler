import { PrismaClient } from '@prisma/client';

declare global {
  // Prevent multiple instantiations of Prisma Client in development hot-reloads
  // eslint-disable-next-line no-var
  var prismaSingleton: PrismaClient | undefined;
}

export const prisma =
  global.prismaSingleton ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.prismaSingleton = prisma;
}

/**
 * Checks connectivity to the database instance.
 * @returns true if connection is active, false otherwise
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (err) {
    return false;
  }
}
