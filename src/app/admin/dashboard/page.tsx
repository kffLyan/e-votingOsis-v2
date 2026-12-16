"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import BeritaAcaraModal from "@/components/admin/BeritaAcaraModal";
import StatCard from "@/components/admin/StatCard";
import { DownloadIcon, MonitorIcon } from "@/components/admin/AdminIcons";
import {
  CLASS_PARTICIPATION,
  VOTE_ACQUISITION,
  type TingkatCode,
} from "@/data/admin";

const Y_TICKS = [800, 600, 400, 200, 0];
const X_PARTICIPATION_TICKS = [0, 10, 20, 30, 40];
type ParticipationFilter = "Semua" | TingkatCode;

export default function AdminDashboardPage() {
  const [hoveredBar, setHoveredBar] = useState<string>("02");
  const [activeTingkat, setActiveTingkat] = useState<ParticipationFilter>("Semua");
  const [beritaAcaraOpen, setBeritaAcaraOpen] = useState(false);

  const participationList =
    activeTingkat === "Semua"
      ? Object.values(CLASS_PARTICIPATION)
          .flat()
          .sort((a, b) => b.jumlah - a.jumlah)
          .slice(0, 6)
      : CLASS_PARTICIPATION[activeTingkat];
  const totalVotes = VOTE_ACQUISITION.reduce((acc, item) => acc + item.votes, 0);
  const hoveredItem = VOTE_ACQUISITION.find((v) => v.paslon === hoveredBar) ?? null;

  // Build SVG donut ring segments (circumference = 2 * PI * 70 ≈ 439.82)
  const donutRadius = 70;
  const circumference = 2 * Math.PI * donutRadius;
  let cumulativeFraction = 0;
  const donutSegments = VOTE_ACQUISITION.map((item) => {
    const fraction = totalVotes > 0 ? item.votes / totalVotes : 0;
    const segmentLength = fraction * circumference;
    const offset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;
    return {
      ...item,
      segmentLength,
      offset,
    };
  });

  return (
    <div className="space-y-6">
      <div className={beritaAcaraOpen ? "space-y-6 print:hidden" : "space-y-6"}>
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
              className="inline-flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#263d61] sm:flex-initial"
            >
              <DownloadIcon className="size-4" />
              <span>Print Berita Acara</span>
            </motion.button>
          </div>
        </div>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Pemilih"
          value="1.000"
          subtitle="Pemilih terdaftar"
        />
        <StatCard
          title="Sudah Memilih"
          value="500"
          subtitle="50% partisipasi"
          tone="green"
        />
        <StatCard
          title="Belum Memilih"
          value="500"
          subtitle="50% belum berpartisipasi"
          tone="amber"
        />
        <StatCard
          title="Total Paslon"
          value="3"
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
              {Y_TICKS.map((tick) => (
                <span key={tick} className="leading-none">
                  {tick}
                </span>
              ))}
            </div>

            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[200px] flex-col justify-between">
                {Y_TICKS.map((tick, idx) => (
                  <div
                    key={tick}
                    className={`w-full border-t ${
                      idx === Y_TICKS.length - 1
                        ? "border-[#cbd5e1]"
                        : "border-dashed border-[#e4ebf3]"
                    }`}
                  />
                ))}
              </div>

              <div className="relative z-10 flex h-[200px] items-end justify-around px-1 sm:px-4">
                {VOTE_ACQUISITION.map((item, idx) => {
                  const heightPercent = Math.min(100, (item.votes / 800) * 100);
                  const isActive = hoveredBar === item.paslon;
                  return (
                    <div
                      key={item.paslon}
                      onMouseEnter={() => setHoveredBar(item.paslon)}
                      className="relative flex h-full w-14 cursor-pointer flex-col items-center justify-end sm:w-[96px] md:w-[116px]"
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
                            {item.votes} suara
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
                        className="relative z-10 w-[78%] rounded-t-[6px] transition-colors duration-200"
                        style={{
                          backgroundColor: isActive ? "#1c2e4a" : "#3b6cb7",
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-3.5 flex justify-around px-1 text-[11.5px] font-semibold text-[#4d617d] sm:px-4 sm:text-[12.5px]">
                {VOTE_ACQUISITION.map((item) => (
                  <span
                    key={item.paslon}
                    className={`w-16 text-center sm:w-[96px] md:w-[116px] ${
                      hoveredBar === item.paslon ? "text-[#1c2e4a]" : ""
                    }`}
                  >
                    Paslon {item.paslon}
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
              <svg viewBox="0 0 200 200" className="size-[192px] -rotate-90">
                <circle
                  cx="100"
                  cy="100"
                  r={donutRadius}
                  fill="none"
                  stroke="#eef3f8"
                  strokeWidth={28}
                />
                {donutSegments.map((seg, idx) => {
                  const active = hoveredBar === seg.paslon;
                  return (
                    <motion.circle
                      key={seg.paslon}
                      cx="100"
                      cy="100"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={active ? 32 : 28}
                      strokeDasharray={`${seg.segmentLength} ${circumference}`}
                      initial={{ strokeDashoffset: seg.offset + seg.segmentLength }}
                      animate={{ strokeDashoffset: seg.offset }}
                      transition={{
                        duration: 0.95,
                        delay: 0.15 * idx,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onMouseEnter={() => setHoveredBar(seg.paslon)}
                      className="cursor-pointer transition-[stroke-width,opacity] duration-200"
                      style={{ opacity: active ? 1 : 0.82 }}
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={hoveredItem ? hoveredItem.paslon : "total"}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center"
                  >
                    <span className="text-[11px] font-medium text-[#6b7d96]">
                      {hoveredItem ? hoveredItem.label : "Total Suara"}
                    </span>
                    <span className="text-[22px] font-bold tabular-nums text-[#1c2e4a]">
                      {(hoveredItem ? hoveredItem.votes : totalVotes).toLocaleString(
                        "id-ID"
                      )}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="w-full space-y-1">
              {VOTE_ACQUISITION.map((item) => {
                const active = hoveredBar === item.paslon;
                return (
                  <div
                    key={item.paslon}
                    onMouseEnter={() => setHoveredBar(item.paslon)}
                    className={`flex cursor-pointer items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors ${
                      active ? "bg-[#f3f6fa]" : "hover:bg-[#f7f9fc]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-[#1c2e4a]">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-medium tabular-nums text-[#4d617d]">
                      {item.percentage}
                    </span>
                  </div>
                );
              })}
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
              Jumlah pemilih yang sudah menggunakan hak suara
            </p>
          </div>

          <div className="flex flex-wrap items-center rounded-[10px] border border-[#e4ebf3] bg-[#f7f9fc] p-1">
            {(["Semua", "X", "XI", "XII", "Guru"] as const).map((tingkat) => {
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
                      transition={{ type: "spring", stiffness: 260, damping: 28 }}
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
            })}
          </div>
        </div>

        <div className="space-y-4 pt-5">
          {participationList.map((row, idx) => {
            const widthPercent = Math.min(100, (row.jumlah / 40) * 100);
            const isTop = idx === 0;
            return (
              <div key={`bar-row-${idx}`} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#1c2e4a]">{row.nama}</span>
                  <span className="text-[12px] font-medium tabular-nums text-[#4d617d]">
                    {row.jumlah} pemilih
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

          <div className="flex justify-between pt-2 text-[11.5px] tabular-nums text-[#6b7d96]">
            {X_PARTICIPATION_TICKS.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>
        </div>
      </div>
      </div>

      <BeritaAcaraModal
        open={beritaAcaraOpen}
        onClose={() => setBeritaAcaraOpen(false)}
      />
    </div>
  );
}
