export interface IDomainEvent {
  eventName: string;
  occurredOn: Date;
  hospitalId: string; // Multi-tenant context
  payload: any;
}

export type DomainEventClass = new (...args: any[]) => IDomainEvent;
