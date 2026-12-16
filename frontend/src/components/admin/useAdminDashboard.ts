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

export function useAdminDashboard(): DashboardState {
  const { authReady, isAuthenticated, handleAuthError } = useAdmin();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const authErrorRef = useRef(handleAuthError);

  useEffect(() => {
    authErrorRef.current = handleAuthError;
  }, [handleAuthError]);

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthenticated) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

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
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    let source: EventSource | null = null;
    let sseFailed = false;
    try {
      source = new EventSource("/api/admin/events");
      source.onopen = () => {
        if (cancelled) return;
        sseFailed = false;
        setLive(true);
      };
      source.addEventListener("dashboard", (event) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(
            (event as MessageEvent).data
          ) as AdminDashboard;
          setData(payload);
          setError(null);
          setLoading(false);
          setLive(true);
        } catch {
          // Ignore malformed SSE payloads; polling will reconcile state.
        }
      });
      source.onerror = () => {
        if (cancelled) return;
        sseFailed = true;
        setLive(false);
      };
    } catch {
      sseFailed = true;
    }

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
        setLoading(false);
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
      source?.close();
    };
  }, [authReady, isAuthenticated, refreshKey]);

  return { data, loading, error, live, refresh };
}
