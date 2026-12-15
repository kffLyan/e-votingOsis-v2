"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
  type PanInfo,
} from "framer-motion";
import MobileShell from "@/components/MobileShell";
import RollingNumber from "@/components/RollingNumber";
import { CANDIDATES, getCandidateById } from "@/data/candidates";

export default function DetailClient({ initialId }: { initialId: string }) {
  const [activeId, setActiveId] = useState(initialId);
  const candidate = getCandidateById(activeId);
  const currentIdx = CANDIDATES.findIndex((c) => c.id === candidate.id);

  const { scrollY } = useScroll();
  const portraitY = useTransform(scrollY, [0, 360], [0, 48]);
  const portraitOpacity = useTransform(scrollY, [0, 360], [1, 0.82]);

  const handleSelectCandidate = (nextId: string) => {
    if (nextId === activeId) return;
    setActiveId(nextId);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/detail/${nextId}`);
    }
  };

  const handleSwipeEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const threshold = 65;
    if (info.offset.x < -threshold && currentIdx < CANDIDATES.length - 1) {
      handleSelectCandidate(CANDIDATES[currentIdx + 1].id);
    } else if (info.offset.x > threshold && currentIdx > 0) {
      handleSelectCandidate(CANDIDATES[currentIdx - 1].id);
    }
  };

  return (
    <MobileShell className="bg-[#f6f8fb] flex flex-col">
      {/* Hero portrait with scroll parallax + crossfade */}
      <div className="relative h-[365px] w-full overflow-hidden bg-[#eef3f9]">
        <motion.div
          style={{ y: portraitY, opacity: portraitOpacity }}
          className="absolute inset-0"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={candidate.id}
              src={candidate.photo}
              alt={candidate.shortName}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute max-w-none pointer-events-none ${candidate.detailImgClass}`}
            />
          </AnimatePresence>
        </motion.div>

        {/* Portrait bottom fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[180px] bg-gradient-to-t from-[#f6f8fb] via-[#f6f8fb80] via-[55%] to-[#f6f8fb00]"
        />

        {/* Top bar: Back button + Layout-animated candidate switcher */}
        <div className="absolute inset-x-[24px] top-[42px] z-10 flex items-center justify-between">
          <motion.div whileTap={{ scale: 0.92 }}>
            <Link
              href="/home"
              aria-label="Kembali ke beranda"
              className="relative block size-[49px] hover:opacity-90 transition"
            >
              <div className="absolute inset-[-12.24%_-18.37%_-24.49%_-18.37%] pointer-events-none">
                <img
                  src="/assets/btn-back.svg"
                  alt=""
                  className="block size-full max-w-none"
                />
              </div>
            </Link>
          </motion.div>

          <nav
            aria-label="Pindah Paslon"
            className="flex items-center gap-[4px] rounded-full bg-white/90 p-[4px] shadow-[0px_4px_14px_rgba(28,46,74,0.14)]"
          >
            {CANDIDATES.map((item) => {
              const active = item.id === candidate.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectCandidate(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-[32px] min-w-[38px] items-center justify-center rounded-full px-[10px] text-[12px] font-bold cursor-pointer transition-colors ${
                    active
                      ? "text-white"
                      : "text-[#4d617d] hover:text-[#1c2e4a]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="detail-tab-pill"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[#1c2e4a] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{item.number}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rolling Number Candidate Badge */}
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 420, damping: 28 }}
          className="absolute right-[24px] top-[253px] z-10 flex h-[64px] w-[78px] items-center justify-center rounded-[18px] bg-[#1c2e4a] drop-shadow-[0px_8px_16px_rgba(28,46,74,0.24)]"
        >
          <RollingNumber
            value={candidate.number}
            className="text-[35px] font-bold leading-[46px] tracking-[-1.2px] text-white"
            style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
          />
        </motion.div>
      </div>

      {/* Swipeable content cards (swipe left/right to switch 01 <-> 02 <-> 03) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={candidate.id}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.16}
          onDragEnd={handleSwipeEnd}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 -mt-[29px] flex flex-1 flex-col gap-[16px] px-[24px] pb-[28px] touch-pan-y"
        >
          {/* Candidate identity card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 28, delay: 0 }}
            className="rounded-[18px] bg-white p-[20px] shadow-[0px_8px_20px_rgba(28,46,74,0.08)]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
                {candidate.label}
              </p>
              <span className="text-[10.5px] font-medium text-[#94a3b8]">
                Geser kiri/kanan ↔
              </span>
            </div>
            <h1 className="mt-[2px] text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#17253a]">
              Profil Pasangan Calon
            </h1>

            <div className="mt-[18px] grid grid-cols-2 gap-[16px] pt-[16px] border-t border-[#eaf0f8]">
              <div>
                <p className="text-[11px] font-medium leading-[16px] text-[#4d617d]">
                  Calon Ketua OSIS
                </p>
                <p className="mt-[4px] text-[15px] font-semibold leading-[21px] tracking-[-0.01em] text-[#17253a]">
                  {candidate.ketua}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium leading-[16px] text-[#4d617d]">
                  Calon Wakil Ketua OSIS
                </p>
                <p className="mt-[4px] text-[15px] font-semibold leading-[21px] tracking-[-0.01em] text-[#17253a]">
                  {candidate.wakil}
                </p>
              </div>
            </div>
          </motion.section>

          {/* Vision card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.04,
            }}
            className="rounded-[18px] bg-[#eaf0f8] p-[20px]"
          >
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#1c2e4a]">
              Visi
            </h2>
            <p className="mt-[10px] text-[14px] font-normal leading-[1.6] text-[#334155]">
              {candidate.visi}
            </p>
          </motion.section>

          {/* Mission card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.08,
            }}
            className="rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]"
          >
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#17253a]">
              Misi
            </h2>
            <ol className="mt-[10px] list-decimal pl-[20px] space-y-[8px] text-[14px] font-normal leading-[1.55] text-[#41516a]">
              {candidate.misi.map((item, idx) => (
                <li key={idx} className="pl-[2px]">
                  {item}
                </li>
              ))}
            </ol>
          </motion.section>

          {/* Program Kerja card */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 28,
              delay: 0.12,
            }}
            className="rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]"
          >
            <h2 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#17253a]">
              Program Kerja
            </h2>
            <div className="mt-[12px] flex flex-col gap-[14px]">
              {candidate.programKerja.map((prog) => (
                <div
                  key={prog.title}
                  className="rounded-[12px] bg-[#f6f8fb] p-[14px] hover:bg-[#eef3f9] transition-colors duration-200"
                >
                  <h3 className="text-[15px] font-semibold leading-[22px] tracking-[-0.01em] text-[#1c2e4a]">
                    {prog.title}
                  </h3>
                  <ul className="mt-[6px] list-disc pl-[18px] space-y-[4px] text-[13.5px] font-normal leading-[1.55] text-[#41516a]">
                    {prog.points.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </motion.section>
        </motion.div>
      </AnimatePresence>

      {/* Sticky Bottom CTA with Rolling Number */}
      <div className="sticky bottom-0 z-20 bg-[#f6f8fb]/95 border-t border-[#1c2e4a]/8 px-[24px] py-[16px]">
        <motion.div
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
        >
          <Link
            href={`/voting?selected=${candidate.id}`}
            className="btn-shimmer flex h-[54px] w-full items-center justify-center gap-[6px] rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] transition-colors"
          >
            <span>Pilih Paslon</span>
            <RollingNumber value={candidate.number} />
          </Link>
        </motion.div>
      </div>
    </MobileShell>
  );
}
