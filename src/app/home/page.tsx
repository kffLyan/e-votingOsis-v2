import React from "react";
import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES } from "@/data/candidates";

export default function HomePage() {
  return (
    <MobileShell className="bg-white pb-[36px]">
      {/* Hero Banner */}
      <header className="relative h-[389px] w-full overflow-hidden bg-white">
        {/* School background photo */}
        <div className="absolute inset-x-0 top-0 h-[365px] overflow-hidden bg-[#1c2e4a]">
          <img
            src="/assets/school-bg.png"
            alt="SMK Budi Bakti Ciwidey"
            className="anim-hero-settle absolute h-[261.89%] left-[-0.07%] top-[-90.22%] w-[162.6%] max-w-none pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#1c2e4a] via-[#1c2e4a]/75 to-[#1c2e4a]/15"
          />
        </div>

        {/* Decorative bottom waves */}
        <img
          src="/assets/hero-wave-1.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-[-2px] top-[191px] h-[178px] w-[446px] max-w-none"
        />
        <img
          src="/assets/hero-wave-2.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-[-2px] top-[250px] h-[140px] w-[446.24px] max-w-none"
        />

        {/* Top bar: School identity + Guide shortcut */}
        <div
          className="anim-enter relative z-10 flex items-center justify-between px-[24px] pt-[54px]"
          style={{ "--delay": "40ms" } as React.CSSProperties}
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

          <Link
            href="/guide"
            aria-label="Lihat Panduan Pemilihan"
            className="inline-flex items-center gap-[5px] rounded-full bg-white/15 border border-white/25 px-[12px] py-[6px] text-[12px] font-medium text-white hover:bg-white/25 active:scale-95 transition"
          >
            <span>Panduan</span>
          </Link>
        </div>

        {/* Welcome text */}
        <div
          className="anim-enter relative z-10 px-[24px] pt-[110px]"
          style={{ "--delay": "120ms" } as React.CSSProperties}
        >
          <h1 className="text-[31px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white">
            Halo, BBC Rangers!
          </h1>
          <p className="mt-[6px] max-w-[310px] text-[13.5px] font-normal leading-[1.45] text-white/90">
            Gunakan hak suaramu untuk menentukan masa depan OSIS sekolah kita.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 bg-white px-[24px] pt-[10px]">
        {/* Info Banner */}
        <div
          className="anim-enter flex items-center gap-[14px] rounded-[14px] border border-[#1c2e4a]/15 bg-[#f4f7fb] px-[16px] py-[14px]"
          style={{ "--delay": "180ms" } as React.CSSProperties}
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
        </div>

        {/* Section Heading */}
        <div
          className="anim-enter"
          style={{ "--delay": "230ms" } as React.CSSProperties}
        >
          <h2 className="mt-[22px] text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#17253a]">
            Pemilihan Ketua OSIS
          </h2>
          <p className="mt-[4px] text-[13px] font-normal leading-[1.45] text-[#4d617d]">
            Pelajari profil tiap pasangan calon sebelum menentukan pilihanmu.
          </p>
        </div>

        {/* Candidate List */}
        <div className="mt-[20px] flex flex-col gap-[16px]">
          {CANDIDATES.map((candidate, idx) => (
            <Link
              key={candidate.id}
              href={`/detail/${candidate.id}`}
              style={
                { "--delay": `${280 + idx * 80}ms` } as React.CSSProperties
              }
              className="anim-enter group flex h-[176px] w-full overflow-hidden rounded-[16px] border border-[#1c2e4a]/8 bg-white shadow-[0px_6px_18px_0px_rgba(28,46,74,0.07)] hover:border-[#1c2e4a]/25 hover:shadow-[0px_12px_28px_0px_rgba(28,46,74,0.13)] hover:-translate-y-[2px] active:scale-[0.985] transition-all duration-200"
            >
              <div className="relative h-full w-[176px] shrink-0 overflow-hidden bg-[#f3f6fa]">
                <img
                  src={candidate.photo}
                  alt={candidate.shortName}
                  className={`absolute max-w-none pointer-events-none transition-transform duration-500 ease-out group-hover:scale-[1.05] ${candidate.homeImgClass}`}
                />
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
            </Link>
          ))}
        </div>

        {/* Direct CTA to Voting */}
        <div
          className="anim-enter"
          style={{ "--delay": "520ms" } as React.CSSProperties}
        >
          <Link
            href="/voting"
            className="btn-shimmer mt-[24px] flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] hover:-translate-y-[1px] active:scale-[0.98] transition-all duration-200"
          >
            Pilih Paslon Sekarang
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
