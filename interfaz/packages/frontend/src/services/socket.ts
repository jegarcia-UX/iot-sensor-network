import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000
    });

    socket.on('connect', () => {
      console.log('⚡ WebSockets conectado al servidor backend IoT');
    });

    socket.on('disconnect', () => {
      console.log('🔌 WebSockets desconectado');
    });
  }
  return socket;
}
