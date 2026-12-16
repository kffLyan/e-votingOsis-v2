"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAdmin } from "@/components/admin/AdminContext";
import { VOTE_ACQUISITION } from "@/data/admin";

const Y_PERCENT_TICKS = [100, 75, 50, 25, 0];

const BAR_STYLES: Record<
  string,
  { gradient: string; text: string; pill: string; ring: string }
> = {
  "01": {
    gradient: "linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)",
    text: "#1d4ed8",
    pill: "#1c2e4a",
    ring: "#dbeafe",
  },
  "02": {
    gradient: "linear-gradient(180deg, #22c55e 0%, #15803d 100%)",
    text: "#15803d",
    pill: "#15803d",
    ring: "#dcfce7",
  },
  "03": {
    gradient: "linear-gradient(180deg, #f59e0b 0%, #d97706 100%)",
    text: "#b45309",
    pill: "#d97706",
    ring: "#fef3c7",
  },
};

export default function ProyektorView() {
  const { paslonList } = useAdmin();
  const [clock, setClock] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if fullscreen is blocked
    }
  };

  const totalVotes = VOTE_ACQUISITION.reduce((acc, v) => acc + v.votes, 0);
  const maxVotes = Math.max(...VOTE_ACQUISITION.map((v) => v.votes));
  const leadingVote =
    VOTE_ACQUISITION.find((v) => v.votes === maxVotes) ?? VOTE_ACQUISITION[0];
  const leadingPaslon = paslonList.find((p) => p.nomor === leadingVote.paslon);
  const leadingPct =
    totalVotes > 0 ? ((leadingVote.votes / totalVotes) * 100).toFixed(1) : "0.0";

  const totalDpt = 1000;
  const suaraMasuk = 500;
  const sisaBelumMemilih = totalDpt - suaraMasuk;
  const partisipasiPct = Math.round((suaraMasuk / totalDpt) * 100);

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f3f6fa] px-5 py-4 text-[#1c2e4a] sm:px-8 lg:h-screen lg:overflow-hidden">
      {/* Top Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/logo-bebesye.png"
            alt="Logo SMK Budi Bakti Ciwidey"
            className="size-11 shrink-0 object-contain"
          />
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4ef] bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1c2e4a]">
              <span className="size-1.5 rounded-full bg-[#16a34a]" />
              <span>Layar Proyektor TPS &bull; Real-Time</span>
            </div>
            <h1 className="mt-0.5 text-[20px] font-bold tracking-tight text-[#1c2e4a] sm:text-[22px]">
              Rekapitulasi Hasil Suara Pemilihan OSIS
            </h1>
            <p className="text-[11.5px] text-[#4d617d]">
              SMK Budi Bakti Ciwidey &bull; Masa Bakti 2027/2028
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/dashboard"
            className="inline-flex h-[34px] items-center rounded-[8px] border border-[#dce4ef] bg-white px-3.5 text-[12px] font-semibold text-[#1c2e4a] transition hover:bg-[#f7f9fc]"
          >
            &larr; Panel Admin
          </Link>
          {clock && (
            <div className="inline-flex h-[34px] items-center rounded-[8px] border border-[#dce4ef] bg-white px-3.5 text-[12px] font-semibold tabular-nums text-[#1c2e4a]">
              {clock} WIB
            </div>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-[34px] cursor-pointer items-center rounded-[8px] bg-[#1c2e4a] px-4 text-[12px] font-semibold text-white transition hover:bg-[#2a4369]"
          >
            {isFullscreen ? "Keluar Fullscreen" : "Layar Penuh"}
          </button>
        </div>
      </header>

      {/* 4 Summary KPI Cards */}
      <section className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Total DPT
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#1c2e4a]">
            {totalDpt.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-[#6b7d96]">Hak Suara Terdaftar</p>
        </div>

        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Suara Masuk
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#2563eb]">
            {suaraMasuk.toLocaleString("id-ID")}
          </p>
          <p className="text-[11px] text-[#6b7d96]">
            Sisa {sisaBelumMemilih.toLocaleString("id-ID")} belum memilih
          </p>
        </div>

        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Tingkat Partisipasi
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#1c2e4a]">
            {partisipasiPct}%
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e9eff7]">
            <div
              className="h-full rounded-full bg-[#16a34a]"
              style={{ width: `${partisipasiPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-[12px] border border-[#fde68a] bg-[#fffbeb] px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#b45309]">
            Unggul Sementara
          </p>
          <p className="mt-0.5 text-[18px] font-extrabold leading-tight text-[#1c2e4a]">
            Paslon {leadingVote.paslon} ({leadingPct}%)
          </p>
          <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#4d617d]">
            {leadingPaslon
              ? `${leadingPaslon.ketua.nama} & ${leadingPaslon.wakil.nama}`
              : leadingVote.label}
          </p>
        </div>
      </section>

      {/* Main Chart Card */}
      <main className="my-3 flex min-h-0 flex-1 flex-col justify-between rounded-[16px] border border-[#e4ebf3] bg-white px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[16px] font-bold text-[#1c2e4a]">
              Diagram Perolehan Suara Pasangan Calon
            </h2>
            <p className="text-[11.5px] text-[#6b7d96]">
              Persentase dihitung dari total suara sah yang telah masuk ke sistem
            </p>
          </div>
          <span className="w-fit rounded-full border border-[#dce4ef] bg-[#f7f9fc] px-3 py-1 text-[11.5px] font-semibold text-[#1c2e4a]">
            {paslonList.length} Pasangan Calon
          </span>
        </div>

        {/* Chart + Aligned Candidate Cards */}
        <div className="mt-4 flex min-h-0 flex-1 flex-col justify-end">
          <div className="relative flex flex-1 items-end gap-3 pt-16">
            {/* Y-axis */}
            <div className="flex h-[210px] w-9 shrink-0 flex-col justify-between text-right text-[11px] font-medium tabular-nums text-[#6b7d96]">
              {Y_PERCENT_TICKS.map((t) => (
                <span key={t} className="leading-none">
                  {t}%
                </span>
              ))}
            </div>

            {/* Plot area (exact 0-100% height = 210px) */}
            <div className="relative h-[210px] flex-1">
              {/* Horizontal dashed grid lines */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {Y_PERCENT_TICKS.map((t, idx) => (
                  <div
                    key={t}
                    className={`relative w-full border-t ${
                      idx === Y_PERCENT_TICKS.length - 1
                        ? "border-[#cbd5e1]"
                        : "border-dashed border-[#e4ebf3]"
                    }`}
                  >
                    {t === 50 && (
                      <span className="absolute right-0 -top-2.5 hidden rounded border border-[#dce4ef] bg-white px-2 py-0.5 text-[10px] font-medium text-[#6b7d96] sm:inline-block">
                        Garis Mayoritas
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* 3 Bars positioned accurately on 0-100% scale */}
              <div className="relative z-10 grid h-full grid-cols-3 gap-4 px-2 sm:gap-6 sm:px-6">
                {VOTE_ACQUISITION.map((vote, idx) => {
                  const pct =
                    totalVotes > 0 ? (vote.votes / totalVotes) * 100 : 0;
                  const isLeading = vote.votes === maxVotes;
                  const style = BAR_STYLES[vote.paslon] ?? BAR_STYLES["01"];

                  return (
                    <div
                      key={vote.paslon}
                      className="relative flex h-full flex-col items-center justify-end"
                    >
                      {/* Bar with exact percentage height */}
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${Math.max(4, Math.min(100, pct))}%` }}
                        transition={{
                          duration: 1.05,
                          delay: idx * 0.16,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="relative w-14 rounded-t-[10px] shadow-[0px_6px_16px_rgba(28,46,74,0.12)] sm:w-[88px] md:w-[116px]"
                        style={{
                          background: style.gradient,
                        }}
                      >
                        {/* Floating value directly above bar */}
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.5,
                            delay: 0.45 + idx * 0.16,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="absolute bottom-full left-1/2 mb-2 flex -translate-x-1/2 flex-col items-center whitespace-nowrap text-center"
                        >
                          {isLeading && (
                            <span className="mb-1 rounded-full bg-[#d97706] px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-white shadow-xs sm:px-2.5 sm:text-[9.5px]">
                              Memimpin
                            </span>
                          )}
                          <span
                            className="text-[20px] font-extrabold leading-none tabular-nums sm:text-[28px] md:text-[32px]"
                            style={{ color: style.text }}
                          >
                            {pct.toFixed(1)}%
                          </span>
                          <span className="mt-1 rounded-md border border-[#e4ebf3] bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#4d617d] shadow-2xs sm:px-2.5 sm:text-[11px]">
                            {vote.votes.toLocaleString("id-ID")} Suara
                          </span>
                        </motion.div>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Aligned 3 Candidate Cards directly below bars */}
          <div className="mt-3 flex gap-3">
            <div className="hidden w-9 shrink-0 sm:block" />
            <div className="grid flex-1 grid-cols-1 gap-4 px-2 sm:grid-cols-3 sm:gap-6 sm:px-6">
              {VOTE_ACQUISITION.map((vote) => {
                const paslon = paslonList.find((p) => p.nomor === vote.paslon);
                const style = BAR_STYLES[vote.paslon] ?? BAR_STYLES["01"];

                return (
                  <div
                    key={`card-${vote.paslon}`}
                    className="flex items-center gap-3.5 rounded-[12px] border border-[#e4ebf3] bg-[#f8fafc] px-4 py-3"
                  >
                    <div className="size-16 shrink-0 overflow-hidden rounded-[10px] border border-[#dce4ef] bg-white">
                      <img
                        src={paslon?.foto ?? `/assets/paslon-${vote.paslon}.png`}
                        alt={`Paslon ${vote.paslon}`}
                        className="size-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                        style={{ backgroundColor: style.pill }}
                      >
                        Paslon {vote.paslon}
                      </span>
                      <p className="mt-1 truncate text-[14px] font-bold leading-tight text-[#1c2e4a]">
                        {paslon?.ketua.nama ?? vote.label}
                      </p>
                      <p className="truncate text-[12px] font-medium text-[#4d617d]">
                        &amp; {paslon?.wakil.nama ?? ""}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex flex-col items-center justify-between gap-2 text-[11px] text-[#6b7d96] sm:flex-row">
        <p>&copy; 2026 KPU OSIS SMK Budi Bakti Ciwidey &bull; Sistem Pemilihan Real-Time</p>
        <p className="inline-flex items-center gap-1.5 font-medium text-[#15803d]">
          <span className="size-2 rounded-full bg-[#16a34a]" />
          <span>Mode Proyektor Aktif</span>
        </p>
      </footer>
    </div>
  );
}
