"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAdmin } from "./AdminContext";
import {
  BookIcon,
  CloseIcon,
  EyeIcon,
  GridIcon,
  MonitorIcon,
  UsersIcon,
} from "./AdminIcons";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin/dashboard", icon: GridIcon },
  { label: "Token", href: "/admin/token", icon: MonitorIcon },
  { label: "Data Paslon", href: "/admin/paslon", icon: UsersIcon },
  { label: "Data Kelas", href: "/admin/kelas", icon: BookIcon },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { adminName, logout } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isActive = (href: string) => pathname.startsWith(href);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    router.replace("/admin/login");
  };

  const renderNavContent = (scope: "mobile" | "desktop") => (
    <div className="flex h-full flex-col justify-between bg-[#1c2e4a] text-white">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <img
            src="/assets/logo-bebesye.png"
            alt="Logo SMK Budi Bakti Ciwidey"
            className="size-10 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="text-[14px] font-bold leading-tight text-white">
              E-Voting OSIS
            </p>
            <p className="mt-0.5 truncate text-[11px] text-white/65">
              SMK Budi Bakti Ciwidey
            </p>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-3 pt-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
            Menu
          </p>
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`relative flex h-[38px] items-center gap-3 rounded-[8px] px-3 text-[13.5px] font-medium transition-colors ${
                    active
                      ? "text-white"
                      : "text-white/75 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={`admin-sidebar-active-${scope}`}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-[8px] bg-[#2c466d]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 size-[17px] shrink-0 ${
                      active ? "text-[#9ec2f0]" : "text-white/65"
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 p-3.5 space-y-2.5">
        <Link
          href="/home"
          className="flex h-[34px] items-center justify-center gap-2 rounded-[8px] border border-white/15 text-[12px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
        >
          <EyeIcon className="size-3.5" />
          <span>Halaman Pemilih</span>
        </Link>

        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <span className="truncate text-[12px] font-medium text-white/80">
            {adminName}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="cursor-pointer text-[12px] font-medium text-white/65 transition-colors hover:text-white disabled:cursor-wait disabled:opacity-60"
          >
            {loggingOut ? "Keluar..." : "Keluar"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#1c2e4a] px-4 py-3 text-white lg:hidden print:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/logo-bebesye.png"
            alt="Logo"
            className="size-8 object-contain"
          />
          <div>
            <p className="text-[13px] font-bold leading-tight">E-Voting Admin</p>
            <p className="text-[10px] text-white/65">SMK Budi Bakti Ciwidey</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="cursor-pointer rounded-[8px] border border-white/20 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
        >
          Menu
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden print:hidden">
          <div className="relative h-full w-[240px] shrink-0 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 cursor-pointer rounded-full p-1 text-white/80 hover:bg-white/10"
            >
              <CloseIcon className="size-5" />
            </button>
            {renderNavContent("mobile")}
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[236px] lg:shrink-0 print:hidden">
        {renderNavContent("desktop")}
      </aside>
    </>
  );
}
