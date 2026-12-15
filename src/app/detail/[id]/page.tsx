import React, { Suspense } from "react";
import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES, getCandidateById } from "@/data/candidates";

export function generateStaticParams() {
  return CANDIDATES.map((c) => ({ id: c.id }));
}

async function DetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const candidate = getCandidateById(id);

  return (
    <MobileShell className="bg-[#f6f8fb] flex flex-col">
      {/* Hero portrait */}
      <div className="relative h-[365px] w-full overflow-hidden">
        <img
          src={candidate.photo}
          alt={candidate.shortName}
          className={`anim-hero-settle absolute max-w-none pointer-events-none ${candidate.detailImgClass}`}
        />

        {/* Portrait bottom fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[180px] bg-gradient-to-t from-[#f6f8fb] via-[#f6f8fb80] via-[55%] to-[#f6f8fb00]"
        />

        {/* Top bar: Back button + quick candidate switcher */}
        <div
          className="anim-enter absolute inset-x-[24px] top-[42px] z-10 flex items-center justify-between"
          style={{ "--delay": "40ms" } as React.CSSProperties}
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

          <nav
            aria-label="Pindah Paslon"
            className="flex items-center gap-[6px] rounded-full bg-white/90 p-[4px] shadow-[0px_4px_14px_rgba(28,46,74,0.14)]"
          >
            {CANDIDATES.map((item) => {
              const active = item.id === candidate.id;
              return (
                <Link
                  key={item.id}
                  href={`/detail/${item.id}`}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-[32px] min-w-[36px] items-center justify-center rounded-full px-[10px] text-[12px] font-bold transition-all duration-200 ${
                    active
                      ? "bg-[#1c2e4a] text-white shadow-sm scale-[1.03]"
                      : "text-[#4d617d] hover:bg-[#eaf0f8] hover:text-[#1c2e4a]"
                  }`}
                >
                  {item.number}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Candidate number badge */}
        <div
          className="anim-badge-spring absolute right-[24px] top-[253px] z-10 flex h-[64px] w-[78px] items-center justify-center rounded-[18px] bg-[#1c2e4a] drop-shadow-[0px_8px_16px_rgba(28,46,74,0.24)]"
          style={{ "--delay": "140ms" } as React.CSSProperties}
        >
          <span
            className="text-[35px] font-bold leading-[46px] tracking-[-1.2px] text-white"
            style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
          >
            {candidate.number}
          </span>
        </div>
      </div>

      {/* Content cards */}
      <div className="relative z-10 -mt-[29px] flex flex-1 flex-col gap-[16px] px-[24px] pb-[28px]">
        {/* Candidate identity card */}
        <section
          className="anim-enter rounded-[18px] bg-white p-[20px] shadow-[0px_8px_20px_rgba(28,46,74,0.08)]"
          style={{ "--delay": "100ms" } as React.CSSProperties}
        >
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
            {candidate.label}
          </p>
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
        <section
          className="anim-enter rounded-[18px] bg-[#eaf0f8] p-[20px]"
          style={{ "--delay": "180ms" } as React.CSSProperties}
        >
          <h2 className="text-[20px] font-bold leading-tight tracking-[-0.01em] text-[#1c2e4a]">
            Visi
          </h2>
          <p className="mt-[10px] text-[14px] font-normal leading-[1.6] text-[#334155]">
            {candidate.visi}
          </p>
        </section>

        {/* Mission card */}
        <section
          className="anim-enter rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]"
          style={{ "--delay": "260ms" } as React.CSSProperties}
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
        </section>

        {/* Program Kerja card */}
        <section
          className="anim-enter rounded-[18px] bg-white p-[20px] shadow-[0px_4px_14px_rgba(28,46,74,0.05)]"
          style={{ "--delay": "340ms" } as React.CSSProperties}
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
        </section>
      </div>

      {/* Sticky Bottom CTA */}
      <div className="sticky bottom-0 z-20 bg-[#f6f8fb]/95 border-t border-[#1c2e4a]/8 px-[24px] py-[16px]">
        <Link
          href={`/voting?selected=${candidate.id}`}
          className="btn-shimmer flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] hover:-translate-y-[1px] active:scale-[0.98] transition-all duration-200"
        >
          Pilih Paslon {candidate.number}
        </Link>
      </div>
    </MobileShell>
  );
}

export default function DetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <MobileShell className="bg-[#f6f8fb] flex items-center justify-center">
          <span className="text-[14px] text-[#41516a]">Memuat...</span>
        </MobileShell>
      }
    >
      <DetailContent params={params} />
    </Suspense>
  );
}
