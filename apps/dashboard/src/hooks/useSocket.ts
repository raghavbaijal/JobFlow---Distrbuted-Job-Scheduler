import { useEffect } from 'react';
import { useSocket } from '@/contexts/SocketContext';

/**
 * Subscribe to a named Socket.IO event for the lifetime of the component.
 * The handler is registered/unregistered automatically when the socket
 * connects or the component unmounts.
 *
 * @param event   - Socket.IO event name
 * @param handler - Callback invoked with the typed payload
 */
export function useSocketEvent<T>(event: string, handler: (data: T) => void): void {
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
    };
  }, [socket, event, handler]);
}
