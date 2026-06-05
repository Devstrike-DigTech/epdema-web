'use client';

import { useEffect, useRef } from 'react';
import {
  connectRealtime,
  type EventChangedPayload,
  type SegmentChangedPayload,
} from './realtime';

interface UseRealtimeArgs {
  /** Event to subscribe to. Pass undefined to skip (e.g. before route params resolve). */
  eventId: string | undefined;
  /** Called whenever any segment in this event changes (proposals, objections, locks). */
  onSegmentChanged?: (payload: SegmentChangedPayload) => void;
  /** Called whenever event-level state changes (members joined / left, invitations sent). */
  onEventChanged?: (payload: EventChangedPayload) => void;
}

const DEBUG = process.env.NODE_ENV !== 'production';

/**
 * Subscribe to realtime updates for a planning room.
 *
 * Behaviour:
 *  - Opens one socket per mount; closes it on unmount.
 *  - Joins `room:<eventId>` on every `connect` (incl. reconnects). If the
 *    socket is already connected when this effect runs (StrictMode remount
 *    or fast LAN), we also join inline so we never miss the room.
 *  - Calls `onSegmentChanged` for every server broadcast.
 *  - Dedups by `_id` so a reconnect that replays buffered events doesn't
 *    fire the handler twice.
 *  - Reads the room:join ack and logs failures in dev.
 *
 * The callback is read via a ref so it can change every render without
 * tearing down the socket.
 */
export function useRealtime({
  eventId,
  onSegmentChanged,
  onEventChanged,
}: UseRealtimeArgs): void {
  const segmentHandlerRef = useRef(onSegmentChanged);
  const eventHandlerRef = useRef(onEventChanged);
  segmentHandlerRef.current = onSegmentChanged;
  eventHandlerRef.current = onEventChanged;

  useEffect(() => {
    if (!eventId) return;

    const socket = connectRealtime();
    const seen = new Set<string>();

    function dedupAndFire<P extends { _id: string }>(
      payload: P,
      handler: ((p: P) => void) | undefined,
    ) {
      if (!handler) return;
      if (seen.has(payload._id)) return;
      seen.add(payload._id);
      if (seen.size > 200) {
        const first = seen.values().next().value;
        if (first) seen.delete(first);
      }
      handler(payload);
    }

    function joinRoom() {
      socket.emit(
        'room:join',
        { eventId },
        (response: { ok: boolean; reason?: string } | undefined) => {
          if (DEBUG) {
            // eslint-disable-next-line no-console
            console.log('[realtime] room:join ack', { eventId, response });
          }
          if (response && !response.ok) {
            // eslint-disable-next-line no-console
            console.warn('[realtime] room:join rejected:', response.reason);
          }
        },
      );
    }

    const onConnect = () => {
      if (DEBUG) console.log('[realtime] connected', { id: socket.id });
      joinRoom();
    };

    const onDisconnect = (reason: string) => {
      if (DEBUG) console.log('[realtime] disconnected', { reason });
    };

    const onConnectError = (err: Error) => {
      // eslint-disable-next-line no-console
      console.warn('[realtime] connect_error:', err.message);
    };

    const onSegment = (payload: SegmentChangedPayload) => {
      if (DEBUG) console.log('[realtime] segment.changed', payload);
      dedupAndFire(payload, segmentHandlerRef.current);
    };

    const onEvent = (payload: EventChangedPayload) => {
      if (DEBUG) console.log('[realtime] event.changed', payload);
      dedupAndFire(payload, eventHandlerRef.current);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('segment.changed', onSegment);
    socket.on('event.changed', onEvent);

    // Race-safe: if socket already connected by the time this effect runs
    // (StrictMode remount, fast localhost, etc.), the `connect` listener
    // we just attached will never fire — so join now too.
    if (socket.connected) {
      if (DEBUG) console.log('[realtime] socket already connected on mount');
      joinRoom();
    }

    return () => {
      try {
        socket.emit('room:leave', { eventId });
      } catch {
        /* socket might be already closed; ignore */
      }
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('segment.changed', onSegment);
      socket.off('event.changed', onEvent);
      socket.disconnect();
    };
  }, [eventId]);
}
