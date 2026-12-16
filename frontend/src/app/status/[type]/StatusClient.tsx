"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";
import { formatWIB, getBallotSession } from "@/lib/api";

export type StatusType = "success" | "failed" | "already-voted";

const CONFETTI_PIECES = [
  { left: "14%", color: "#10b981", tx: "-18px", txEnd: "-34px", delay: "120ms", dur: "2.3s", w: 7, h: 7, round: true },
  { left: "24%", color: "#f59e0b", tx: "-10px", txEnd: "-16px", delay: "260ms", dur: "2.6s", w: 6, h: 12, round: false },
  { left: "34%", color: "#1c2e4a", tx: "8px", txEnd: "14px", delay: "180ms", dur: "2.2s", w: 8, h: 8, round: true },
  { left: "46%", color: "#34d399", tx: "-6px", txEnd: "-10px", delay: "90ms", dur: "2.5s", w: 6, h: 11, round: false },
  { left: "58%", color: "#f59e0b", tx: "12px", txEnd: "22px", delay: "220ms", dur: "2.4s", w: 7, h: 7, round: true },
  { left: "69%", color: "#1c2e4a", tx: "14px", txEnd: "28px", delay: "150ms", dur: "2.7s", w: 6, h: 12, round: false },
  { left: "79%", color: "#10b981", tx: "18px", txEnd: "32px", delay: "300ms", dur: "2.3s", w: 7, h: 7, round: true },
  { left: "87%", color: "#fbbf24", tx: "-8px", txEnd: "12px", delay: "200ms", dur: "2.5s", w: 6, h: 10, round: false },
];

const STATUS_CONFIG: Record<
  StatusType,
  {
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    circleBg: string;
    haloClass: string;
    rippleClass: string;
  }
> = {
  success: {
    title: "Suara Anda Tercatat!",
    subtitle:
      "Terima kasih telah berpartisipasi dalam Pemilihan Ketua OSIS 2027/2028.",
    ctaLabel: "Selesai",
    ctaHref: "/",
    circleBg: "bg-[#1ea34a]",
    haloClass: "ring-[10px] ring-emerald-500/12",
    rippleClass: "border-emerald-400/50",
  },
  failed: {
    title: "Gagal Mencatat Suara",
    subtitle:
      "Terjadi kendala saat menyimpan suara. Silakan coba lagi atau hubungi panitia MPK.",
    ctaLabel: "Coba Lagi",
    ctaHref: "/home",
    circleBg: "bg-[#dc2626]",
    haloClass: "ring-[10px] ring-red-500/12",
    rippleClass: "border-red-400/40",
  },
  "already-voted": {
    title: "Token Sudah Digunakan",
    subtitle:
      "Anda sudah memberikan suara sebelumnya. Setiap token hanya berlaku satu kali.",
    ctaLabel: "Kembali",
    ctaHref: "/",
    circleBg: "bg-[#d97706]",
    haloClass: "ring-[10px] ring-amber-500/14",
    rippleClass: "border-amber-400/40",
  },
};

