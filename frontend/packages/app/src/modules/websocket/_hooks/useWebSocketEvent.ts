import { useEffect, useRef } from 'react';
import { subscribe } from '../_utils/websocketSubscriptions';
import type { WebSocketEventHandler } from '../_utils/websocketSubscriptions';

export function useWebSocketEvent(
  eventName: string | undefined,
  handler: WebSocketEventHandler,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const unsubscribe = subscribe(eventName, (data: unknown) => {
      handlerRef.current(data);
    });
    return unsubscribe;
  }, [eventName]);
}
