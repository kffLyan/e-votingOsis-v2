"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useAdmin } from "./AdminContext";
import { EyeIcon } from "./AdminIcons";

export default function AdminLoginScreen() {
  const router = useRouter();
  const { login } = useAdmin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    const result = await login(username, password);
    if (!result.ok) {
      setError(result.error ?? "Gagal masuk ke panel admin.");
      setShakeKey((k) => k + 1);
      setSubmitting(false);
      return;
    }
    router.replace("/admin/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f6fa] p-4">
      <motion.div
        key={shakeKey}
        initial={
          shakeKey > 0
            ? { x: 0 }
            : { opacity: 0, y: 16, scale: 0.98 }
        }
        animate={
          shakeKey > 0
            ? { x: [0, -7, 7, -5, 4, 0] }
            : { opacity: 1, y: 0, scale: 1 }
        }
        transition={
          shakeKey > 0
            ? { duration: 0.35 }
            : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }
        }
        className="w-full max-w-[440px] rounded-[24px] border border-[#e4ebf3] bg-white p-6 shadow-[0px_20px_50px_rgba(15,23,42,0.08)] sm:p-8"
      >
        {/* School Identity */}
        <div className="flex flex-col items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-[#1c2e4a] p-2.5 shadow-md">
            <img
              src="/assets/logo-bebesye.png"
              alt="Logo SMK Budi Bakti Ciwidey"
              className="size-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-[22px] font-bold tracking-tight text-[#1c2e4a]">
            Panel Admin E-Voting
          </h1>
          <p className="mt-1 text-[13px] text-[#4d617d]">
            SMK Budi Bakti Ciwidey &bull; Pemilihan Ketua OSIS
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-[13px] font-semibold text-[#1c2e4a]">
              Username
            </label>
            <input
              type="text"
              required
              autoFocus
              autoComplete="username"
              disabled={submitting}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username"
              className="mt-1.5 h-[42px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-[13px] text-[#1c2e4a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15 disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#1c2e4a]">
              Kata Sandi
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="h-[42px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] pl-3.5 pr-10 text-[13px] text-[#1c2e4a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Tampilkan kata sandi"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#64748b] hover:text-[#1c2e4a]"
              >
                <EyeIcon className="size-4" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                role="alert"
                className="rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={{ scale: submitting ? 1 : 0.98 }}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] text-[14px] font-semibold text-white shadow-xs transition hover:bg-[#263d61] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                <span>Memproses...</span>
              </>
            ) : (
              "Masuk ke Panel Admin"
            )}
          </motion.button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/home"
            className="text-[12px] font-medium text-[#64748b] transition hover:text-[#1c2e4a]"
          >
            &larr; Kembali ke Halaman Pemilih
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
