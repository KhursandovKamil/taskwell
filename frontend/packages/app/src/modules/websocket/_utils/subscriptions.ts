export type WebSocketEventHandler = (data: unknown) => void;

const namedSubscribers = new Map<string, Set<WebSocketEventHandler>>();
const globalSubscribers = new Set<WebSocketEventHandler>();

export function subscribe(
  eventName: string | undefined,
  handler: WebSocketEventHandler,
): () => void {
  if (eventName === undefined) {
    globalSubscribers.add(handler);

    return () => {
      globalSubscribers.delete(handler);
    };
  }

  let handlers = namedSubscribers.get(eventName);

  if (!handlers) {
    handlers = new Set();
    namedSubscribers.set(eventName, handlers);
  }

  handlers.add(handler);

  return () => {
    handlers.delete(handler);

    if (handlers.size === 0) {
      namedSubscribers.delete(eventName);
    }
  };
}

export function notify(eventName: string | undefined, data: unknown): void {
  if (eventName !== undefined) {
    const handlers = namedSubscribers.get(eventName);

    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(data);
        } catch (e) {
          console.error('subscriptions: notify 1 > error', e);
        }
      }
    }
  }

  for (const handler of globalSubscribers) {
    try {
      handler(data);
    } catch (e) {
      console.error('subscriptions: notify 2 > error', e);
    }
  }
}
