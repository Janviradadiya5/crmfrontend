import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useQueryClient } from '@tanstack/react-query';

interface WebSocketMessage {
  type: string;
  data: unknown;
}

const BASE_RECONNECT_MS = 1_000;
const MAX_RECONNECT_MS  = 30_000;
const MAX_ATTEMPTS      = 10;

export function useWebSocket() {
  const wsRef          = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptRef     = useRef(0);
  const isMounted      = useRef(true);

  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const message = JSON.parse(event.data) as WebSocketMessage;
      if (message.type === 'notification') {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      }
      // Future message types can be handled here without console.log noise
    } catch {
      // Malformed WS frame — silently discard
    }
  }, [queryClient]);

  const connect = useCallback(() => {
    if (!accessToken || !isMounted.current) return;

    const envUrl = import.meta.env.VITE_WS_URL;
    let wsBase: string;
    if (envUrl) {
      wsBase = envUrl;
    } else if (import.meta.env.MODE === 'development') {
      wsBase = 'ws://localhost:8000/api/v1/ws/notifications';
    } else {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const apiPath = (import.meta.env.VITE_API_BASE_URL && (() => {
        try { return new URL(import.meta.env.VITE_API_BASE_URL, window.location.href).pathname; } catch { return '/api/v1'; }
      })()) || '/api/v1';
      wsBase = `${wsProtocol}://${window.location.host}${apiPath}/ws/notifications`;
    }

    const ws = new WebSocket(`${wsBase}?token=${accessToken}`);
    wsRef.current = ws;

    ws.onopen = () => {
      attemptRef.current = 0; // reset backoff on successful connection
    };

    ws.onmessage = handleMessage;

    ws.onerror = () => {
      // Error will be followed immediately by onclose — let onclose handle reconnect
    };

    ws.onclose = (event) => {
      if (!isMounted.current) return;
      // 1000 = normal close, 1001 = going away — don't reconnect
      if (event.code === 1000 || event.code === 1001) return;

      if (attemptRef.current >= MAX_ATTEMPTS) return; // give up after MAX_ATTEMPTS

      const delay = Math.min(
        BASE_RECONNECT_MS * 2 ** attemptRef.current,
        MAX_RECONNECT_MS
      );
      attemptRef.current += 1;

      reconnectTimer.current = setTimeout(() => {
        if (isMounted.current) connect();
      }, delay);
    };
  }, [accessToken, handleMessage]);

  useEffect(() => {
    isMounted.current = true;
    if (accessToken) {
      attemptRef.current = 0;
      connect();
    }

    return () => {
      isMounted.current = false;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null; // prevent reconnect on intentional teardown
        wsRef.current.close(1000, 'Component unmounted');
      }
    };
  }, [accessToken, connect]);

  return wsRef.current;
}
