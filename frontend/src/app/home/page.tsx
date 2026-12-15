"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import MobileShell from "@/components/MobileShell";
import DetailView from "@/components/DetailView";
import { useBallotCandidates } from "@/lib/useBallotCandidates";

export default function HomePage() {
  const [activeDetailId, setActiveDetailId] = useState<string | null>(null);
  const { candidates, error, reload } = useBallotCandidates();

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 360], [0, 48]);
  const heroOpacity = useTransform(scrollY, [0, 360], [1, 0.8]);

  // Keep browser Back button synced with Detail overlay
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname === "/home") {
        setActiveDetailId(null);
      } else if (window.location.pathname.startsWith("/detail/")) {
        const id = window.location.pathname.replace("/detail/", "");
        setActiveDetailId(id || "01");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Lock background scroll while Detail overlay is open
  useEffect(() => {
    if (!activeDetailId) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeDetailId]);

  const openDetail = (id: string) => {
    setActiveDetailId(id);
    if (typeof window !== "undefined") {
      window.history.pushState({ detailId: id }, "", `/detail/${id}`);
    }
  };

  const closeDetail = () => {
    setActiveDetailId(null);
    if (typeof window !== "undefined" && window.location.pathname !== "/home") {
      window.history.replaceState(null, "", "/home");
    }
  };

  return (
    <>
      <MobileShell className="bg-white pb-[36px]">
        <motion.div
          animate={
            activeDetailId
              ? { x: "-20%", opacity: 0.72 }
              : { x: "0%", opacity: 1 }
          }
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="will-change-transform"
        >
        {/* Hero Banner with clipped iOS scroll parallax */}
        <header className="relative h-[389px] w-full overflow-hidden bg-white">
          <div className="absolute inset-x-0 top-0 h-[365px] overflow-hidden bg-[#1c2e4a]">
            <motion.div
              style={{ y: heroY, opacity: heroOpacity }}
              className="relative size-full"
            >
              <img
                src="/assets/school-bg.png"
                alt="SMK Budi Bakti Ciwidey"
                className="anim-hero-settle size-full object-cover object-center pointer-events-none"
              />
            </motion.div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#1c2e4a] via-[#1c2e4a]/75 to-[#1c2e4a]/15"
            />
          </div>

          {/* Decorative bottom waves — responsive full width */}
          <img
            src="/assets/hero-wave-1.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-[-1%] top-[191px] h-[178px] w-[102%] max-w-none"
          />
          <img
            src="/assets/hero-wave-2.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-[-1%] top-[250px] h-[140px] w-[102%] max-w-none"
          />

          {/* Top bar: School identity + Guide shortcut */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="relative z-10 flex items-center justify-between px-[24px] pt-[54px]"
          >
            <div className="flex items-center gap-[14px]">
              <img
                src="/assets/logo-bebesye.png"
                alt="Logo SMK Budi Bakti Ciwidey"
                className="size-[46px] shrink-0 object-cover drop-shadow-sm"
              />
              <p className="w-[140px] text-[15px] font-bold leading-[1.08] tracking-[-0.01em] text-white">
                SMK BUDI BAKTI CIWIDEY
              </p>
            </div>

            <motion.div whileTap={{ scale: 0.94 }}>
              <Link
                href="/guide"
                aria-label="Lihat Panduan Pemilihan"
                className="inline-flex items-center gap-[5px] rounded-full bg-white/15 border border-white/25 px-[12px] py-[6px] text-[12px] font-medium text-white hover:bg-white/25 transition"
              >
                <span>Panduan</span>
              </Link>
            </motion.div>
          </motion.div>

          {/* Welcome text */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 360,
              damping: 28,
              delay: 0.04,
            }}
            className="relative z-10 px-[24px] pt-[110px]"
          >
            <h1 className="text-[31px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white">
              Halo, BBC Rangers!
            </h1>
            <p className="mt-[6px] max-w-[310px] text-[13.5px] font-normal leading-[1.45] text-white/90">
              Gunakan hak suaramu untuk menentukan masa depan OSIS sekolah kita.
            </p>
          </motion.div>
        </header>

        {/* Main Content */}
        <div className="relative z-10 bg-white px-[24px] pt-[10px]">
          {/* Info Banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.08,
            }}
            className="flex items-center gap-[14px] rounded-[14px] border border-[#1c2e4a]/15 bg-[#f4f7fb] px-[16px] py-[14px]"
          >
            <img
              src="/assets/icon-info.svg"
              alt=""
              aria-hidden="true"
              className="size-[28px] shrink-0"
            />
            <p className="text-[12.5px] font-medium leading-[1.45] text-[#1c2e4a]">
              Pemilihan Ketua OSIS periode 2027/2028 sedang berlangsung.
            </p>
          </motion.div>

          {/* Section Heading */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.12,
            }}
          >
            <h2 className="mt-[22px] text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#17253a]">
              Pemilihan Ketua OSIS
            </h2>
            <p className="mt-[4px] text-[13px] font-normal leading-[1.45] text-[#4d617d]">
              Pelajari profil tiap pasangan calon sebelum menentukan pilihanmu.
            </p>
          </motion.div>

          {/* Candidate List — loaded from ballot session */}
          {error ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-[20px] rounded-[16px] border border-red-200 bg-red-50/60 px-[16px] py-[18px] text-center"
            >
              <p className="text-[13px] font-medium leading-[1.5] text-red-700">
                {error}
              </p>
              <button
                type="button"
                onClick={reload}
                className="mt-[12px] h-[40px] rounded-[10px] bg-[#1c2e4a] px-[18px] text-[13px] font-semibold text-white hover:bg-[#16253c] transition-colors cursor-pointer"
              >
                Coba Lagi
              </button>
            </motion.div>
          ) : !candidates ? (
            <div className="mt-[20px] flex flex-col gap-[16px]" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[176px] w-full animate-pulse rounded-[16px] border border-[#1c2e4a]/8 bg-[#f4f7fb]"
                />
              ))}
            </div>
          ) : candidates.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-[20px] rounded-[16px] border border-[#1c2e4a]/10 bg-[#f4f7fb] px-[16px] py-[20px] text-center text-[13px] font-medium text-[#4d617d]"
            >
              Belum ada pasangan calon yang terdaftar.
            </motion.div>
          ) : (
            <div className="mt-[20px] flex flex-col gap-[16px]">
              {candidates.map((candidate, idx) => (
                <motion.button
                  key={candidate.id}
                  type="button"
                  onClick={() => openDetail(candidate.id)}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{
                    type: "spring",
                    stiffness: 380,
                    damping: 28,
                    delay: 0.14 + idx * 0.04,
                  }}
                  className="group flex h-[176px] w-full overflow-hidden rounded-[16px] border border-[#1c2e4a]/8 bg-white text-left shadow-[0px_6px_18px_0px_rgba(28,46,74,0.07)] hover:border-[#1c2e4a]/25 hover:shadow-[0px_12px_28px_0px_rgba(28,46,74,0.13)] cursor-pointer transition-shadow duration-200"
                >
                  <div className="relative h-full w-[176px] shrink-0 overflow-hidden bg-[#f3f6fa]">
                    {candidate.photo ? (
                      <img
                        src={candidate.photo}
                        alt={candidate.shortName}
                        className="size-full object-cover object-center pointer-events-none select-none transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center px-[12px] text-center text-[12px] font-semibold text-[#4d617d]">
                        {candidate.label}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between px-[16px] py-[14px] min-w-0">
                    <div>
                      <span className="inline-block text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
                        {candidate.label}
                      </span>
                      <h3 className="mt-[2px] text-[16px] font-bold leading-[1.25] tracking-[-0.01em] text-[#17253a]">
                        {candidate.shortName}
                      </h3>
                      <p className="mt-[6px] text-[12px] font-normal leading-[1.4] text-[#41516a] line-clamp-3">
                        {candidate.tagline}
                      </p>
                    </div>

                    <div className="inline-flex items-center justify-end gap-[5px] text-[12px] font-semibold text-[#1c2e4a] group-hover:gap-[9px] transition-all duration-200">
                      <span>Lihat detail</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}

          {/* Direct CTA to Voting */}
          {candidates && candidates.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.98 }}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 28,
                delay: 0.28,
              }}
            >
              <Link
                href="/voting"
                className="btn-shimmer mt-[24px] flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] transition-colors"
              >
                Pilih Paslon Sekarang
              </Link>
            </motion.div>
          )}
        </div>
        </motion.div>
      </MobileShell>

      {/* Native iOS Push/Pop Detail Screen */}
      <AnimatePresence>
        {activeDetailId && (
          <DetailView
            key="pushed-detail"
            initialId={activeDetailId}
            candidates={candidates ?? undefined}
            onBack={closeDetail}
          />
        )}
      </AnimatePresence>
    </>
  );
}
