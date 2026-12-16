"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import BeritaAcaraModal from "@/components/admin/BeritaAcaraModal";
import ElectionStatusCard, {
  ElectionToggleControl,
} from "@/components/admin/ElectionStatusCard";
import StatCard from "@/components/admin/StatCard";
import { AdminErrorCard, AdminLoadingCard } from "@/components/admin/AdminStates";
import { useAdminDashboard } from "@/components/admin/useAdminDashboard";
import { DownloadIcon, MonitorIcon } from "@/components/admin/AdminIcons";
import {
  formatPercent,
  padNomor,
  paslonColor,
  type TingkatCode,
} from "@/data/admin";

type ParticipationFilter = "Semua" | TingkatCode;

function buildChartScale(maxVotes: number): { max: number; ticks: number[] } {
  const rawMax = Math.max(4, maxVotes);
  const roughStep = rawMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const nice =
    normalized <= 1
      ? 1
      : normalized <= 2
      ? 2
      : normalized <= 2.5
      ? 2.5
      : normalized <= 5
      ? 5
      : 10;
  const step = nice * magnitude;
  return {
    max: step * 4,
    ticks: [4, 3, 2, 1, 0].map((multiplier) => multiplier * step),
  };
}

function formatTick(value: number): string {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

export default function AdminDashboardPage() {
  const { data, loading, error, refresh } = useAdminDashboard();
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [activeTingkat, setActiveTingkat] =
    useState<ParticipationFilter>("Semua");
  const [beritaAcaraOpen, setBeritaAcaraOpen] = useState(false);

  const results = useMemo(() => data?.results ?? [], [data]);
  const totalVotes = data?.total_votes ?? 0;
  const chartScale = buildChartScale(
    results.reduce((max, item) => Math.max(max, item.votes), 0)
  );
  const hoveredItem =
    results.find((item) => item.paslon_id === hoveredBar) ?? null;

  const participationList = useMemo(() => {
    const list = data?.class_participation ?? [];
    return list
      .filter(
        (item) => activeTingkat === "Semua" || item.tingkat === activeTingkat
      )
      .slice()
      .sort(
        (a, b) => b.voted - a.voted || a.nama.localeCompare(b.nama)
      );
  }, [data, activeTingkat]);

  // Build SVG donut ring segments (circumference = 2 * PI * 70 ≈ 439.82)
  const donutRadius = 70;
  const circumference = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    let cumulativeFraction = 0;
    const segments = [];
    for (let idx = 0; idx < results.length; idx++) {
      const item = results[idx];
      const fraction = totalVotes > 0 ? item.votes / totalVotes : 0;
      const segmentLength = fraction * circumference;
      const offset = -cumulativeFraction * circumference;
      cumulativeFraction += fraction;
      segments.push({
        item,
        idx,
        color: paslonColor(idx),
        segmentLength,
        offset,
      });
    }
    return segments;
  }, [results, totalVotes, circumference]);

  const header = (
    <div className="flex flex-col justify-between gap-4 border-b border-[#e4ebf3] pb-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1c2e4a]">
          Dashboard
        </h1>
        <p className="mt-1 text-[13px] text-[#4d617d]">
          Ringkasan perolehan suara dan partisipasi pemilih.
        </p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
        {data && (
          <ElectionToggleControl
            election={data.election}
            totalPaslon={data.total_paslon}
            totalVotes={data.total_votes}
            tokensAffected={data.tokens.used + data.tokens.in_use}
            onChanged={refresh}
          />
        )}
        <Link
          href="/admin/proyektor"
          className="inline-flex h-[38px] flex-1 items-center justify-center gap-2 rounded-[10px] border border-[#cbd5e1] bg-white px-4 text-[13px] font-semibold text-[#1c2e4a] transition hover:border-[#1c2e4a] hover:bg-[#f7f9fc] sm:flex-initial"
        >
          <MonitorIcon className="size-4" />
          <span>Mode Proyektor</span>
        </Link>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setBeritaAcaraOpen(true)}
          disabled={!data}
          className="inline-flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#263d61] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
        >
          <DownloadIcon className="size-4" />
          <span>Print Berita Acara</span>
        </motion.button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className={beritaAcaraOpen ? "space-y-6 print:hidden" : "space-y-6"}>
        {header}

        {loading && !data ? (
          <AdminLoadingCard label="Memuat ringkasan dashboard..." />
        ) : error && !data ? (
          <AdminErrorCard message={error} onRetry={refresh} />
        ) : data ? (
          <>
            <ElectionStatusCard
              election={data.election}
              totalPaslon={data.total_paslon}
            />

            {/* Top 4 Stat Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Pemilih"
                value={data.total_voters.toLocaleString("id-ID")}
                subtitle="Pemilih terdaftar"
              />
              <StatCard
                title="Sudah Memilih"
                value={data.voted_voters.toLocaleString("id-ID")}
                subtitle={`${data.participation_percentage.toLocaleString("id-ID", {
                  maximumFractionDigits: 1,
                })}% partisipasi`}
                tone="green"
              />
              <StatCard
                title="Belum Memilih"
                value={data.not_voted_voters.toLocaleString("id-ID")}
                subtitle={`${Math.max(
                  0,
                  100 - data.participation_percentage
                ).toLocaleString("id-ID", {
                  maximumFractionDigits: 1,
                })}% belum berpartisipasi`}
                tone="amber"
              />
              <StatCard
                title="Total Paslon"
                value={data.total_paslon}
                subtitle="Pasangan calon"
                tone="navy"
              />
            </div>

            {/* Middle Row: Perolehan Suara + Proporsi Suara */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Perolehan Suara */}
              <div className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6 xl:col-span-8">
                <div className="border-b border-[#e4ebf3] pb-4">
                  <h2 className="text-[16px] font-bold text-[#1c2e4a]">
                    Perolehan Suara
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#6b7d96]">
                    Distribusi suara per pasangan calon
                  </p>
                </div>

                <div className="relative flex gap-4 pt-8">
                  <div className="flex h-[200px] flex-col justify-between text-right text-[12px] tabular-nums text-[#6b7d96]">
                    {chartScale.ticks.map((tick) => (
                      <span key={tick} className="leading-none">
                        {formatTick(tick)}
                      </span>
                    ))}
                  </div>

                  <div className="relative flex-1">
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[200px] flex-col justify-between">
                      {chartScale.ticks.map((tick, idx) => (
                        <div
                          key={tick}
                          className={`w-full border-t ${
                            idx === chartScale.ticks.length - 1
                              ? "border-[#cbd5e1]"
                              : "border-dashed border-[#e4ebf3]"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="relative z-10 flex h-[200px] items-end justify-around gap-2 px-1 sm:gap-4 sm:px-4">
                      {results.map((item, idx) => {
                        const heightPercent =
                          chartScale.max > 0
                            ? Math.min(
                                100,
                                (item.votes / chartScale.max) * 100
                              )
                            : 0;
                        const isActive = hoveredBar === item.paslon_id;
                        const color = paslonColor(idx);
                        return (
                          <div
                            key={item.paslon_id}
                            onMouseEnter={() => setHoveredBar(item.paslon_id)}
                            onMouseLeave={() => setHoveredBar(null)}
                            className="relative flex h-full max-w-[116px] flex-1 cursor-pointer flex-col items-center justify-end"
                          >
                            <AnimatePresence>
                              {isActive && (
                                <motion.div
                                  initial={{ opacity: 0, y: 4, scale: 0.94 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 3, scale: 0.94 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute z-20 whitespace-nowrap rounded-[8px] bg-[#1c2e4a] px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-white shadow-sm"
                                  style={{
                                    bottom: `calc(${heightPercent}% + 10px)`,
                                  }}
                                >
                                  {item.votes.toLocaleString("id-ID")} suara
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPercent}%` }}
                              transition={{
                                duration: 0.9,
                                delay: 0.12 * idx,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              className="relative z-10 w-[70%] rounded-t-[6px] transition-colors duration-200"
                              style={{
                                backgroundColor: isActive ? "#1c2e4a" : color,
                              }}
                            />
                          </div>
                        );
                      })}
                      {results.length === 0 && (
                        <div className="flex h-full w-full items-center justify-center text-[13px] text-[#6b7d96]">
                          Belum ada pasangan calon.
                        </div>
                      )}
                    </div>

                    <div className="mt-3.5 flex justify-around gap-2 px-1 text-[11.5px] font-semibold text-[#4d617d] sm:gap-4 sm:px-4 sm:text-[12.5px]">
                      {results.map((item) => (
                        <span
                          key={item.paslon_id}
                          className={`max-w-[116px] flex-1 truncate text-center ${
                            hoveredBar === item.paslon_id
                              ? "text-[#1c2e4a]"
                              : ""
                          }`}
                        >
                          Paslon {padNomor(item.nomor_urut)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Proporsi Suara (Donut) */}
              <div className="flex flex-col rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6 xl:col-span-4">
                <div className="border-b border-[#e4ebf3] pb-4">
                  <h2 className="text-[16px] font-bold text-[#1c2e4a]">
                    Proporsi Suara
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#6b7d96]">
                    Persentase dukungan tiap paslon
                  </p>
                </div>

                <div className="flex flex-1 flex-col items-center justify-between gap-5 pt-5">
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 200 200"
                      onMouseLeave={() => setHoveredBar(null)}
                      className="size-[192px] -rotate-90"
                    >
                      <circle
                        cx="100"
                        cy="100"
                        r={donutRadius}
                        fill="none"
                        stroke="#eef3f8"
                        strokeWidth={28}
                      />
                      {donutSegments.map((seg) => {
                        if (seg.segmentLength <= 0) return null;
                        const active = hoveredBar === seg.item.paslon_id;
                        return (
                          <motion.circle
                            key={seg.item.paslon_id}
                            cx="100"
                            cy="100"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={active ? 32 : 28}
                            strokeDasharray={`${seg.segmentLength} ${circumference}`}
                            initial={{
                              strokeDashoffset:
                                seg.offset + seg.segmentLength,
                            }}
                            animate={{ strokeDashoffset: seg.offset }}
                            transition={{
                              duration: 0.95,
                              delay: 0.15 * seg.idx,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            onMouseEnter={() =>
                              setHoveredBar(seg.item.paslon_id)
                            }
                            className="cursor-pointer transition-[stroke-width,opacity] duration-200"
                            style={{ opacity: active ? 1 : 0.82 }}
                          />
                        );
                      })}
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={
                            hoveredItem
                              ? hoveredItem.paslon_id
                              : "total"
                          }
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="flex flex-col items-center"
                        >
                          <span className="text-[11px] font-medium text-[#6b7d96]">
                            {hoveredItem
                              ? `Paslon ${padNomor(hoveredItem.nomor_urut)}`
                              : "Total Suara"}
                          </span>
                          <span className="text-[22px] font-bold tabular-nums text-[#1c2e4a]">
                            {(hoveredItem
                              ? hoveredItem.votes
                              : totalVotes
                            ).toLocaleString("id-ID")}
                          </span>
                          {hoveredItem && (
                            <span className="text-[10.5px] font-medium tabular-nums text-[#6b7d96]">
                              {formatPercent(hoveredItem.percentage, 2)}
                            </span>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="w-full space-y-1">
                    {results.map((item, idx) => {
                      const active = hoveredBar === item.paslon_id;
                      return (
                        <div
                          key={item.paslon_id}
                          onMouseEnter={() => setHoveredBar(item.paslon_id)}
                          onMouseLeave={() => setHoveredBar(null)}
                          className={`flex cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors ${
                            active ? "bg-[#f3f6fa]" : "hover:bg-[#f7f9fc]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: paslonColor(idx) }}
                            />
                            <span className="truncate font-medium text-[#1c2e4a]">
                              Paslon {padNomor(item.nomor_urut)}
                            </span>
                          </div>
                          <span className="shrink-0 font-medium tabular-nums text-[#4d617d]">
                            {formatPercent(item.percentage, 2)}
                          </span>
                        </div>
                      );
                    })}
                    {results.length === 0 && (
                      <p className="rounded-[8px] bg-[#f7f9fc] px-3 py-2 text-center text-[12px] text-[#6b7d96]">
                        Belum ada data suara.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row: Partisipasi Kelas */}
            <div className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6">
              <div className="flex flex-col items-start justify-between gap-4 border-b border-[#e4ebf3] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-[16px] font-bold text-[#1c2e4a]">
                    Partisipasi Kelas
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#6b7d96]">
                    Persentase pemilih yang sudah menggunakan hak suara
                  </p>
                </div>

                <div className="flex flex-wrap items-center rounded-[10px] border border-[#e4ebf3] bg-[#f7f9fc] p-1">
                  {(["Semua", "X", "XI", "XII", "Guru"] as const).map(
                    (tingkat) => {
                      const active = activeTingkat === tingkat;
                      return (
                        <button
                          key={tingkat}
                          type="button"
                          onClick={() => setActiveTingkat(tingkat)}
                          className={`relative cursor-pointer rounded-[7px] px-3.5 py-1.5 text-[12.5px] transition-colors ${
                            active
                              ? "font-semibold text-white"
                              : "font-medium text-[#4d617d] hover:text-[#1c2e4a]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="dashboard-tingkat-pill"
                              transition={{
                                type: "spring",
                                stiffness: 260,
                                damping: 28,
                              }}
                              className="absolute inset-0 rounded-[7px] bg-[#1c2e4a]"
                            />
                          )}
                          <span className="relative z-10">
                            {tingkat === "Semua"
                              ? "Semua"
                              : tingkat === "Guru"
                              ? "Guru"
                              : `Tingkat ${tingkat}`}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-5">
                {participationList.map((row, idx) => {
                  const widthPercent = Math.min(
                    100,
                    Math.max(0, row.percentage)
                  );
                  const isTop = idx === 0;
                  return (
                    <div key={row.kelas_id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="truncate font-medium text-[#1c2e4a]">
                          {row.nama}
                        </span>
                        <span className="shrink-0 text-[12px] font-medium tabular-nums text-[#4d617d]">
                          {row.voted.toLocaleString("id-ID")} pemilih •{" "}
                          {row.percentage.toLocaleString("id-ID", {
                            maximumFractionDigits: 1,
                          })}
                          %
                        </span>
                      </div>
                      <div className="h-[10px] w-full overflow-hidden rounded-full bg-[#eef3f8]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${widthPercent}%` }}
                          transition={{
                            duration: 0.75,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: isTop ? "#1c2e4a" : "#7fa3d1",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                {participationList.length === 0 && (
                  <p className="rounded-[10px] border border-dashed border-[#e4ebf3] bg-[#f8fafc] py-8 text-center text-[13px] text-[#6b7d96]">
                    Belum ada data kelas untuk tingkat ini.
                  </p>
                )}

                <div className="flex justify-between pt-2 text-[11.5px] tabular-nums text-[#6b7d96]">
                  {["0%", "25%", "50%", "75%", "100%"].map((tick) => (
                    <span key={tick}>{tick}</span>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <BeritaAcaraModal
        open={beritaAcaraOpen}
        onClose={() => setBeritaAcaraOpen(false)}
        dashboard={data}
      />
    </div>
  );
}
