"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES, getCandidateById } from "@/data/candidates";

function VotingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSelected = searchParams.get("selected") ?? "01";

  const [selectedId, setSelectedId] = useState<string>(
    CANDIDATES.some((c) => c.id === initialSelected) ? initialSelected : "01"
  );
  const [showConfirm, setShowConfirm] = useState(false);

  const selectedCandidate = getCandidateById(selectedId);

  return (
    <MobileShell className="bg-[#f6f8fb] flex flex-col px-[24px] pt-[42px] pb-[52px]">
      {/* Back button */}
      <Link
        href="/home"
        aria-label="Kembali ke beranda"
        className="block size-[49px] hover:opacity-90 active:scale-95 transition"
      >
        <img
          src="/assets/btn-back.svg"
          alt=""
          className="size-full max-w-none"
        />
      </Link>

      {/* Header */}
      <h1 className="mt-[21px] text-[30px] font-bold leading-[36px] tracking-[-0.9px] text-[#17253a]">
        Pemilihan Ketua OSIS
      </h1>
      <p className="mt-[6px] text-[13px] font-normal leading-[20px] text-[#41516a]">
        Pemilihan Ketua OSIS periode 2027/2028 sedang berlangsung
      </p>

      {/* Candidate Selection Cards */}
      <div
        role="radiogroup"
        aria-label="Pilih Pasangan Calon"
        className="mt-[26px] flex flex-col gap-[14px]"
      >
        {CANDIDATES.map((candidate) => {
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
              className={`flex items-stretch gap-[14px] rounded-[16px] p-[12px] cursor-pointer transition ${
                isSelected
                  ? "bg-[#edf2f9] border-[1.5px] border-[#1c2e4a] shadow-[0px_4px_10px_0px_#1c2e4a1a]"
                  : "bg-white border-[1.5px] border-transparent shadow-[0px_4px_10px_0px_#0000001a] hover:border-[#c5d1e1]"
              }`}
            >
              {/* Photo */}
              <div className="relative h-[154px] w-[178px] shrink-0 overflow-hidden rounded-[12px] bg-[#f3f6fa]">
                <img
                  src={candidate.photo}
                  alt={candidate.shortName}
                  className={`absolute max-w-none pointer-events-none ${candidate.votingImgClass}`}
                />
              </div>

              {/* Info & actions */}
              <div className="flex flex-1 flex-col justify-between min-w-0 py-[2px]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold leading-[16px] tracking-[0.9px] text-[#4d617d]">
                      {candidate.label}
                    </span>
                    <img
                      src={
                        isSelected
                          ? "/assets/radio-selected.svg"
                          : "/assets/radio-unselected.svg"
                      }
                      alt=""
                      aria-hidden="true"
                      className="size-[18px] shrink-0"
                    />
                  </div>

                  <h2 className="mt-[4px] text-[17px] font-bold leading-[23px] tracking-[-0.35px] text-[#17253a]">
                    {candidate.shortName}
                  </h2>

                  <p className="mt-[4px] text-[13px] font-normal leading-[18px] text-[#41516a]">
                    {candidate.tagline}
                  </p>
                </div>

                <Link
                  href={`/detail/${candidate.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-[10px] flex h-[39px] w-full items-center justify-center rounded-[10px] border border-[#c5d1e1] bg-white text-[13px] font-semibold leading-[20px] text-[#1c2e4a] hover:bg-[#f3f6fa] transition"
                >
                  Lihat detail
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Submit Vote Button */}
      <div className="mt-auto pt-[32px]">
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_4px_10px_0px_#1c2e4a21] text-[15px] font-bold leading-[22px] text-white cursor-pointer hover:bg-[#16253c] active:scale-[0.99] transition"
        >
          Kirim Suara
        </button>
      </div>

      {/* Confirmation Modal (Figma 2036:114) */}
      {showConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c2e4ab3] px-[24px]"
        >
          <div className="w-full max-w-[368px] rounded-[24px] bg-white px-[24px] py-[24px] shadow-[0px_4px_10px_0px_#0000001a] flex flex-col items-center">
            {/* Warning Icon Badge */}
            <div className="flex h-[57px] w-[60px] items-center justify-center rounded-[10px] bg-[#fff2de]">
              <svg
                width="38"
                height="38"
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
              className="mt-[16px] text-center text-[23px] font-bold leading-[30px] tracking-[-0.4px] text-[#14243d]"
            >
              Konfirmasi Pilihan Anda
            </h2>

            <p className="mt-[8px] max-w-[296px] text-center text-[14px] font-normal leading-[21px] text-[#42536a]">
              Apakah Anda yakin ingin memberikan suara kepada pasangan calon
              berikut?
            </p>

            {/* Selected Candidate Surface */}
            <div className="mt-[20px] flex h-[50px] w-full items-center justify-center rounded-[12px] bg-[#dce5f0]">
              <span className="text-[17px] font-bold leading-[24px] text-[#1c2e4a]">
                Paslon {selectedCandidate.number}
              </span>
            </div>

            {/* Modal Buttons */}
            <div className="mt-[22px] flex w-full items-center gap-[12px]">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex h-[48px] w-[124px] shrink-0 items-center justify-center rounded-[12px] border border-[#1c2e4a] bg-white text-[14px] font-bold leading-[20px] text-[#1c2e4a] cursor-pointer hover:bg-[#f3f6fa] transition"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => router.push("/status/success")}
                className="flex h-[48px] flex-1 items-center justify-center rounded-[12px] bg-[#1c2e4a] text-[14px] font-bold leading-[20px] text-white cursor-pointer hover:bg-[#16253c] transition"
              >
                Kirim Suara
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
