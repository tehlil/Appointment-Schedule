import { Notification, NotificationType } from "@prisma/client";
import { prisma } from "../../infrastructure/database/PrismaClient";
import { QueueService } from "../../infrastructure/queue/QueueService";
import { AppLogger } from "../../infrastructure/logger/Logger";

export class NotificationService {
  /**
   * Logs a notification in the database and pushes it to the BullMQ queue
   * for asynchronous delivery (SMS, Email, Push).
   */
  public static async createNotification(data: {
    userId: string;
    hospitalId: string;
    type: NotificationType;
    title: string;
    message: string;
  }): Promise<Notification> {
    AppLogger.info(`Logging notification for User: ${data.userId} (${data.type})`);

    // 1. Save record in database as PENDING
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        hospitalId: data.hospitalId,
        type: data.type,
        title: data.title,
        message: data.message,
        status: "PENDING"
      }
    });

    // 2. Queue in BullMQ
    try {
      await QueueService.addJob("notification-jobs", "send-notification", {
        notificationId: notification.id,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message
      });
    } catch (error) {
      AppLogger.error(`Failed to push notification ${notification.id} to BullMQ`, error);
      // We don't throw here to ensure the database record remains and can be retried by other aggregations
    }

    return notification;
  }
}
