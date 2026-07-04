"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShutdownService = void 0;
const database_1 = require("database");
class ShutdownService {
    isShuttingDown = false;
    register(onShutdownRequested, gracefulTimeoutMs = 10000) {
        const handleSignal = async (signal) => {
            if (this.isShuttingDown) {
                return;
            }
            this.isShuttingDown = true;
            try {
                // Trigger runtime shutdown callback
                const shutdownPromise = onShutdownRequested(gracefulTimeoutMs);
                // Enforce hard limit timeout
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error(`Graceful shutdown timed out after ${gracefulTimeoutMs}ms`)), gracefulTimeoutMs + 2000));
                await Promise.race([shutdownPromise, timeoutPromise]);
            }
            catch (err) {
                // Log error and exit anyway
            }
            finally {
                try {
                    await database_1.prisma.$disconnect();
                }
                catch (dbErr) {
                    // Ignore connection close errors during shutdown
                }
                process.exit(0);
            }
        };
        process.on('SIGTERM', () => handleSignal('SIGTERM'));
        process.on('SIGINT', () => handleSignal('SIGINT'));
    }
}
exports.ShutdownService = ShutdownService;
//# sourceMappingURL=shutdown.js.map