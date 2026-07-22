import { Worker, Job } from "bullmq";
import { prisma } from "../database/PrismaClient";
import { AppLogger } from "../logger/Logger";
import {
  NotificationType,
  AppointmentStatus,
  WaitlistStatus,
  AppointmentType,
} from "@prisma/client";
import { DomainEvents } from "../../domain/events/EventDispatcher";
import { AppointmentCreatedEvent } from "../../domain/events/AppointmentEvents";

// const redisConfig = {
//   host: process.env.REDIS_HOST || "localhost",
//   port: parseInt(process.env.REDIS_PORT || "6379", 10),
//   password: process.env.REDIS_PASSWORD || undefined
// };

const redisConfig = {
  url: process.env.REDIS_URL!,
};

// 1. Notification Worker
export const notificationWorker = new Worker(
  "notification-jobs",
  async (job: Job) => {
    const { notificationId, type, title, message } = job.data;
    AppLogger.info(
      `Processing Notification Job ${job.id} for Notification ${notificationId}`,
    );

    try {
      // Fetch notification record from DB (to resolve patient/user IDs if needed)
      const notification = await prisma.notification.findUnique({
        where: { id: notificationId },
      });

      if (!notification) {
        throw new Error(`Notification ${notificationId} not found in database`);
      }

      // Simulate sending notifications via SMS or Email gateway stubs
      if (type === NotificationType.EMAIL) {
        AppLogger.info(
          `[SMTP Mock Server] Sending email to User: ${notification.userId}`,
        );
        AppLogger.info(`Subject: ${title} | Body: ${message}`);
      } else if (type === NotificationType.SMS) {
        AppLogger.info(
          `[SMS Mock Gateway] Sending text to User: ${notification.userId}`,
        );
        AppLogger.info(`Message: ${message}`);
      }

      // Update status to SENT
      await prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: "SENT",
          sentAt: new Date(),
        },
      });

      AppLogger.info(`Successfully dispatched notification ${notificationId}`);
    } catch (error: any) {
      AppLogger.error(
        `Failed to dispatch notification ${notificationId}`,
        error,
      );

      // Update status to FAILED in DB
      await prisma.notification.update({
        where: { id: notificationId },
        data: { status: "FAILED" },
      });

      throw error; // Let BullMQ handle job retries
    }
  },
  { connection: redisConfig },
);

// 2. Calendar Sync Worker
export const calendarSyncWorker = new Worker(
  "calendar-sync-jobs",
  async (job: Job) => {
    const { appointmentId, hospitalId } = job.data;
    AppLogger.info(
      `Processing Calendar Sync Job ${job.id} for Appointment ${appointmentId}`,
    );

    try {
      // Simulate external Google/Outlook calendar calls
      AppLogger.info(
        `[Calendar Provider Mock] Syncing calendar event for Appointment ${appointmentId} under Hospital ${hospitalId}`,
      );
      // Mark mock success
    } catch (error) {
      AppLogger.error(
        `Failed to sync calendar for Appointment ${appointmentId}`,
        error,
      );
      throw error;
    }
  },
  { connection: redisConfig },
);

// 3. Waitlist Promotion Worker
export const waitlistPromotionWorker = new Worker(
  "waitlist-promotion-jobs",
  async (job: Job) => {
    const { hospitalId, departmentId, doctorId, startTime, endTime } = job.data;
    AppLogger.info(
      `Processing Waitlist Promotion Job ${job.id} for Slot: ${startTime} - ${endTime}`,
    );

    try {
      // Find pending waitlist entries for this department/doctor
      const waitlist = await prisma.waitlistEntry.findMany({
        where: {
          hospitalId,
          departmentId,
          doctorId: doctorId || undefined,
          status: WaitlistStatus.PENDING,
          deletedAt: null,
        },
        orderBy: [
          { priority: "desc" }, // Higher numbers = higher priority
          { createdAt: "asc" }, // Earliest checkin first
        ],
      });

      if (waitlist.length === 0) {
        AppLogger.info(`No waitlisted patients found matching slot criteria.`);
        return;
      }

      // Check if slot falls within patient preferences
      const slotStart = new Date(startTime);
      const slotEnd = new Date(endTime);

      const candidate = waitlist.find((entry) => {
        // Preferred time bounds (patient can choose a broad window)
        return (
          slotStart >= entry.preferredStartTime &&
          slotEnd <= entry.preferredEndTime
        );
      });

      if (!candidate) {
        AppLogger.info(
          `No waitlisted candidates found whose preferences overlap the freed slot window.`,
        );
        return;
      }

      AppLogger.info(
        `Promoting waitlisted Patient ${candidate.patientId} to the open slot`,
      );

      // Execute promotion in transaction
      await prisma.$transaction(async (tx) => {
        // 1. Mark waitlist entry as PROMOTED
        await tx.waitlistEntry.update({
          where: { id: candidate.id },
          data: { status: WaitlistStatus.PROMOTED },
        });

        // 2. Pre-book the slot as PENDING (holds it for them)
        const appt = await tx.appointment.create({
          data: {
            hospitalId,
            departmentId,
            patientId: candidate.patientId,
            doctorId: doctorId || candidate.doctorId!, // Fallback to candidate's doctor preference
            startTime: slotStart,
            endTime: slotEnd,
            status: AppointmentStatus.PENDING,
            type: AppointmentType.IN_PERSON,
            notes: "Automatically promoted from the waitlist.",
            version: 1,
          },
        });

        // 3. Dispatch AppointmentCreatedEvent (will notify them of promotion)
        await DomainEvents.dispatch(
          new AppointmentCreatedEvent(hospitalId, appt),
        );
      });

      AppLogger.info(
        `Successfully promoted patient ${candidate.patientId} from waitlist`,
      );
    } catch (error) {
      AppLogger.error("Failed to execute waitlist promotion check", error);
      throw error;
    }
  },
  { connection: redisConfig },
);

// Worker error listeners
const registerListeners = (worker: Worker) => {
  worker.on("failed", (job, err) => {
    AppLogger.error(
      `BullMQ Job ${job?.id} failed on queue ${worker.name}`,
      err,
    );
  });
  worker.on("completed", (job) => {
    AppLogger.debug(
      `BullMQ Job ${job.id} completed successfully on queue ${worker.name}`,
    );
  });
};

registerListeners(notificationWorker);
registerListeners(calendarSyncWorker);
registerListeners(waitlistPromotionWorker);
