import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { bootstrap } from './bootstrap.js';
import { env } from './config/env.js';
import { logger } from 'logger';
import { prisma } from 'database';

/**
 * Initializes and starts the HTTP server.
 */
async function startServer() {
  logger.info('Initializing API Gateway bootstrap sequence...');

  const container = bootstrap();
  const app = createApp(container);
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.cors.origin,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    logger.info(`Dashboard socket connected: ${socket.id}`);
    socket.on('disconnect', () => {
      logger.info(`Dashboard socket disconnected: ${socket.id}`);
    });
  });

  app.set('io', io);

  let lastPollTime = new Date();
  setInterval(async () => {
    try {
      const recentJobs = await prisma.job.findMany({
        where: {
          updatedAt: {
            gt: lastPollTime,
          },
        },
        select: {
          id: true,
          status: true,
          updatedAt: true,
        },
      });

      if (recentJobs.length > 0) {
        lastPollTime = new Date(Math.max(...recentJobs.map(j => j.updatedAt.getTime())));
        for (const job of recentJobs) {
          if (job.status === 'COMPLETED') {
            io.emit('job:completed', { jobId: job.id, status: 'job:completed' });
          } else if (job.status === 'FAILED') {
            const lastExecution = await prisma.jobExecution.findFirst({
              where: { jobId: job.id },
              orderBy: { createdAt: 'desc' },
            });
            io.emit('job:failed', { jobId: job.id, status: 'job:failed', error: lastExecution?.error ?? 'Unknown error' });
          } else if (job.status === 'RUNNING' || job.status === 'CLAIMED') {
            io.emit('job:claimed', { jobId: job.id, status: 'job:claimed' });
          }
        }
      }
    } catch (err) {
      // Ignore
    }
  }, 2000);

  server.listen(env.port, () => {
    logger.info(`🚀 API Server running on port ${env.port} [ENV: ${env.nodeEnv}]`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal} signal. Initiating graceful shutdown...`);

    server.close(async () => {
      logger.info('HTTP server stopped. Cleaning database connections...');
      try {
        await prisma.$disconnect();
        logger.info('Prisma client disconnected successfully.');
        process.exit(0);
      } catch (err: unknown) {
        logger.error({
          msg: 'Error disconnecting database client during shutdown',
          error: err instanceof Error ? err.message : String(err),
        });
        process.exit(1);
      }
    });

    // Enforce hard exit after 10s if graceful shutdown hangs
    setTimeout(() => {
      logger.error('Graceful shutdown timeout exceeded. Enforcing hard exit.');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason, promise) => {
    logger.fatal({
      msg: 'Unhandled Promise Rejection detected',
      promise,
      reason: reason instanceof Error ? { message: reason.message, stack: reason.stack } : reason,
    });
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({
      msg: 'Uncaught Exception detected',
      error: { message: error.message, stack: error.stack },
    });
    process.exit(1);
  });
}

startServer().catch((err) => {
  logger.fatal({
    msg: 'Critical server startup failure',
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
