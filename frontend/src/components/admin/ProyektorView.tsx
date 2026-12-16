"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAdminDashboard } from "@/components/admin/useAdminDashboard";
import { PLACEHOLDER_PASLON, padNomor } from "@/data/admin";

const Y_PERCENT_TICKS = [100, 75, 50, 25, 0];

const BAR_STYLES = [
  {
    gradient: "linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)",
    text: "#1d4ed8",
    pill: "#1c2e4a",
  },
  {
    gradient: "linear-gradient(180deg, #22c55e 0%, #15803d 100%)",
    text: "#15803d",
    pill: "#15803d",
  },
  {
    gradient: "linear-gradient(180deg, #f59e0b 0%, #d97706 100%)",
    text: "#b45309",
    pill: "#d97706",
  },
  {
    gradient: "linear-gradient(180deg, #8b5cf6 0%, #6d28d9 100%)",
    text: "#6d28d9",
    pill: "#6d28d9",
  },
  {
    gradient: "linear-gradient(180deg, #ec4899 0%, #be185d 100%)",
    text: "#be185d",
    pill: "#be185d",
  },
  {
    gradient: "linear-gradient(180deg, #06b6d4 0%, #0e7490 100%)",
    text: "#0e7490",
    pill: "#0e7490",
  },
];

function formatCount(value: number): string {
  return (Number.isFinite(value) ? value : 0).toLocaleString("id-ID");
}

function formatPercentValue(value: number): string {
  return `${(Number.isFinite(value) ? value : 0).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  })}%`;
}

