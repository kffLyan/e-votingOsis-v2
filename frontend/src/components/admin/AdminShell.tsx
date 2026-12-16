"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAdmin } from "./AdminContext";
import AdminSidebar from "./AdminSidebar";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, authReady } = useAdmin();

  const isLoginRoute = pathname === "/admin/login";
  const isProyektorRoute = pathname === "/admin/proyektor";

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated && !isLoginRoute) {
      router.replace("/admin/login");
    } else if (isAuthenticated && isLoginRoute) {
      router.replace("/admin/dashboard");
    }
  }, [authReady, isAuthenticated, isLoginRoute, router]);

  // Always render children so Next.js instant-navigation validation sees the segment,
  // while covering unready/redirecting states with an opaque overlay.
  const showGateOverlay =
    !authReady ||
    (isLoginRoute && isAuthenticated) ||
    (!isLoginRoute && !isAuthenticated);

  return (
    <>
      {isLoginRoute || isProyektorRoute ? (
        children
      ) : (
        <div className="flex min-h-screen flex-col bg-[#f3f6fa] text-[#1c2e4a] lg:flex-row print:block print:min-h-0 print:bg-white">
          <AdminSidebar />
          <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:overflow-visible print:p-0">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto max-w-[1143px] print:max-w-none print:!transform-none print:!opacity-100"
            >
              {children}
            </motion.div>
          </main>
        </div>
      )}

      {showGateOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f3f6fa]">
          <div className="size-8 animate-spin rounded-full border-4 border-[#cbd5e1] border-t-[#1c2e4a]" />
        </div>
      )}
    </>
  );
}
