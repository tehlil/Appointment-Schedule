import { IDomainEvent } from "./DomainEvent";
import { Queue } from "@prisma/client";

export class QueueUpdatedEvent implements IDomainEvent {
  public readonly eventName = "QueueUpdated";
  public readonly occurredOn = new Date();
  public readonly hospitalId: string;
  public readonly payload: { queue: Queue; changedEntryId: string; newStatus?: string };

  constructor(hospitalId: string, queue: Queue, changedEntryId: string, newStatus?: string) {
    this.hospitalId = hospitalId;
    this.payload = { queue, changedEntryId, newStatus };
  }
}
