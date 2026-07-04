import { prisma } from 'database';

export class ShutdownService {
  private isShuttingDown = false;

  public register(
    onShutdownRequested: (gracefulTimeoutMs: number) => Promise<void>,
    gracefulTimeoutMs = 10000,
  ): void {
    const handleSignal = async () => {
      if (this.isShuttingDown) {
        return;
      }
      this.isShuttingDown = true;

      try {
        // Trigger runtime shutdown callback
        const shutdownPromise = onShutdownRequested(gracefulTimeoutMs);

        // Enforce hard limit timeout
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Graceful shutdown timed out after ${gracefulTimeoutMs}ms`)), gracefulTimeoutMs + 2000),
        );

        await Promise.race([shutdownPromise, timeoutPromise]);
      } catch (err) {
        // Log error and exit anyway
      } finally {
        try {
          await prisma.$disconnect();
        } catch (dbErr) {
          // Ignore connection close errors during shutdown
        }
        process.exit(0);
      }
    };

    process.on('SIGTERM', () => handleSignal());
    process.on('SIGINT', () => handleSignal());
  }
}
