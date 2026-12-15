import React, { Suspense } from "react";
import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

type StatusType = "success" | "failed" | "already-voted";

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
    badgeText: string;
    badgeClass: string;
    dotClass: string;
    title: string;
    subtitle: string;
    icon: "success" | "failed" | "warning";
    haloClass: string;
    rippleClass: string;
    details: Array<{ label: string; value: string }>;
  }
> = {
  success: {
    badgeText: "SUARA TERCATAT",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
    title: "Suara Anda sudah tercatat!",
    subtitle:
      "Terima kasih telah menggunakan hak pilihmu pada Pemilihan Ketua OSIS.",
    icon: "success",
    haloClass: "ring-[12px] ring-emerald-500/12",
    rippleClass: "border-emerald-400/50",
    details: [
      { label: "Status", value: "Berhasil Disimpan" },
      { label: "Periode", value: "OSIS 2027/2028" },
      { label: "Waktu", value: "2026-12-14 07:30:00 WIB" },
    ],
  },
  failed: {
    badgeText: "GAGAL MENYIMPAN",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    dotClass: "bg-red-500",
    title: "Gagal mencatat suara",
    subtitle:
      "Terjadi kendala saat menyimpan suara. Silakan coba lagi atau hubungi panitia.",
    icon: "failed",
    haloClass: "ring-[12px] ring-red-500/12",
    rippleClass: "border-red-400/40",
    details: [
      { label: "Status", value: "Gagal Diproses" },
      { label: "Waktu", value: "2026-12-14 07:30:00 WIB" },
      { label: "Bantuan", value: "Hubungi Panitia MPK" },
    ],
  },
  "already-voted": {
    badgeText: "TOKEN TERPAKAI",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    title: "Anda sudah melakukan vote sebelumnya",
    subtitle:
      "Setiap siswa hanya memiliki satu hak suara. Token ini tidak bisa digunakan lagi.",
    icon: "warning",
    haloClass: "ring-[12px] ring-amber-500/15",
    rippleClass: "border-amber-400/40",
    details: [
      { label: "Status", value: "Sudah Memilih" },
      { label: "Ketentuan", value: "1 Token = 1 Hak Suara" },
      { label: "Bantuan", value: "Hubungi Panitia MPK" },
    ],
  },
};

export function generateStaticParams() {
  return [{ type: "success" }, { type: "failed" }, { type: "already-voted" }];
}

async function StatusContent({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const key: StatusType =
    type === "failed" || type === "already-voted" ? type : "success";
  const config = STATUS_CONFIG[key];

  return (
    <MobileShell className="bg-[#f3f6fa] flex flex-col justify-between px-[24px] pt-[52px] pb-[40px]">
      <BgCircles />

      {/* Header */}
      <header
        className="anim-enter relative z-10 text-center"
        style={{ "--delay": "20ms" } as React.CSSProperties}
      >
        <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
          SMK BUDI BAKTI CIWIDEY
        </p>
        <h1 className="mt-[2px] text-[22px] font-bold leading-normal tracking-[-0.01em] text-[#17253a]">
          Konfirmasi
        </h1>
      </header>

      {/* Elevated Status Card */}
      <section
        className="anim-enter relative z-10 my-[24px] w-full overflow-hidden rounded-[24px] bg-white px-[22px] py-[28px] shadow-[0px_14px_36px_rgba(28,46,74,0.1)] flex flex-col items-center text-center"
        style={{ "--delay": "90ms" } as React.CSSProperties}
      >
        {/* Minimalist celebration confetti on Success */}
        {config.icon === "success" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[190px] overflow-hidden"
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

        <span
          className={`anim-badge-spring relative z-10 inline-flex items-center gap-[6px] rounded-full border px-[12px] py-[4px] text-[11px] font-semibold tracking-[0.05em] ${config.badgeClass}`}
          style={{ "--delay": "150ms" } as React.CSSProperties}
        >
          <span className={`size-[6px] rounded-full ${config.dotClass}`} />
          {config.badgeText}
        </span>

        {/* Animated Status Icon */}
        <div
          className={`relative z-10 mt-[26px] flex size-[92px] items-center justify-center rounded-full ${config.haloClass} ${
            config.icon === "success" ? "anim-badge-spring" : "anim-shake"
          }`}
          style={{ "--delay": "200ms" } as React.CSSProperties}
        >
          {config.icon === "success" && (
            <span
              aria-hidden="true"
              className={`anim-halo-ripple pointer-events-none absolute inset-0 rounded-full border-2 ${config.rippleClass}`}
            />
          )}

          {config.icon === "success" && (
            <img
              src="/assets/status-success.svg"
              alt="Berhasil"
              className="relative z-10 size-[92px]"
            />
          )}

          {config.icon === "failed" && (
            <img
              src="/assets/status-failed.svg"
              alt="Gagal"
              className="relative z-10 size-[92px]"
            />
          )}

          {config.icon === "warning" && (
            <>
              <img
                src="/assets/status-warning-circle.svg"
                alt="Peringatan"
                className="relative z-10 size-[92px]"
              />
              <img
                src="/assets/status-warning-mark.svg"
                alt=""
                aria-hidden="true"
                className="absolute z-10 h-[41px] w-[6px]"
              />
            </>
          )}
        </div>

        <h2
          className="anim-enter relative z-10 mt-[26px] text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#17253a]"
          style={{ "--delay": "240ms" } as React.CSSProperties}
        >
          {config.title}
        </h2>

        <p
          className="anim-enter relative z-10 mt-[8px] max-w-[290px] text-[13px] font-normal leading-[1.55] text-[#4d617d]"
          style={{ "--delay": "300ms" } as React.CSSProperties}
        >
          {config.subtitle}
        </p>

        {/* Structured summary box */}
        <div
          className="anim-enter relative z-10 mt-[22px] w-full rounded-[16px] bg-[#f4f7fb] border border-[#1c2e4a]/6 px-[16px] py-[12px] divide-y divide-[#1c2e4a]/8 text-left"
          style={{ "--delay": "360ms" } as React.CSSProperties}
        >
          {config.details.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-[12px] py-[8px] first:pt-0 last:pb-0"
            >
              <span className="text-[12px] font-medium text-[#64748b]">
                {row.label}
              </span>
              <span className="text-[12.5px] font-semibold text-[#17253a] text-right">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div
        className="anim-enter relative z-10"
        style={{ "--delay": "420ms" } as React.CSSProperties}
      >
        <Link
          href="/"
          className="btn-shimmer flex h-[52px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-normal text-white hover:bg-[#16253c] hover:-translate-y-[1px] active:scale-[0.98] transition-all duration-200"
        >
          Masuk Kembali
        </Link>
      </div>
    </MobileShell>
  );
}

export default function StatusPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  return (
    <Suspense
      fallback={
        <MobileShell className="bg-[#f3f6fa] flex items-center justify-center">
          <span className="text-[14px] text-[#41516a]">Memuat...</span>
        </MobileShell>
      }
    >
      <StatusContent params={params} />
    </Suspense>
  );
}