export default function StatusClient({ type }: { type: StatusType }) {
  const config = STATUS_CONFIG[type];
  const [votedAt, setVotedAt] = useState<string | null>(null);

  useEffect(() => {
    if (type !== "success") return;
    let cancelled = false;
    getBallotSession()
      .then((session) => {
        if (cancelled) return;
        if (session.status !== "voted") {
          setVotedAt(null);
          return;
        }
        setVotedAt(formatWIB(session.voted_at));
      })
      .catch(() => {
        if (!cancelled) setVotedAt(null);
      });
    return () => {
      cancelled = true;
      setVotedAt(null);
    };
  }, [type]);

  const timestamp = type === "success" ? votedAt : null;

  return (
    <MobileShell className="bg-[#f3f6fa] flex items-center justify-center px-[16px] sm:px-[24px] py-[32px] sm:py-[48px]">
      <BgCircles />

      <motion.section
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 360,
          damping: 26,
        }}
        className="relative z-10 w-full max-w-[440px] sm:max-w-[460px] overflow-hidden rounded-[20px] bg-white px-[20px] sm:px-[28px] pt-[40px] sm:pt-[44px] pb-[32px] sm:pb-[36px] shadow-[0px_12px_34px_0px_rgba(28,46,74,0.1)] flex flex-col items-center text-center"
      >
        {/* Minimalist celebration confetti on Success */}
        {type === "success" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[180px] overflow-hidden"
          >
            {CONFETTI_PIECES.map((p, i) => (
              <span
                key={i}
                className={`anim-confetti absolute top-[8px] ${
                  p.round ? "rounded-full" : "rounded-[2px]"
                }`}
                style={
                  {
                    left: p.left,
                    width: `${p.w}px`,
                    height: `${p.h}px`,
                    backgroundColor: p.color,
                    "--tx": p.tx,
                    "--tx-end": p.txEnd,
                    "--delay": p.delay,
                    "--dur": p.dur,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Apple Pay-style animated SVG draw icon */}
        <motion.div
          initial={{ scale: 0.65, opacity: 0 }}
          animate={
            type === "success"
              ? { scale: 1, opacity: 1 }
              : { scale: 1, opacity: 1, x: [0, -6, 6, -4, 3, 0] }
          }
          transition={
            type === "success"
              ? { type: "spring", stiffness: 420, damping: 20, delay: 0.1 }
              : {
                  scale: {
                    type: "spring",
                    stiffness: 420,
                    damping: 24,
                    delay: 0.1,
                  },
                  x: { duration: 0.42, delay: 0.26 },
                }
          }
          className={`relative z-10 flex size-[94px] items-center justify-center rounded-full ${config.circleBg} ${config.haloClass}`}
        >
          {type === "success" && (
            <span
              aria-hidden="true"
              className={`anim-halo-ripple pointer-events-none absolute inset-0 rounded-full border-2 ${config.rippleClass}`}
            />
          )}

          {type === "success" && (
            <svg
              width="46"
              height="46"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-label="Berhasil"
            >
              <motion.path
                d="M5 12.8l4.5 4.5L19 7.8"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{
                  duration: 0.42,
                  delay: 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </svg>
          )}

          {type === "failed" && (
            <svg
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.8"
              strokeLinecap="round"
              aria-label="Gagal"
            >
              <motion.path
                d="M6 6l12 12"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.25, delay: 0.18, ease: "easeOut" }}
              />
              <motion.path
                d="M18 6L6 18"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.25, delay: 0.32, ease: "easeOut" }}
              />
            </svg>
          )}

          {type === "already-voted" && (
            <svg
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              aria-label="Peringatan"
            >
              <motion.path
                d="M12 6v7.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.28, delay: 0.18, ease: "easeOut" }}
              />
              <motion.circle
                cx="12"
                cy="17.5"
                r="1.3"
                fill="white"
                stroke="none"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 520,
                  damping: 22,
                  delay: 0.38,
                }}
              />
            </svg>
          )}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 28,
            delay: 0.18,
          }}
          className="relative z-10 mt-[26px] text-[23px] font-bold leading-tight tracking-[-0.02em] text-[#17253a]"
        >
          {config.title}
        </motion.h1>

        {timestamp && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.22,
            }}
            className="relative z-10 mt-[10px] inline-block rounded-full bg-[#f4f7fb] px-[14px] py-[4px] text-[13px] font-semibold text-[#1c2e4a]"
          >
            {timestamp}
          </motion.p>
        )}

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 28,
            delay: 0.26,
          }}
          className="relative z-10 mt-[12px] max-w-[285px] text-[13px] font-normal leading-[1.55] text-[#4d617d]"
        >
          {config.subtitle}
        </motion.p>

        {/* CTA Button inside the white card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.98 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 28,
            delay: 0.32,
          }}
          className="relative z-10 mt-[28px] w-full max-w-[294px]"
        >
          <Link
            href={config.ctaHref}
            className="btn-shimmer flex h-[48px] w-full items-center justify-center rounded-[14px] bg-[#1c2e4a] shadow-[0px_6px_16px_0px_rgba(28,46,74,0.22)] text-[15px] font-semibold leading-normal text-white hover:bg-[#16253c] transition-colors"
          >
            {config.ctaLabel}
          </Link>
        </motion.div>
      </motion.section>
    </MobileShell>
  );
}
