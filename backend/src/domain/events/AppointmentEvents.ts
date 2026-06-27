import { IDomainEvent } from "./DomainEvent";
import { Appointment } from "@prisma/client";

export class AppointmentCreatedEvent implements IDomainEvent {
  public readonly eventName = "AppointmentCreated";
  public readonly occurredOn = new Date();
  public readonly hospitalId: string;
  public readonly payload: { appointment: Appointment };

  constructor(hospitalId: string, appointment: Appointment) {
    this.hospitalId = hospitalId;
    this.payload = { appointment };
  }
}

export class AppointmentUpdatedEvent implements IDomainEvent {
  public readonly eventName = "AppointmentUpdated";
  public readonly occurredOn = new Date();
  public readonly hospitalId: string;
  public readonly payload: { appointment: Appointment };

  constructor(hospitalId: string, appointment: Appointment) {
    this.hospitalId = hospitalId;
    this.payload = { appointment };
  }
}

export class AppointmentCancelledEvent implements IDomainEvent {
  public readonly eventName = "AppointmentCancelled";
  public readonly occurredOn = new Date();
  public readonly hospitalId: string;
  public readonly payload: { appointment: Appointment; cancelledByUserId: string; reason?: string };

  constructor(hospitalId: string, appointment: Appointment, cancelledByUserId: string, reason?: string) {
    this.hospitalId = hospitalId;
    this.payload = { appointment, cancelledByUserId, reason };
  }
}
