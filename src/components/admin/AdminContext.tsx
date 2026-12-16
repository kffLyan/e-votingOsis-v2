"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  INITIAL_KELAS,
  INITIAL_PASLON,
  type KelasItem,
  type PaslonAdminItem,
} from "@/data/admin";
import { CheckIcon } from "./AdminIcons";

interface ToastState {
  id: number;
  message: string;
  tone: "success" | "warning";
}

interface AdminContextValue {
  isAuthenticated: boolean;
  authReady: boolean;
  adminName: string;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  kelasList: KelasItem[];
  setKelasList: React.Dispatch<React.SetStateAction<KelasItem[]>>;
  paslonList: PaslonAdminItem[];
  setPaslonList: React.Dispatch<React.SetStateAction<PaslonAdminItem[]>>;
  showToast: (message: string, tone?: "success" | "warning") => void;
}

const AUTH_STORAGE_KEY = "osis_admin_auth";

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [adminName, setAdminName] = useState("Panitia OSIS");

  const [kelasList, setKelasList] = useState<KelasItem[]>(INITIAL_KELAS);
  const [paslonList, setPaslonList] = useState<PaslonAdminItem[]>(INITIAL_PASLON);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { name?: string };
        setIsAuthenticated(true);
        if (parsed.name) setAdminName(parsed.name);
      }
    } catch {
      // ignore storage errors
    } finally {
      setAuthReady(true);
    }
  }, []);

  const showToast = useCallback(
    (message: string, tone: "success" | "warning" = "success") => {
      const id = Date.now();
      setToast({ id, message, tone });
      setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 2600);
    },
    []
  );

  const login = useCallback(
    (username: string, password: string) => {
      const cleanUser = username.trim();
      if (!cleanUser || !password.trim()) {
        return false;
      }
      const displayName = cleanUser;
      setAdminName(displayName);
      setIsAuthenticated(true);
      try {
        sessionStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ name: displayName })
        );
      } catch {
        // ignore
      }
      showToast(`Selamat datang, ${displayName}`);
      return true;
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    try {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast("Berhasil keluar dari panel admin");
  }, [showToast]);

  return (
    <AdminContext.Provider
      value={{
        isAuthenticated,
        authReady,
        adminName,
        login,
        logout,
        kelasList,
        setKelasList,
        paslonList,
        setPaslonList,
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
