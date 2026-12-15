"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES, getCandidateById } from "@/data/candidates";

function VotingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramSelected = searchParams.get("selected");
  const validParam =
    paramSelected && CANDIDATES.some((c) => c.id === paramSelected)
      ? paramSelected
      : null;

  const [selectedId, setSelectedId] = useState<string | null>(validParam);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCandidate = selectedId ? getCandidateById(selectedId) : null;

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

  const handleConfirmVote = () => {
    if (!selectedCandidate || isSubmitting) return;
    setIsSubmitting(true);
    setTimeout(() => {
      router.push("/status/success");
    }, 550);
  };

  return (
    <MobileShell className="bg-[#f6f8fb] flex flex-col">
      <div className="flex-1 px-[24px] pt-[42px] pb-[24px]">
        {/* Back button */}
        <div
          className="anim-enter"
          style={{ "--delay": "20ms" } as React.CSSProperties}
        >
          <Link
            href="/home"
            aria-label="Kembali ke beranda"
            className="relative block size-[49px] hover:opacity-90 active:scale-95 transition"
          >
            <div className="absolute inset-[-12.24%_-18.37%_-24.49%_-18.37%] pointer-events-none">
              <img
                src="/assets/btn-back.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </Link>
        </div>

        {/* Header */}
        <div
          className="anim-enter"
          style={{ "--delay": "80ms" } as React.CSSProperties}
        >
          <h1 className="mt-[20px] text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[#17253a]">
            Pemilihan Ketua OSIS
          </h1>
          <p className="mt-[6px] text-[13px] font-normal leading-[1.45] text-[#4d617d]">
            Tap salah satu pasangan calon di bawah ini untuk memberikan suaramu.
          </p>
        </div>

        {/* Candidate Selection Cards */}
        <div
          role="radiogroup"
          aria-label="Pilih Pasangan Calon"
          className="mt-[22px] flex flex-col gap-[14px]"
        >
          {CANDIDATES.map((candidate, idx) => {
            const isSelected = selectedId === candidate.id;
            return (
              <div
                key={candidate.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => setSelectedId(candidate.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(candidate.id);
                  }
                }}
                style={
                  { "--delay": `${140 + idx * 80}ms` } as React.CSSProperties
                }
                className={`anim-enter group flex items-stretch gap-[14px] rounded-[18px] p-[12px] cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? "bg-[#edf3fa] border-[1.5px] border-[#1c2e4a] shadow-[0px_10px_24px_rgba(28,46,74,0.14)] -translate-y-[1px]"
                    : "bg-white border-[1.5px] border-[#1c2e4a]/8 shadow-[0px_4px_12px_rgba(28,46,74,0.06)] hover:border-[#1c2e4a]/30 hover:-translate-y-[1px]"
                }`}
              >
                {/* Photo */}
                <div className="relative h-[154px] w-[166px] shrink-0 overflow-hidden rounded-[12px] bg-[#f3f6fa]">
                  <img
                    src={candidate.photo}
                    alt={candidate.shortName}
                    className={`absolute max-w-none pointer-events-none transition-transform duration-500 ease-out group-hover:scale-[1.04] ${candidate.votingImgClass}`}
                  />
                </div>

                {/* Info & actions */}
                <div className="flex flex-1 flex-col justify-between min-w-0 py-[2px]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold leading-[16px] tracking-[0.08em] transition-colors ${
                          isSelected ? "text-[#1c2e4a]" : "text-[#4d617d]"
                        }`}
                      >
                        {candidate.label}
                      </span>
                      <img
                        key={isSelected ? "on" : "off"}
                        src={
                          isSelected
                            ? "/assets/radio-selected.svg"
                            : "/assets/radio-unselected.svg"
                        }
                        alt=""
                        aria-hidden="true"
                        className={`size-[18px] shrink-0 ${
                          isSelected ? "anim-radio-pop" : ""
                        }`}
                      />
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
              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Submit Footer */}
      <div className="sticky bottom-0 z-20 bg-[#f6f8fb]/95 border-t border-[#1c2e4a]/8 px-[24px] py-[16px]">
        <button
          type="button"
          disabled={!selectedCandidate}
          onClick={() => setShowConfirm(true)}
          className={`flex h-[54px] w-full items-center justify-center rounded-[16px] text-[15px] font-bold leading-[22px] transition-all duration-200 ${
            selectedCandidate
              ? "btn-shimmer bg-[#1c2e4a] text-white shadow-[0px_8px_20px_0px_rgba(28,46,74,0.26)] cursor-pointer hover:bg-[#16253c] hover:-translate-y-[1px] active:scale-[0.98]"
              : "bg-[#cbd5e1] text-[#64748b] cursor-not-allowed"
          }`}
        >
          {selectedCandidate
            ? `Kirim Suara — Paslon ${selectedCandidate.number}`
            : "Pilih Paslon Terlebih Dahulu"}
        </button>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && selectedCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          onClick={() => {
            if (!isSubmitting) setShowConfirm(false);
          }}
          className="anim-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#1c2e4ab3] px-[24px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-[368px] rounded-[24px] bg-white px-[24px] py-[26px] shadow-[0px_18px_44px_rgba(28,46,74,0.28)] flex flex-col items-center"
          >
            {/* Warning Icon Badge */}
            <div
              className="anim-badge-spring flex h-[58px] w-[60px] items-center justify-center rounded-[14px] bg-[#fff2de]"
              style={{ "--delay": "60ms" } as React.CSSProperties}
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
            </div>

            <h2
              id="confirm-title"
              className="mt-[16px] text-center text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#14243d]"
            >
              Konfirmasi Pilihan Anda
            </h2>

            <p className="mt-[8px] max-w-[290px] text-center text-[13.5px] font-normal leading-[1.5] text-[#42536a]">
              Suara yang sudah dikirim tidak dapat diubah kembali. Yakin memilih
              pasangan calon berikut?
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

            {/* Modal Buttons */}
            <div className="mt-[22px] flex w-full items-center gap-[12px]">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirm(false)}
                className="flex h-[48px] w-[116px] shrink-0 items-center justify-center rounded-[12px] border border-[#1c2e4a]/30 bg-white text-[14px] font-semibold text-[#1c2e4a] cursor-pointer hover:bg-[#f3f6fa] active:scale-[0.98] disabled:opacity-50 transition"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmVote}
                className="btn-shimmer flex h-[48px] flex-1 items-center justify-center gap-[8px] rounded-[12px] bg-[#1c2e4a] text-[14px] font-bold text-white cursor-pointer hover:bg-[#16253c] active:scale-[0.98] disabled:opacity-85 transition"
              >
                {isSubmitting ? (
                  <>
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
                  </>
                ) : (
                  "Ya, Kirim Suara"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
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
