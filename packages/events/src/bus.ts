import { IDomainEvent } from './events.js';

export interface IEventBus {
  /**
   * Publishes a domain event to the event stream.
   * @param event The domain event to publish
   */
  publish(event: IDomainEvent): Promise<void>;

  /**
   * Subscribes a handler to a specific event name.
   * @param eventName The target event name
   * @param handler Async handler function invoked with the event
   */
  subscribe(eventName: string, handler: (event: IDomainEvent) => Promise<void>): void;

  /**
   * Unsubscribes a handler from an event name.
   * @param eventName The target event name
   * @param handler The handler function to remove
   */
  unsubscribe(eventName: string, handler: (event: IDomainEvent) => Promise<void>): void;
}
