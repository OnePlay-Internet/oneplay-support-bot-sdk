import type { EventHandler, EventMap, EventName } from "./types";

export class Emitter {
  private handlers = new Map<EventName, Set<(payload: never) => void>>();

  on<K extends EventName>(event: K, handler: EventHandler<K>): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    set.add(handler as (payload: never) => void);
    return () => {
      set.delete(handler as (payload: never) => void);
    };
  }

  emit<K extends EventName>(event: K, payload: EventMap[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of [...set]) {
      try {
        (handler as EventHandler<K>)(payload);
      } catch (error) {
        // A broken listener in the host app must not break the conversation.
        console.error(`[support-bot] '${event}' handler threw:`, error);
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}
