import { DomainEvent, IEventBus } from '@mdm-core/domain/events/domain-events';

type EventHandler<T = any> = (event: DomainEvent<T>) => void | Promise<void>;

export class InMemoryEventBus implements IEventBus {
  private handlers: Map<string, EventHandler[]> = new Map();

  publish<T>(event: DomainEvent<T>): void {
    const eventHandlers = this.handlers.get(event.eventType) || [];
    
    for (const handler of eventHandlers) {
      Promise.resolve(handler(event)).catch(error => {
        console.error(`Error in event handler for ${event.eventType}:`, error);
      });
    }
  }

  subscribe<T>(eventType: string, handler: EventHandler<T>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    
    this.handlers.get(eventType)!.push(handler);
  }

  clearHandlers(): void {
    this.handlers.clear();
  }
}
