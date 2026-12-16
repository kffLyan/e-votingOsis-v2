"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminGetDashboard,
  ApiError,
  apiErrorMessage,
  type AdminDashboard,
} from "@/lib/api";
import { useAdmin } from "./AdminContext";

interface DashboardState {
  data: AdminDashboard | null;
  loading: boolean;
  error: string | null;
  live: boolean;
  refresh: () => void;
}

const POLL_INTERVAL_MS = 5000;
const INITIAL_RECONNECT_MS = 5000;
const MAX_RECONNECT_MS = 30000;

export function useAdminDashboard(): DashboardState {
  const { authReady, isAuthenticated, handleAuthError } = useAdmin();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const authErrorRef = useRef(handleAuthError);

  useEffect(() => {
    authErrorRef.current = handleAuthError;
  }, [handleAuthError]);

  const refresh = useCallback(() => {
    if (!authReady || !isAuthenticated) return;
    setFetching(true);
    setError(null);
    adminGetDashboard()
      .then((payload) => {
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (authErrorRef.current(err)) return;
        setError(apiErrorMessage(err));
      })
      .finally(() => {
        setFetching(false);
      });
  }, [authReady, isAuthenticated]);

  useEffect(() => {
    if (!authReady || !isAuthenticated) return;

    let cancelled = false;

    adminGetDashboard()
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (authErrorRef.current(err)) return;
        setError(apiErrorMessage(err));
      });

    let source: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let sseFailed = false;
    let backoffMs = INITIAL_RECONNECT_MS;

    const scheduleReconnect = () => {
      if (cancelled || reconnectTimer !== null) return;
      const delay = backoffMs;
      backoffMs = Math.min(MAX_RECONNECT_MS, backoffMs * 2);
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectSSE();
      }, delay);
    };

    const connectSSE = () => {
      if (cancelled) return;
      try {
        source = new EventSource("/api/admin/events");
        source.onopen = () => {
          if (cancelled) return;
          sseFailed = false;
          backoffMs = INITIAL_RECONNECT_MS;
          setSseConnected(true);
        };
        source.addEventListener("dashboard", (event) => {
          if (cancelled) return;
          try {
            const payload = JSON.parse(
              (event as MessageEvent).data
            ) as AdminDashboard;
            backoffMs = INITIAL_RECONNECT_MS;
            setData(payload);
            setError(null);
            setSseConnected(true);
          } catch {
            // Ignore malformed SSE payloads; polling will reconcile state.
          }
        });
        source.onerror = () => {
          if (cancelled) return;
          sseFailed = true;
          setSseConnected(false);
          if (source && source.readyState === EventSource.CLOSED) {
            source.close();
            source = null;
            scheduleReconnect();
          }
        };
      } catch {
        sseFailed = true;
        setSseConnected(false);
        scheduleReconnect();
      }
    };

    connectSSE();

    const pollTimer = setInterval(async () => {
      if (cancelled) return;
      if (!sseFailed && source && source.readyState !== EventSource.CLOSED) {
        return;
      }
      try {
        const payload = await adminGetDashboard();
        if (cancelled) return;
        setData(payload);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          authErrorRef.current(err);
        }
      }
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
    };
  }, [authReady, isAuthenticated]);

  const loading =
    authReady && isAuthenticated && (fetching || (data === null && error === null));
  const live = authReady && isAuthenticated && sseConnected;

  return { data, loading, error, live, refresh };
}
