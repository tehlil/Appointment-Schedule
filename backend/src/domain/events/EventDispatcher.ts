import { IDomainEvent } from "./DomainEvent";

export interface IDomainEventHandler<T extends IDomainEvent = IDomainEvent> {
  handle(event: T): Promise<void>;
}

export class DomainEvents {
  private static handlersMap: Map<string, IDomainEventHandler[]> = new Map();

  /**
   * Register a handler for a specific event type.
   */
  public static register(eventName: string, handler: IDomainEventHandler): void {
    if (!this.handlersMap.has(eventName)) {
      this.handlersMap.set(eventName, []);
    }
    this.handlersMap.get(eventName)!.push(handler);
  }

  /**
   * Clear all registered handlers.
   */
  public static clearHandlers(): void {
    this.handlersMap.clear();
  }

  /**
   * Dispatch a domain event to all registered handlers.
   */
  public static async dispatch(event: IDomainEvent): Promise<void> {
    const eventName = event.eventName;
    const handlers = this.handlersMap.get(eventName) || [];
    
    // We execute handlers asynchronously in parallel or sequentially.
    // In production-grade systems, these can be processed in-memory or
    // published to a message queue like BullMQ for asynchronous durability.
    const promises = handlers.map(handler => 
      handler.handle(event).catch(error => {
        console.error(`Failed to handle domain event ${eventName} in ${handler.constructor.name}`, error);
      })
    );
    await Promise.all(promises);
  }
}