export default function ProyektorView() {
  const { data, loading, error, live, refresh } = useAdminDashboard();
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
          hourCycle: "h23",
          timeZone: "Asia/Jakarta",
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

  const results = useMemo(() => data?.results ?? [], [data]);
  const totalDpt = data?.total_voters ?? 0;
  const suaraMasuk = data?.voted_voters ?? 0;
  const sisaBelumMemilih = data?.not_voted_voters ?? 0;
  const partisipasiPct = data?.participation_percentage ?? 0;
  const totalVotes =
    data?.total_votes ?? results.reduce((acc, item) => acc + item.votes, 0);
  const maxVotes = results.reduce((max, item) => Math.max(max, item.votes), 0);
  const leaders =
    maxVotes > 0 ? results.filter((item) => item.votes === maxVotes) : [];
  const isTie = leaders.length > 1;
  const leadingVote = leaders.length === 1 ? leaders[0] : null;
  const leadingPct =
    leaders.length > 0 && totalVotes > 0
      ? ((leaders[0].votes / totalVotes) * 100).toFixed(1)
      : "0.0";

  const hasResults = results.length > 0;
  const columns = Math.max(results.length, 1);

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f3f6fa] px-5 py-4 text-[#1c2e4a] sm:px-8">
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
              <span
                className={`size-1.5 rounded-full ${
                  live ? "bg-[#16a34a]" : "bg-[#d97706]"
                }`}
              />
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

      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-4 py-2 text-[12px] font-medium text-[#b91c1c]">
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            className="shrink-0 cursor-pointer rounded-md border border-[#fecaca] bg-white px-2.5 py-1 text-[11.5px] font-semibold"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <section className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Total DPT
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#1c2e4a]">
            {formatCount(totalDpt)}
          </p>
          <p className="text-[11px] text-[#6b7d96]">Hak Suara Terdaftar</p>
        </div>

        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Suara Masuk
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#2563eb]">
            {formatCount(suaraMasuk)}
          </p>
          <p className="text-[11px] text-[#6b7d96]">
            Sisa {formatCount(sisaBelumMemilih)} belum memilih
          </p>
        </div>

        <div className="rounded-[12px] border border-[#e4ebf3] bg-white px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#6b7d96]">
            Tingkat Partisipasi
          </p>
          <p className="mt-0.5 text-[24px] font-extrabold leading-tight tabular-nums text-[#1c2e4a]">
            {formatPercentValue(partisipasiPct)}
          </p>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e9eff7]">
            <div
              className="h-full rounded-full bg-[#16a34a] transition-[width] duration-700"
              style={{
                width: `${Math.min(100, Math.max(0, partisipasiPct))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-[12px] border border-[#fde68a] bg-[#fffbeb] px-4 py-3">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#b45309]">
            Unggul Sementara
          </p>
          {isTie ? (
            <>
              <p className="mt-0.5 text-[18px] font-extrabold leading-tight text-[#1c2e4a]">
                Imbang ({leadingPct}%)
              </p>
              <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#4d617d]">
                {leaders.map((l) => `Paslon ${padNomor(l.nomor_urut)}`).join(" & ")}
              </p>
            </>
          ) : leadingVote ? (
            <>
              <p className="mt-0.5 text-[18px] font-extrabold leading-tight text-[#1c2e4a]">
                Paslon {padNomor(leadingVote.nomor_urut)} ({leadingPct}%)
              </p>
              <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#4d617d]">
                {leadingVote.nama_ketua} &amp; {leadingVote.nama_wakil}
              </p>
            </>
          ) : (
            <>
              <p className="mt-0.5 text-[18px] font-extrabold leading-tight text-[#1c2e4a]">
                Belum ada suara
              </p>
              <p className="mt-0.5 text-[11.5px] font-medium text-[#4d617d]">
                Menunggu suara masuk
              </p>
            </>
          )}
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
            {results.length} Pasangan Calon
          </span>
        </div>

        {/* Chart + Aligned Candidate Cards */}
        <div className="mt-4 flex min-h-0 flex-1 flex-col justify-end">
          {loading && !data ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10">
              <div className="size-8 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#1c2e4a]" />
              <p className="text-[12.5px] font-medium text-[#6b7d96]">
                Memuat hasil rekapitulasi...
              </p>
            </div>
          ) : !hasResults ? (
            <div className="flex flex-1 items-center justify-center py-10 text-[13px] font-medium text-[#6b7d96]">
              {error
                ? "Data rekapitulasi belum dapat dimuat."
                : "Belum ada pasangan calon terdaftar."}
            </div>
          ) : (
            <>
              <div className="relative flex flex-1 items-end gap-3 pt-24 sm:pt-28">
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

                  {/* Bars positioned accurately on 0-100% scale */}
                  <div
                    className="relative z-10 grid h-full gap-4 px-2 sm:gap-6 sm:px-6"
                    style={{
                      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                    }}
                  >
                    {results.map((item, idx) => {
                      const pct =
                        typeof item.percentage === "number"
                          ? item.percentage
                          : totalVotes > 0
                          ? (item.votes / totalVotes) * 100
                          : 0;
                      const isLeading = maxVotes > 0 && item.votes === maxVotes;
                      const style = BAR_STYLES[idx % BAR_STYLES.length];

                      return (
                        <div
                          key={item.paslon_id}
                          className="relative flex h-full flex-col items-center justify-end"
                        >
                          {/* Bar with exact percentage height */}
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{
                              height: `${Math.max(4, Math.min(100, pct))}%`,
                            }}
                            transition={{
                              duration: 1.05,
                              delay: idx * 0.16,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="relative w-[70%] max-w-[116px] min-w-[36px] rounded-t-[10px] shadow-[0px_6px_16px_rgba(28,46,74,0.12)]"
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
                                  {isTie ? "Imbang" : "Memimpin"}
                                </span>
                              )}
                              <span
                                className="text-[20px] font-extrabold leading-none tabular-nums sm:text-[28px] md:text-[32px]"
                                style={{ color: style.text }}
                              >
                                {pct.toFixed(1)}%
                              </span>
                              <span className="mt-1 rounded-md border border-[#e4ebf3] bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#4d617d] shadow-2xs sm:px-2.5 sm:text-[11px]">
                                {formatCount(item.votes)} Suara
                              </span>
                            </motion.div>
                          </motion.div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Aligned Candidate Cards directly below bars */}
              <div className="mt-3 flex gap-3">
                <div className="hidden w-9 shrink-0 sm:block" />
                <div className="flex flex-1 flex-col gap-4 px-2 sm:flex-row sm:gap-6 sm:px-6">
                  {results.map((item, idx) => {
                    const style = BAR_STYLES[idx % BAR_STYLES.length];
                    return (
                      <div
                        key={`card-${item.paslon_id}`}
                        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-[12px] border border-[#e4ebf3] bg-[#f8fafc] px-4 py-3"
                      >
                        <div className="size-16 shrink-0 overflow-hidden rounded-[10px] border border-[#dce4ef] bg-white">
                          <img
                            src={item.foto_url || PLACEHOLDER_PASLON}
                            alt={`Paslon ${padNomor(item.nomor_urut)}`}
                            className="size-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0">
                          <span
                            className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                            style={{ backgroundColor: style.pill }}
                          >
                            Paslon {padNomor(item.nomor_urut)}
                          </span>
                          <p className="mt-1 truncate text-[14px] font-bold leading-tight text-[#1c2e4a]">
                            {item.nama_ketua}
                          </p>
                          <p className="truncate text-[12px] font-medium text-[#4d617d]">
                            &amp; {item.nama_wakil}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="flex flex-col items-center justify-between gap-2 text-[11px] text-[#6b7d96] sm:flex-row">
        <p>
          &copy; 2026 KPU OSIS SMK Budi Bakti Ciwidey &bull; Sistem Pemilihan
          Real-Time
        </p>
        <p
          className={`inline-flex items-center gap-1.5 font-medium ${
            live ? "text-[#15803d]" : "text-[#b45309]"
          }`}
        >
          <span
            className={`size-2 rounded-full ${
              live ? "bg-[#16a34a]" : "bg-[#d97706]"
            }`}
          />
          <span>
            {live ? "Mode Proyektor Aktif" : "Menghubungkan realtime..."}
          </span>
        </p>
      </footer>
    </div>
  );
}
