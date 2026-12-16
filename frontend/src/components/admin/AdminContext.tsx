"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  adminLogin,
  adminLogout,
  adminMe,
  ApiError,
  apiErrorMessage,
} from "@/lib/api";
import { CheckIcon } from "./AdminIcons";

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "warning";
}

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AdminContextValue {
  isAuthenticated: boolean;
  authReady: boolean;
  adminName: string;
  csrfToken: string;
  login: (username: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  handleAuthError: (err: unknown) => boolean;
  showToast: (message: string, tone?: "success" | "warning") => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [adminName, setAdminName] = useState("Panitia OSIS");
  const [csrfToken, setCsrfToken] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    adminMe()
      .then((res) => {
        if (!alive) return;
        setAdminName(res.admin.username);
        setCsrfToken(res.csrf_token);
        setIsAuthenticated(true);
      })
      .catch(() => {
        if (!alive) return;
        setIsAuthenticated(false);
        setCsrfToken("");
      })
      .finally(() => {
        if (alive) setAuthReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: "success" | "warning" = "success") => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      const id = Date.now();
      setToast({ id, message, tone });
      toastTimer.current = setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 2800);
    },
    []
  );

  const login = useCallback(
    async (username: string, password: string): Promise<LoginResult> => {
      const cleanUser = username.trim();
      if (!cleanUser || !password.trim()) {
        return {
          ok: false,
          error: "Username dan kata sandi wajib diisi.",
        };
      }
      try {
        const res = await adminLogin(cleanUser, password);
        setAdminName(res.admin.username);
        setCsrfToken(res.csrf_token);
        setIsAuthenticated(true);
        showToast(`Selamat datang, ${res.admin.username}`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: apiErrorMessage(err) };
      }
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      if (csrfToken) {
        await adminLogout(csrfToken);
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.code === "csrf_invalid"
      ) {
        try {
          const fresh = await adminMe();
          await adminLogout(fresh.csrf_token);
        } catch {
          // Local session is cleared even if server session already expired.
        }
      }
    } finally {
      setIsAuthenticated(false);
      setCsrfToken("");
      showToast("Berhasil keluar dari panel admin");
    }
  }, [csrfToken, showToast]);

  const handleAuthError = useCallback(
    (err: unknown): boolean => {
      if (err instanceof ApiError && err.status === 401) {
        setIsAuthenticated(false);
        setCsrfToken("");
        return true;
      }
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.code === "csrf_invalid"
      ) {
        adminMe()
          .then((res) => {
            setAdminName(res.admin.username);
            setCsrfToken(res.csrf_token);
          })
          .catch(() => {
            setIsAuthenticated(false);
            setCsrfToken("");
          });
        showToast("Sesi diperbarui, silakan ulangi aksi Anda.", "warning");
        return true;
      }
      return false;
    },
    [showToast]
  );

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        authReady,
        adminName,
        csrfToken,
        login,
        logout,
        handleAuthError,
        showToast,
      }}
    >
      {children}

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 rounded-[12px] bg-[#1c2e4a] px-4 py-3 text-[13px] font-medium text-white shadow-[0px_8px_24px_rgba(28,46,74,0.28)] print:hidden"
          >
            <span
              className={`flex size-5 items-center justify-center rounded-full ${
                toast.tone === "warning" ? "bg-[#d97706]" : "bg-[#16a34a]"
              }`}
            >
              <CheckIcon className="size-3 text-white" />
            </span>
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error("useAdmin must be used within AdminProvider");
  }
  return ctx;
}
