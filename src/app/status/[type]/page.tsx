import { Suspense } from "react";
import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

type StatusType = "success" | "failed" | "already-voted";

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
      <header className="relative z-10 text-center">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4d617d]">
          SMK BUDI BAKTI CIWIDEY
        </p>
        <h1 className="mt-[2px] text-[22px] font-bold leading-normal tracking-[-0.01em] text-[#17253a]">
          Konfirmasi
        </h1>
      </header>

      {/* Elevated Status Card */}
      <section className="relative z-10 my-[24px] w-full rounded-[24px] bg-white px-[22px] py-[28px] shadow-[0px_12px_32px_rgba(28,46,74,0.09)] flex flex-col items-center text-center">
        <span
          className={`inline-flex items-center gap-[6px] rounded-full border px-[12px] py-[4px] text-[11px] font-semibold tracking-[0.05em] ${config.badgeClass}`}
        >
          <span className={`size-[6px] rounded-full ${config.dotClass}`} />
          {config.badgeText}
        </span>

        <div
          className={`relative mt-[26px] flex size-[92px] items-center justify-center rounded-full ${config.haloClass}`}
        >
          {config.icon === "success" && (
            <img
              src="/assets/status-success.svg"
              alt="Berhasil"
              className="size-[92px]"
            />
          )}

          {config.icon === "failed" && (
            <img
              src="/assets/status-failed.svg"
              alt="Gagal"
              className="size-[92px]"
            />
          )}

          {config.icon === "warning" && (
            <>
              <img
                src="/assets/status-warning-circle.svg"
                alt="Peringatan"
                className="size-[92px]"
              />
              <img
                src="/assets/status-warning-mark.svg"
                alt=""
                aria-hidden="true"
                className="absolute h-[41px] w-[6px]"
              />
            </>
          )}
        </div>

        <h2 className="mt-[26px] text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#17253a]">
          {config.title}
        </h2>

        <p className="mt-[8px] max-w-[290px] text-[13px] font-normal leading-[1.55] text-[#4d617d]">
          {config.subtitle}
        </p>

        {/* Structured summary box */}
        <div className="mt-[22px] w-full rounded-[16px] bg-[#f4f7fb] border border-[#1c2e4a]/6 px-[16px] py-[12px] divide-y divide-[#1c2e4a]/8 text-left">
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
      <div className="relative z-10">
        <Link
          href="/"
          className="flex h-[52px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_6px_16px_0px_rgba(28,46,74,0.22)] text-[15px] font-semibold leading-normal text-white hover:bg-[#16253c] active:scale-[0.99] transition"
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
