import { DomainEvents, IDomainEventHandler } from "../../domain/events/EventDispatcher";
import { AppointmentCreatedEvent, AppointmentUpdatedEvent, AppointmentCancelledEvent } from "../../domain/events/AppointmentEvents";
import { QueueUpdatedEvent } from "../../domain/events/QueueEvents";
import { NotificationService } from "./NotificationService";
import { QueueService as BullQueueService } from "../../infrastructure/queue/QueueService";
import { NotificationType, QueueEntryStatus } from "@prisma/client";
import { AppLogger } from "../../infrastructure/logger/Logger";

// 1. Appointment Created Handler
class AppointmentCreatedHandler implements IDomainEventHandler<AppointmentCreatedEvent> {
  public async handle(event: AppointmentCreatedEvent): Promise<void> {
    const { appointment } = event.payload;
    AppLogger.info(`DomainEvent: AppointmentCreated handler processing for ${appointment.id}`);

    // Trigger confirmation notification (In-app + Email)
    await NotificationService.createNotification({
      userId: appointment.patientId, // Will resolve inside NotificationJob / worker or here
      hospitalId: event.hospitalId,
      type: NotificationType.EMAIL,
      title: "Appointment Booking Confirmed",
      message: `Your appointment with Doctor ID ${appointment.doctorId} is booked for ${appointment.startTime.toISOString()}.`
    });

    // Queue Google/Outlook calendar synchronization
    await BullQueueService.addJob("calendar-sync-jobs", "sync-create", {
      appointmentId: appointment.id,
      hospitalId: event.hospitalId
    });
  }
}

// 2. Appointment Updated Handler
class AppointmentUpdatedHandler implements IDomainEventHandler<AppointmentUpdatedEvent> {
  public async handle(event: AppointmentUpdatedEvent): Promise<void> {
    const { appointment } = event.payload;
    AppLogger.info(`DomainEvent: AppointmentUpdated handler processing for ${appointment.id}`);

    // Queue calendar sync update
    await BullQueueService.addJob("calendar-sync-jobs", "sync-update", {
      appointmentId: appointment.id,
      hospitalId: event.hospitalId
    });
  }
}

// 3. Appointment Cancelled Handler
class AppointmentCancelledHandler implements IDomainEventHandler<AppointmentCancelledEvent> {
  public async handle(event: AppointmentCancelledEvent): Promise<void> {
    const { appointment, reason } = event.payload;
    AppLogger.info(`DomainEvent: AppointmentCancelled handler processing for ${appointment.id}`);

    // Trigger cancellation notification
    await NotificationService.createNotification({
      userId: appointment.patientId,
      hospitalId: event.hospitalId,
      type: NotificationType.EMAIL,
      title: "Appointment Cancelled",
      message: `Your appointment scheduled for ${appointment.startTime.toISOString()} was cancelled. Reason: ${reason || "Not specified"}.`
    });

    // Delete calendar event
    await BullQueueService.addJob("calendar-sync-jobs", "sync-delete", {
      appointmentId: appointment.id,
      hospitalId: event.hospitalId
    });

    // Queue waitlist promotion check!
    // Since an appointment slot became available, this triggers waitlist check immediately!
    await BullQueueService.addJob("waitlist-promotion-jobs", "promote-waitlist", {
      hospitalId: event.hospitalId,
      departmentId: appointment.departmentId,
      doctorId: appointment.doctorId,
      startTime: appointment.startTime,
      endTime: appointment.endTime
    });
  }
}

// 4. Queue Updated Handler
class QueueUpdatedHandler implements IDomainEventHandler<QueueUpdatedEvent> {
  public async handle(event: QueueUpdatedEvent): Promise<void> {
    const { changedEntryId, newStatus } = event.payload;
    AppLogger.info(`DomainEvent: QueueUpdated handler processing for Entry: ${changedEntryId}`);

    // If patient is being called, notify them immediately via SMS/In-App
    if (newStatus === QueueEntryStatus.CALLING) {
      await NotificationService.createNotification({
        userId: changedEntryId, // Will resolve patient userId in worker
        hospitalId: event.hospitalId,
        type: NotificationType.SMS,
        title: "Your Turn is Next",
        message: "It is now your turn! Please proceed to the consultation room."
      });
    }
  }
}

/**
 * Initializes and registers all application domain event handlers on startup.
 */
export function registerEventHandlers(): void {
  AppLogger.info("Registering Domain Event Handlers...");
  DomainEvents.register("AppointmentCreated", new AppointmentCreatedHandler());
  DomainEvents.register("AppointmentUpdated", new AppointmentUpdatedHandler());
  DomainEvents.register("AppointmentCancelled", new AppointmentCancelledHandler());
  DomainEvents.register("QueueUpdated", new QueueUpdatedHandler());
}
