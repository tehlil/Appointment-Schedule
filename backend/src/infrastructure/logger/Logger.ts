import pino from "pino";

const isDev = process.env.NODE_ENV !== "production";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport: isDev
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "SYS:standard",
          ignore: "pid,hostname"
        }
      }
    : undefined,
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    }
  },
  timestamp: pino.stdTimeFunctions.isoTime
});

// Structured logs wrapper to standardize audit and application logging formats
export class AppLogger {
  public static info(message: string, context?: Record<string, any>): void {
    logger.info(context || {}, message);
  }

  public static warn(message: string, context?: Record<string, any>): void {
    logger.warn(context || {}, message);
  }

  public static error(message: string, error?: Error | unknown, context?: Record<string, any>): void {
    const errorDetails = error instanceof Error 
      ? { message: error.message, stack: error.stack }
      : { rawError: error };

    logger.error(
      {
        ...context,
        error: errorDetails
      },
      message
    );
  }

  public static debug(message: string, context?: Record<string, any>): void {
    logger.debug(context || {}, message);
  }
}
