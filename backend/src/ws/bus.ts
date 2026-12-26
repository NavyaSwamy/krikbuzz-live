/**
 * Event bus abstraction for match-room messages.
 *
 * The hub publishes every room event here and subscribes per matchId.
 * The current implementation is in-process (single Node instance).
 * To scale horizontally, swap `LocalBus` for a Redis Pub/Sub adapter
 * (e.g. `ioredis` subscribe/publish on channel `krikbuzz:match:<matchId>`)
 * without touching the hub or engine code.
 */

export interface BusMessage {
  matchId: string;
  type: string;
  seq?: number;
  data: unknown;
}

type Handler = (msg: BusMessage) => void;

class LocalBus {
  private handlers = new Map<string, Set<Handler>>();

  publish(msg: BusMessage) {
    const set = this.handlers.get(msg.matchId);
    if (!set) return;
    for (const handler of set) {
      try {
        handler(msg);
      } catch (error) {
        console.error("[bus] handler error:", error);
      }
    }
  }

  subscribe(matchId: string, handler: Handler): () => void {
    let set = this.handlers.get(matchId);
    if (!set) {
      set = new Set();
      this.handlers.set(matchId, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
      if (set && set.size === 0) this.handlers.delete(matchId);
    };
  }
}

const bus = new LocalBus();

export function publishEvent(matchId: string, type: string, data: unknown, seq?: number) {
  bus.publish({ matchId, type, data, seq });
}

export function subscribeMatch(matchId: string, handler: Handler): () => void {
  return bus.subscribe(matchId, handler);
}
