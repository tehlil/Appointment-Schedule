// import { Queue, ConnectionOptions } from "bullmq";
// import { AppLogger } from "../logger/Logger";

// export class QueueService {
//   private static queues: Map<string, any> = new Map();

//   private static getConnectionConfig(): ConnectionOptions {
//     const host = process.env.REDIS_HOST || "localhost";
//     const port = parseInt(process.env.REDIS_PORT || "6379", 10);
//     const password = process.env.REDIS_PASSWORD || undefined;

//     return {
//       host,
//       port,
//       password
//     };
//   }

//   /**
//    * Retrieves or initializes a BullMQ queue.
//    */
//   public static getQueue<T = any>(queueName: string): Queue<T> {
//     if (this.queues.has(queueName)) {
//       return this.queues.get(queueName) as Queue<T>;
//     }

//     AppLogger.info(`Initializing BullMQ Queue: ${queueName}`);
//     const connection = this.getConnectionConfig();

//     const queue = new Queue(queueName, {
//       connection,
//       defaultJobOptions: {
//         attempts: 3,
//         backoff: {
//           type: "exponential",
//           delay: 1000
//         },
//         removeOnComplete: true,
//         removeOnFail: false
//       }
//     });

//     this.queues.set(queueName, queue);
//     return queue as any;
//   }

//   /**
//    * Adds a job to a queue.
//    */
//   public static async addJob<T = any>(
//     queueName: string,
//     jobName: string,
//     data: T,
//     delayMs?: number
//   ): Promise<void> {
//     try {
//       const queue = this.getQueue(queueName);
//       await queue.add(jobName, data, {
//         delay: delayMs
//       });
//       AppLogger.info(`Successfully added job ${jobName} to queue ${queueName}`, { jobName, queueName });
//     } catch (error) {
//       AppLogger.error(`Failed to add job ${jobName} to queue ${queueName}`, error, { jobName, queueName });
//       throw error;
//     }
//   }

//   /**
//    * Close all initialized queues.
//    */
//   public static async closeAll(): Promise<void> {
//     for (const [name, queue] of this.queues.entries()) {
//       await queue.close();
//       AppLogger.info(`Closed BullMQ Queue: ${name}`);
//     }
//     this.queues.clear();
//   }
// }

import { Queue } from "bullmq";
import { AppLogger } from "../logger/Logger";

export class QueueService {
  private static queues: Map<string, any> = new Map();

  private static getConnectionConfig() {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error("REDIS_URL environment variable is not set.");
    }

    return {
      url: redisUrl,
    };
  }

  public static getQueue<T = any>(queueName: string): Queue<T> {
    if (this.queues.has(queueName)) {
      return this.queues.get(queueName) as Queue<T>;
    }

    AppLogger.info(`Initializing BullMQ Queue: ${queueName}`);

    const queue = new Queue(queueName, {
      connection: this.getConnectionConfig(),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    });

    this.queues.set(queueName, queue);

    return queue as Queue<T>;
  }

  public static async addJob<T = any>(
    queueName: string,
    jobName: string,
    data: T,
    delayMs?: number,
  ): Promise<void> {
    try {
      const queue = this.getQueue(queueName);

      await queue.add(jobName, data, {
        delay: delayMs,
      });

      AppLogger.info(`Successfully added job ${jobName} to queue ${queueName}`);
    } catch (error) {
      AppLogger.error(
        `Failed to add job ${jobName} to queue ${queueName}`,
        error,
      );
      throw error;
    }
  }

  public static async closeAll(): Promise<void> {
    for (const [name, queue] of this.queues.entries()) {
      await queue.close();
      AppLogger.info(`Closed BullMQ Queue: ${name}`);
    }

    this.queues.clear();
  }
}
