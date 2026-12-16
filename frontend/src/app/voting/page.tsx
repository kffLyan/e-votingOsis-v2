"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import MobileShell from "@/components/MobileShell";
import RollingNumber from "@/components/RollingNumber";
import { ApiError, apiErrorMessage, castVote, getBallotSession } from "@/lib/api";
import { useBallotCandidates } from "@/lib/useBallotCandidates";

type VoteSubmitState = "idle" | "loading" | "done";

function VotingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { candidates, error, reload } = useBallotCandidates();
  const paramSelected = searchParams.get("selected");
  const validParam =
    paramSelected && candidates?.some((c) => c.id === paramSelected)
      ? paramSelected
      : null;

  const [userSelection, setUserSelection] = useState<{
    param: string | null;
    id: string;
  } | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitState, setSubmitState] = useState<VoteSubmitState>("idle");
  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedId =
    userSelection && userSelection.param === validParam
      ? userSelection.id
      : validParam;

  // Reset preserved modal/submission state when /voting hides or unmounts under cacheComponents
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
      submittingRef.current = false;
      setShowConfirm(false);
      setSubmitState("idle");
      setSubmitError("");
      setUserSelection(null);
    };
  }, []);

  const selectedCandidate = selectedId
    ? (candidates?.find((c) => c.id === selectedId) ?? null)
    : null;
  const isSubmitting = submitState !== "idle";

  useEffect(() => {
    if (!showConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        setShowConfirm(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showConfirm, isSubmitting]);

  const handleConfirmVote = async () => {
    if (!selectedCandidate || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitError("");
    // Morph: idle -> loading -> emerald checkmark -> navigate
    setSubmitState("loading");

    try {
      const session = await getBallotSession();
      if (session.status !== "active") {
        router.replace("/status/already-voted");
        return;
      }

      await castVote(selectedCandidate.paslonId, session.csrf_token);
      setSubmitState("done");
      redirectTimerRef.current = setTimeout(() => {
        redirectTimerRef.current = null;
        router.replace("/status/success");
      }, 420);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "already_voted") {
          router.replace("/status/already-voted");
          return;
        }
        if (
          err.code === "ballot_session_expired" ||
          err.code === "ballot_session_required"
        ) {
          router.replace("/");
          return;
        }
        if (
          err.code === "election_closed" ||
          err.code === "election_not_open" ||
          err.code === "csrf_invalid" ||
          err.code === "invalid_paslon" ||
          err.code === "validation_error" ||
          err.code === "too_many_requests"
        ) {
          submittingRef.current = false;
          setSubmitState("idle");
          setSubmitError(apiErrorMessage(err));
          return;
        }
        router.replace("/status/failed");
        return;
      }
      router.replace("/status/failed");
    }
  };

  return (
    <MobileShell className="bg-[#f6f8fb] flex flex-col">
      <div className="mx-auto w-full max-w-[1120px] flex-1 px-[20px] sm:px-[24px] md:px-[32px] pt-[32px] sm:pt-[42px] pb-[24px]">
        {/* Back button */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 400, damping: 28 }}
        >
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

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 28,
            delay: 0.04,
          }}
        >
          <h1 className="mt-[20px] text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[#17253a]">
            Pemilihan Ketua OSIS
          </h1>
          <p className="mt-[6px] text-[13px] font-normal leading-[1.45] text-[#4d617d]">
            Tap salah satu pasangan calon di bawah ini untuk memberikan suaramu.
          </p>
        </motion.div>

        {/* Candidate Selection Cards — 40ms stagger + Layout Animation */}
        {error ? (
          <div className="mt-[22px] rounded-[16px] border border-red-200 bg-red-50/60 px-[16px] py-[18px] text-center">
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
          </div>
        ) : !candidates ? (
          <div
            className="mt-[22px] grid grid-cols-1 md:grid-cols-3 gap-[14px] md:gap-[18px] lg:gap-[20px]"
            aria-busy="true"
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[178px] w-full animate-pulse rounded-[18px] border border-[#1c2e4a]/8 bg-white"
              />
            ))}
          </div>
        ) : candidates.length === 0 ? (
          <div className="mt-[22px] rounded-[16px] border border-[#1c2e4a]/10 bg-white px-[16px] py-[20px] text-center text-[13px] font-medium text-[#4d617d]">
            Belum ada pasangan calon yang terdaftar.
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Pilih Pasangan Calon"
            className="mt-[22px] grid grid-cols-1 md:grid-cols-3 gap-[14px] md:gap-[18px] lg:gap-[20px]"
          >
            {candidates.map((candidate, idx) => {
              const isSelected = selectedId === candidate.id;
              return (
                <motion.div
                  key={candidate.id}
                  layout
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 28,
                    delay: 0.08 + idx * 0.04,
                  }}
                  onClick={() => {
                    setUserSelection({ param: validParam, id: candidate.id });
                    setSubmitError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setUserSelection({ param: validParam, id: candidate.id });
                      setSubmitError("");
                    }
                  }}
                  className={`relative group flex flex-row md:flex-col items-stretch gap-[12px] sm:gap-[14px] rounded-[18px] p-[12px] md:p-[16px] cursor-pointer transition-colors duration-200 ${
                    isSelected
                      ? "bg-[#edf3fa] shadow-[0px_10px_24px_rgba(28,46,74,0.14)]"
                      : "bg-white border border-[#1c2e4a]/8 shadow-[0px_4px_12px_rgba(28,46,74,0.06)] hover:border-[#1c2e4a]/25"
                  }`}
                >
                  {/* Shared Layout Highlight Border glides between selected cards */}
                  {isSelected && (
                    <motion.span
                      layoutId="voting-selected-border"
                      transition={{
                        type: "spring",
                        stiffness: 440,
                        damping: 32,
                      }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[18px] border-[2px] border-[#1c2e4a]"
                    />
                  )}

                  {/* Photo */}
                  <div className="relative h-[144px] sm:h-[154px] w-[124px] sm:w-[160px] md:h-auto md:w-full md:aspect-[4/3] shrink-0 overflow-hidden rounded-[12px] bg-[#f3f6fa]">
                    {candidate.photo ? (
                      <img
                        src={candidate.photo}
                        alt={candidate.shortName}
                        className="size-full object-cover object-center pointer-events-none transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center px-[10px] text-center text-[12px] font-semibold text-[#4d617d]">
                        {candidate.label}
                      </div>
                    )}
                  </div>

                  {/* Info & actions */}
                  <div className="relative z-10 flex flex-1 flex-col justify-between min-w-0 py-[2px]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-semibold leading-[16px] tracking-[0.08em] transition-colors ${
                            isSelected ? "text-[#1c2e4a]" : "text-[#4d617d]"
                          }`}
                        >
                          {candidate.label}
                        </span>

                        {/* Radio indicator with gliding layoutId dot */}
                        <span
                          aria-hidden="true"
                          className={`relative flex size-[20px] shrink-0 items-center justify-center rounded-full border-[1.8px] transition-colors ${
                            isSelected
                              ? "border-[#1c2e4a]"
                              : "border-[#94a3b8]/70"
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="voting-radio-dot"
                              transition={{
                                type: "spring",
                                stiffness: 520,
                                damping: 28,
                              }}
                              className="size-[10px] rounded-full bg-[#1c2e4a]"
                            />
                          )}
                        </span>
                      </div>

                      <h2 className="mt-[4px] text-[16px] font-bold leading-[1.3] tracking-[-0.01em] text-[#17253a]">
                        {candidate.shortName}
                      </h2>

                      <p className="mt-[4px] text-[12.5px] font-normal leading-[1.4] text-[#41516a] line-clamp-3">
                        {candidate.tagline}
                      </p>
                    </div>

                    <Link
                      href={`/detail/${candidate.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-[10px] flex h-[38px] w-full items-center justify-center rounded-[10px] border border-[#c5d1e1] bg-white text-[12.5px] font-semibold text-[#1c2e4a] hover:bg-[#f3f6fa] active:scale-[0.98] transition"
                    >
                      Lihat detail
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Submit Footer with Rolling Number */}
      <div className="sticky bottom-0 z-20 bg-[#f6f8fb]/95 border-t border-[#1c2e4a]/8 px-[20px] sm:px-[24px] py-[16px]">
        <div className="mx-auto w-full md:max-w-[440px]">
          <motion.button
          type="button"
          disabled={!selectedCandidate}
          whileTap={selectedCandidate ? { scale: 0.98 } : undefined}
          transition={{ type: "spring", stiffness: 500, damping: 26 }}
          onClick={() => {
            setSubmitError("");
            setShowConfirm(true);
          }}
          className={`flex h-[54px] w-full items-center justify-center gap-[6px] rounded-[16px] text-[15px] font-bold leading-[22px] transition-colors duration-200 ${
            selectedCandidate
              ? "btn-shimmer bg-[#1c2e4a] text-white shadow-[0px_8px_20px_0px_rgba(28,46,74,0.26)] cursor-pointer hover:bg-[#16253c]"
              : "bg-[#cbd5e1] text-[#64748b] cursor-not-allowed"
          }`}
        >
          {selectedCandidate ? (
            <>
              <span>Kirim Suara — Paslon</span>
              <RollingNumber value={selectedCandidate.number} />
            </>
          ) : (
            <span>Pilih Paslon Terlebih Dahulu</span>
          )}
          </motion.button>
        </div>
      </div>

      {/* Confirmation Modal — Enter 250ms, Exit 150ms (AnimatePresence) */}
      <AnimatePresence>
        {showConfirm && selectedCandidate && (
          <motion.div
            key="confirm-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25 } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            onClick={() => {
              if (!isSubmitting) setShowConfirm(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c2e4ab3] px-[24px]"
          >
            <motion.div
              key="confirm-card"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
              }}
              exit={{
                opacity: 0,
                y: 12,
                scale: 0.96,
                transition: { duration: 0.15, ease: [0.4, 0, 1, 1] },
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[368px] rounded-[24px] bg-white px-[24px] py-[26px] shadow-[0px_18px_44px_rgba(28,46,74,0.28)] flex flex-col items-center"
            >
              {/* Warning Icon Badge */}
              <motion.div
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 460,
                  damping: 22,
                  delay: 0.06,
                }}
                className="flex h-[58px] w-[60px] items-center justify-center rounded-[14px] bg-[#fff2de]"
              >
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <path d="M12 9v4" />
                  <path d="M12 17h.01" />
                </svg>
              </motion.div>

              <h2
                id="confirm-title"
                className="mt-[16px] text-center text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#14243d]"
              >
                Konfirmasi Pilihan Anda
              </h2>

              <p className="mt-[8px] max-w-[290px] text-center text-[13.5px] font-normal leading-[1.5] text-[#42536a]">
                Suara yang sudah dikirim tidak dapat diubah kembali. Yakin
                memilih pasangan calon berikut?
              </p>

              {/* Selected Candidate Surface */}
              <div className="mt-[18px] flex w-full flex-col items-center justify-center rounded-[14px] bg-[#eaf0f8] px-[16px] py-[12px]">
                <span className="text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
                  {selectedCandidate.label}
                </span>
                <span className="mt-[2px] text-[17px] font-bold leading-[24px] text-[#1c2e4a]">
                  {selectedCandidate.shortName}
                </span>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-[12px] text-center text-[12px] font-medium leading-[1.45] text-red-600"
                >
                  {submitError}
                </p>
              )}

              {/* Modal Buttons with Morph on Confirm */}
              <div className="mt-[22px] flex w-full items-center justify-center gap-[12px]">
                {submitState === "idle" && (
                  <motion.button
                    layout
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setShowConfirm(false)}
                    className="flex h-[48px] w-[116px] shrink-0 items-center justify-center rounded-[12px] border border-[#1c2e4a]/30 bg-white text-[14px] font-semibold text-[#1c2e4a] cursor-pointer hover:bg-[#f3f6fa] transition-colors"
                  >
                    Kembali
                  </motion.button>
                )}

                <motion.button
                  layout
                  type="button"
                  disabled={isSubmitting}
                  whileTap={!isSubmitting ? { scale: 0.96 } : undefined}
                  transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  onClick={handleConfirmVote}
                  className={`flex h-[48px] items-center justify-center gap-[8px] text-[14px] font-bold text-white cursor-pointer transition-colors ${
                    submitState === "done"
                      ? "w-[48px] rounded-full bg-emerald-500 shadow-[0px_8px_20px_rgba(16,185,129,0.35)]"
                      : submitState === "loading"
                        ? "w-[180px] rounded-full bg-[#1c2e4a]"
                        : "btn-shimmer flex-1 rounded-[12px] bg-[#1c2e4a] hover:bg-[#16253c]"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {submitState === "idle" && (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14 }}
                      >
                        Ya, Kirim Suara
                      </motion.span>
                    )}

                    {submitState === "loading" && (
                      <motion.span
                        key="loading"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.14 }}
                        className="inline-flex items-center gap-[8px]"
                      >
                        <svg
                          className="size-[16px] animate-spin text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                          />
                          <path
                            className="opacity-90"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                          />
                        </svg>
                        <span>Mengirim...</span>
                      </motion.span>
                    )}

                    {submitState === "done" && (
                      <motion.svg
                        key="done"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 22,
                        }}
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-label="Terkirim"
                      >
                        <motion.path
                          d="M5 13l4 4L19 7"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.24, ease: "easeOut" }}
                        />
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobileShell>
  );
}

export default function VotingPage() {
  return (
    <Suspense
      fallback={
        <MobileShell className="bg-[#f6f8fb] flex items-center justify-center">
          <span className="text-[14px] text-[#41516a]">Memuat...</span>
        </MobileShell>
      }
    >
      <VotingContent />
    </Suspense>
  );
}
