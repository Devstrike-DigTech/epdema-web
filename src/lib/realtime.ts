import { io, Socket } from 'socket.io-client';

/**
 * Server-side event payloads. Keep in sync with `RealtimeGateway` in the API.
 */
export interface SegmentChangedPayload {
  eventId: string;
  segmentId: string;
  _id: string; // server-generated UUID — clients can dedup on reconnect replays
  ts: number;
}

export interface EventChangedPayload {
  eventId: string;
  _id: string;
  ts: number;
}

export interface RealtimeEvents {
  'segment.changed': (payload: SegmentChangedPayload) => void;
  'event.changed': (payload: EventChangedPayload) => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * Open a fresh Socket.IO connection. Cookies travel because we set
 * `withCredentials: true` and the API allows them via CORS.
 *
 * Each caller owns the socket and should call `.disconnect()` on cleanup.
 * `path: '/realtime'` matches the gateway in api/src/realtime/realtime.gateway.ts.
 */
export function connectRealtime(): Socket {
  return io(API_URL, {
    path: '/realtime',
    withCredentials: true,
    transports: ['websocket', 'polling'],
    // Reconnect with backoff up to 30s.
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 30_000,
  });
}
