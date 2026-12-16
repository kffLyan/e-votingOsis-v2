"use client";

import React, { useRef, useState } from "react";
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
import type { Candidate } from "@/lib/api";
import { useBallotCandidates } from "@/lib/useBallotCandidates";

export default function DetailView({
  initialId,
  onBack,
  candidates: initialCandidates,
}: {
  initialId: string;
  onBack?: () => void;
  candidates?: Candidate[];
}) {
  const [activeId, setActiveId] = useState(initialId);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { candidates: fetchedCandidates, error, reload } = useBallotCandidates({
    enabled: initialCandidates === undefined,
  });
  const candidates = initialCandidates ?? fetchedCandidates;
  const isOverlay = Boolean(onBack);

  const { scrollY } = useScroll(isOverlay ? { container: scrollRef } : undefined);
  const portraitY = useTransform(scrollY, [0, 360], [0, 42]);
  const portraitOpacity = useTransform(scrollY, [0, 360], [1, 0.85]);

  const renderShell = (content: React.ReactNode) => {
    if (isOverlay) {
      return (
        <div className="fixed inset-0 z-50 flex justify-center overflow-hidden">
          {/* Soft scrim behind sliding page */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.28 } }}
            exit={{ opacity: 0, transition: { duration: 0.22 } }}
            className="pointer-events-none fixed inset-0 bg-[#1c2e4a]/25"
          />

          {/* Native iOS Push/Pop horizontal slide */}
          <motion.div
            ref={scrollRef}
            initial={{ x: "100%" }}
            animate={{
              x: "0%",
              transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
            }}
            exit={{
              x: "100%",
              transition: { duration: 0.26, ease: [0.32, 0.72, 0, 1] },
            }}
            className="relative z-10 w-full h-dvh overflow-y-auto bg-[#f6f8fb] will-change-transform"
          >
            {content}
          </motion.div>
        </div>
      );
    }
    return <MobileShell className="bg-[#f6f8fb]">{content}</MobileShell>;
  };

  if (!candidates) {
    return renderShell(
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-[12px] bg-[#f6f8fb] px-[24px] text-center">
        {error ? (
          <>
            <p className="text-[13px] font-medium leading-[1.5] text-red-700">
              {error}
            </p>
            <button
              type="button"
              onClick={reload}
              className="h-[40px] rounded-[10px] bg-[#1c2e4a] px-[18px] text-[13px] font-semibold text-white hover:bg-[#16253c] transition-colors cursor-pointer"
            >
              Coba Lagi
            </button>
          </>
        ) : (
          <p className="text-[14px] text-[#41516a]">Memuat pasangan calon...</p>
        )}
      </div>
    );
  }

  if (candidates.length === 0) {
    return renderShell(
      <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-[14px] bg-[#f6f8fb] px-[24px] text-center">
        <p className="text-[14px] font-medium text-[#41516a]">
          Belum ada pasangan calon yang terdaftar.
        </p>
        <Link
          href="/home"
          className="flex h-[42px] items-center justify-center rounded-[10px] bg-[#1c2e4a] px-[18px] text-[13px] font-semibold text-white hover:bg-[#16253c] transition-colors"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const candidate =
    candidates.find((item) => item.id === activeId) ?? candidates[0];
  const currentIdx = candidates.findIndex((item) => item.id === candidate.id);

  const handleSelectCandidate = (nextId: string) => {
    if (nextId === activeId) return;
    setActiveId(nextId);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        { detailId: nextId },
        "",
        `/detail/${nextId}`
      );
    }
  };

  const handleSwipeEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const threshold = 65;
    if (info.offset.x < -threshold && currentIdx < candidates.length - 1) {
      handleSelectCandidate(candidates[currentIdx + 1].id);
    } else if (info.offset.x > threshold && currentIdx > 0) {
      handleSelectCandidate(candidates[currentIdx - 1].id);
    }
  };

  const innerContent = (
    <div className="relative flex min-h-dvh w-full flex-col bg-[#f6f8fb]">
      {/* Top bar: floats over portrait on phones, clean header bar on tablet & desktop */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-[20px] sm:inset-x-[24px] top-[32px] sm:top-[42px] z-20 flex items-center justify-between md:static md:mx-auto md:w-full md:max-w-[680px] md:px-[24px] md:pt-[24px] md:pb-[16px] lg:max-w-[1120px] lg:px-[32px] lg:pt-[28px] lg:pb-[20px]"
      >
        <motion.div whileTap={{ scale: 0.92 }}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke beranda"
              className="relative block size-[49px] cursor-pointer hover:opacity-90 transition"
            >
              <div className="absolute inset-[-12.24%_-18.37%_-24.49%_-18.37%] pointer-events-none">
                <img
                  src="/assets/btn-back.svg"
                  alt=""
                  className="block size-full max-w-none"
                />
              </div>
            </button>
          ) : (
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
          )}
        </motion.div>

        <nav
          aria-label="Pindah Paslon"
          className="flex items-center gap-[4px] rounded-full bg-white/90 p-[4px] shadow-[0px_4px_14px_rgba(28,46,74,0.14)]"
        >
          {candidates.map((item) => {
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
      </motion.div>

      {/* Responsive wrapper: single column on mobile/portrait-tablet, 2-column split on wide tablet/desktop */}
      <div className="w-full flex-1 md:mx-auto md:max-w-[680px] md:px-[24px] lg:max-w-[1120px] lg:grid lg:grid-cols-[minmax(360px,420px)_1fr] lg:items-start lg:gap-[28px] lg:px-[32px] lg:pb-[40px]">
        {/* Left Column (sticky on wide tablet/desktop): Portrait + Wide CTA */}
        <div className="lg:sticky lg:top-[24px] lg:flex lg:flex-col lg:gap-[16px]">
          {/* Hero portrait with aspect-locked ratio (zero distortion on any screen width) */}
          <div className="relative aspect-[440/365] w-full overflow-hidden bg-[#eef3f9] md:rounded-[22px] md:shadow-[0px_10px_28px_rgba(28,46,74,0.1)]">
            <motion.div
              style={{ y: portraitY, opacity: portraitOpacity }}
              className="absolute inset-0"
            >
              <AnimatePresence mode="wait" initial={false}>
                {candidate.photo ? (
                  <motion.img
                    key={candidate.id}
                    src={candidate.photo}
                    alt={candidate.shortName}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute size-full object-cover object-center pointer-events-none select-none"
                  />
                ) : (
                  <motion.div
                    key={candidate.id}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 flex items-center justify-center text-[15px] font-semibold text-[#4d617d]"
                  >
                    {candidate.label}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Portrait bottom fade */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[180px] md:h-[110px] bg-gradient-to-t from-[#f6f8fb] via-[#f6f8fb80] via-[55%] to-[#f6f8fb00]"
            />

            {/* Rolling Number Candidate Badge */}
            <motion.div
              initial={{ scale: 0.78, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 26,
                delay: 0.14,
              }}
              className="absolute right-[20px] sm:right-[24px] bottom-[44px] sm:bottom-[48px] md:bottom-[18px] z-10 flex h-[64px] w-[78px] items-center justify-center rounded-[18px] bg-[#1c2e4a] drop-shadow-[0px_8px_16px_rgba(28,46,74,0.24)]"
            >
              <RollingNumber
                value={candidate.number}
                className="text-[35px] font-bold leading-[46px] tracking-[-1.2px] text-white"
                style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
              />
            </motion.div>
          </div>

          {/* Wide tablet / desktop primary CTA */}
          <motion.div
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
            className="hidden lg:block"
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

        {/* Right Column / Swipeable content cards */}
        <AnimatePresence mode="wait">
          <motion.div
            key={candidate.id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.14}
            onDragEnd={handleSwipeEnd}
            initial={{ opacity: 0, y: 20 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: {
                duration: 0.28,
                delay: 0.08,
                ease: [0.16, 1, 0.3, 1],
              },
            }}
            exit={{
              opacity: 0,
              y: 10,
              transition: { duration: 0.14 },
            }}
            className="relative z-10 -mt-[29px] md:mt-[16px] lg:mt-0 flex flex-1 flex-col gap-[16px] px-[20px] sm:px-[24px] md:px-0 pb-[28px] lg:pb-0 touch-pan-y"
          >
            {/* Candidate identity card */}
            <section className="rounded-[18px] bg-white p-[20px] shadow-[0px_8px_20px_rgba(28,46,74,0.08)]">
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
            </section>

            {/* Vision card */}
            <section className="rounded-[18px] bg-[#eaf0f8] p-[20px]">
              <h2 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#1c2e4a]">
                Visi
              </h2>
              <p className="mt-[10px] text-[14px] font-normal leading-[1.6] text-[#334155]">
                {candidate.visi}
              </p>
            </section>

            {/* Mission card */}
            <section className="rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]">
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
            </section>

            {/* Program Kerja card */}
            <section className="rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]">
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
            </section>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sticky Bottom CTA with Rolling Number (mobile & portrait tablet) */}
      <div className="sticky bottom-0 z-20 bg-[#f6f8fb]/95 border-t border-[#1c2e4a]/8 px-[20px] sm:px-[24px] py-[16px] lg:hidden">
        <motion.div
          whileTap={{ scale: 0.98 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
          className="mx-auto w-full md:max-w-[632px]"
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
    </div>
  );

  return renderShell(innerContent);
}
