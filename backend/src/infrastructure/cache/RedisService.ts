// import { createClient, RedisClientType } from "redis";
// import { AppLogger } from "../logger/Logger";

// export class RedisService {
//   private static client: RedisClientType | null = null;

//   public static async connect(): Promise<RedisClientType> {
//     if (this.client) {
//       return this.client;
//     }

//     const host = process.env.REDIS_HOST || "localhost";
//     const port = process.env.REDIS_PORT || "6379";
//     const password = process.env.REDIS_PASSWORD || "";
//     const passwordConfig = password ? `:${password}@` : "";
//     const redisUrl = `redis://${passwordConfig}${host}:${port}`;

//     const redisUrl = process.env.REDIS_URL!;

//     this.client = createClient({
//       url: redisUrl,
//     });

//     this.client = createClient({
//       url: redisUrl,
//     });

//     this.client.on("error", (err) => {
//       AppLogger.error("Redis client encountered connection error", err);
//     });

//     this.client.on("connect", () => {
//       AppLogger.info("Redis client connected successfully", { host, port });
//     });

//     await this.client.connect();
//     return this.client;
//   }

//   public static getClient(): RedisClientType {
//     if (!this.client) {
//       throw new Error(
//         "Redis client not initialized. Call RedisService.connect() first.",
//       );
//     }
//     return this.client;
//   }

//   public static async disconnect(): Promise<void> {
//     if (this.client) {
//       await this.client.disconnect();
//       this.client = null;
//       AppLogger.info("Redis client disconnected");
//     }
//   }

//   public static async set(
//     key: string,
//     value: string,
//     ttlSeconds?: number,
//   ): Promise<void> {
//     const client = this.getClient();
//     if (ttlSeconds) {
//       await client.set(key, value, {
//         EX: ttlSeconds,
//       });
//     } else {
//       await client.set(key, value);
//     }
//   }

//   public static async get(key: string): Promise<string | null> {
//     const client = this.getClient();
//     return await client.get(key);
//   }

//   public static async delete(key: string): Promise<number> {
//     const client = this.getClient();
//     return await client.del(key);
//   }
// }

import { createClient, RedisClientType } from "redis";
import { AppLogger } from "../logger/Logger";

export class RedisService {
  private static client: RedisClientType | null = null;

  public static async connect(): Promise<RedisClientType> {
    if (this.client) {
      return this.client;
    }

    // Read Redis URL from environment variables
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error("REDIS_URL environment variable is not set.");
    }

    this.client = createClient({
      url: redisUrl,
    });

    this.client.on("error", (err) => {
      AppLogger.error("Redis client encountered connection error", err);
    });

    this.client.on("connect", () => {
      AppLogger.info("Redis client connected successfully");
    });

    await this.client.connect();

    return this.client;
  }

  public static getClient(): RedisClientType {
    if (!this.client) {
      throw new Error(
        "Redis client not initialized. Call RedisService.connect() first.",
      );
    }

    return this.client;
  }

  public static async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
      AppLogger.info("Redis client disconnected");
    }
  }

  public static async set(
    key: string,
    value: string,
    ttlSeconds?: number,
  ): Promise<void> {
    const client = this.getClient();

    if (ttlSeconds) {
      await client.set(key, value, {
        EX: ttlSeconds,
      });
    } else {
      await client.set(key, value);
    }
  }

  public static async get(key: string): Promise<string | null> {
    return await this.getClient().get(key);
  }

  public static async delete(key: string): Promise<number> {
    return await this.getClient().del(key);
  }
}
