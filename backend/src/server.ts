import { app, prisma } from "./app";
import { RedisService } from "./infrastructure/cache/RedisService";
import { QueueService } from "./infrastructure/queue/QueueService";
import { AppLogger } from "./infrastructure/logger/Logger";
import { registerEventHandlers } from "./application/services/EventHandlers";

// Boot up BullMQ background workers
import "./infrastructure/queue/Workers";

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    AppLogger.info("Starting bootstrap process...");

    // 1. Connect to Redis (used for Cache and BullMQ)
    await RedisService.connect();

    // 2. Validate Prisma Database connection
    await prisma.$connect();
    AppLogger.info("Database connection established successfully via Prisma Client");

    // 3. Register Domain Event Handlers
    registerEventHandlers();

    // 4. Initialize background queues
    QueueService.getQueue("reminder-jobs");
    QueueService.getQueue("notification-jobs");
    QueueService.getQueue("calendar-sync-jobs");
    QueueService.getQueue("waitlist-promotion-jobs");

    // 4. Start Server
    const server = app.listen(PORT, () => {
      AppLogger.info(`Server is running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
    });

    // Handle Graceful Shutdown
    const shutdown = async (signal: string) => {
      AppLogger.info(`Received ${signal}. Starting graceful shutdown...`);
      
      // Stop listening to requests
      server.close(() => {
        AppLogger.info("HTTP server closed");
      });

      // Close background job queues
      await QueueService.closeAll();

      // Disconnect from Redis
      await RedisService.disconnect();

      // Close Prisma connection
      await prisma.$disconnect();
      AppLogger.info("Database connection closed");

      AppLogger.info("Shutdown completed. Exiting process.");
      process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

  } catch (error) {
    AppLogger.error("Fatal error during bootstrap", error);
    process.exit(1);
  }
}

bootstrap();
