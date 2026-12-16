"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { KelasItem } from "@/data/admin";
import { useAdmin } from "./AdminContext";
import AdminModal from "./AdminModal";
import { CheckIcon, CopyIcon, DownloadIcon, SearchIcon } from "./AdminIcons";

interface CredentialModalProps {
  open: boolean;
  kelas: KelasItem | null;
  onClose: () => void;
}

type FilterTab = "semua" | "tersedia" | "terpakai";

export default function CredentialModal({
  open,
  kelas,
  onClose,
}: CredentialModalProps) {
  const { showToast } = useAdmin();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("semua");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTokens = useMemo(() => {
    if (!kelas) return [];
    return kelas.tokens.filter((token) => {
      if (filter === "tersedia" && token.used) return false;
      if (filter === "terpakai" && !token.used) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          token.pin.toLowerCase().includes(q) ||
          token.nomor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [kelas, filter, query]);

  const handleCopy = async (id: string, pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopiedId(id);
      showToast(`PIN ${pin} berhasil disalin`);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      showToast("Gagal menyalin PIN ke clipboard", "warning");
    }
  };

  if (!kelas) return null;

  const availableCount = kelas.tokens.filter((t) => !t.used).length;
  const usedCount = kelas.tokens.filter((t) => t.used).length;

  return (
    <AdminModal open={open} onClose={onClose} maxWidthClass="max-w-[1060px]">
      {/* Screen View */}
      <div className="print:hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e2e8f0] pb-4 pr-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[22px] font-bold text-[#0f172a]">
              Kredensial Kelas {kelas.nama}
            </h2>
            <p className="mt-1 text-[13px] text-[#64748b]">
              Daftar token PIN 6-digit untuk kelas {kelas.nama}. Klik Cetak A4 untuk
              kartu siap potong.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
            <span className="rounded-lg bg-[#f1f5f9] px-3 py-1.5 text-[#334155]">
              Total: {kelas.tokens.length}
            </span>
            <span className="rounded-lg bg-[#dcfce7] px-3 py-1.5 text-[#15803d]">
              Tersedia: {availableCount}
            </span>
            <span className="rounded-lg bg-[#fef3c7] px-3 py-1.5 text-[#b45309]">
              Terpakai: {usedCount}
            </span>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-[320px]">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari PIN atau nomor urut..."
              className="h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] pl-10 pr-4 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "semua", label: "Semua" },
                { key: "tersedia", label: "Tersedia" },
                { key: "terpakai", label: "Terpakai" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`relative h-[34px] cursor-pointer rounded-[9px] px-4 text-[12px] font-semibold transition-colors ${
                    active
                      ? "text-white"
                      : "border border-[#e2e8f0] bg-[#f8fafc] text-[#475569] hover:bg-[#e2e8f0]/60"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="credential-filter-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-[9px] bg-[#1c2e4a]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Screen Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredTokens.map((token) => (
            <div
              key={token.id}
              className={`flex flex-col justify-between rounded-[14px] border p-4 transition ${
                token.used
                  ? "border-[#e2e8f0] bg-[#f8fafc]"
                  : "border-[#cbd5e1] bg-white shadow-[0px_2px_8px_rgba(15,23,42,0.04)] hover:border-[#1c2e4a]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-6 items-center rounded-md bg-[#f1f5f9] px-2 text-[11px] font-bold text-[#1c2e4a]">
                  #{token.nomor}
                </span>
                {token.used ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e2e8f0] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                    <CheckIcon className="size-2.5" />
                    Terpakai
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                    <span className="size-1.5 rounded-full bg-[#16a34a]" />
                    Tersedia
                  </span>
                )}
              </div>

              <div className="my-3 flex h-[48px] items-center justify-center rounded-[10px] border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-3">
                <span
                  className={`font-mono text-[19px] font-bold tracking-[0.22em] text-[#0f172a] ${
                    token.used ? "line-through opacity-45" : ""
                  }`}
                >
                  {token.pin}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#64748b]">
                <span>{kelas.nama}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(token.id, token.pin)}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#1c2e4a] transition hover:text-[#3b5b83]"
                >
                  <CopyIcon className="size-3.5" />
                  <span>{copiedId === token.id ? "Tersalin!" : "Salin"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredTokens.length === 0 && (
          <div className="mt-5 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] py-10 text-center text-[13px] text-[#64748b]">
            Tidak ada token yang sesuai dengan filter.
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:items-center">
          <p className="text-[12px] text-[#64748b]">
            Format cetak A4 otomatis terbagi 4 kolom dengan garis putus-putus siap
            potong untuk panitia TPS.
          </p>
          <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-[40px] min-w-[110px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white px-5 text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-6 text-[13px] font-semibold text-white transition hover:bg-[#263d61] sm:min-w-[210px]"
            >
              <DownloadIcon className="size-4" />
              <span>Cetak A4 (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated A4 Cut-Ready Print Sheet (40 cards per page: 4 cols x 10 rows) */}
      <div className="hidden print:block print:text-black">
        {Array.from(
          { length: Math.max(1, Math.ceil(filteredTokens.length / 40)) },
          (_, pageIndex) => {
            const pageTokens = filteredTokens.slice(
              pageIndex * 40,
              (pageIndex + 1) * 40
            );
            const totalPages = Math.max(1, Math.ceil(filteredTokens.length / 40));
            return (
              <div
                key={`print-page-${pageIndex}`}
                className="flex h-[297mm] flex-col justify-between p-[10mm] print:break-after-page last:print:break-after-auto"
              >
                <div>
                  <div className="border-b-[1.5px] border-black pb-2 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#334155]">
                      KPU OSIS SMK BUDI BAKTI CIWIDEY
                    </p>
                    <h2 className="mt-0.5 text-[18px] font-bold uppercase tracking-tight text-black">
                      KARTU TOKEN PIN PEMILIHAN OSIS
                    </h2>
                    <p className="mt-0.5 text-[12px] font-bold text-black">
                      Kelas: {kelas.nama} &bull; Masa Bakti 2027/2028
                      {totalPages > 1 ? ` • Halaman ${pageIndex + 1}/${totalPages}` : ""}
                    </p>
                    <p className="mt-0.5 text-[9.5px] text-[#475569]">
                      PENTING: Dokumen bersifat RAHASIA. Potong dan bagikan setiap
                      kotak PIN kepada {kelas.tingkat === "Guru" ? "guru" : "siswa"}.
                      Setiap PIN berlaku 1 kali.
                    </p>
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {pageTokens.map((token, idx) => {
                      const globalIndex = pageIndex * 40 + idx + 1;
                      return (
                        <div
                          key={`print-${token.id}`}
                          className="flex break-inside-avoid flex-col items-center justify-center border border-dashed border-[#94a3b8] px-2 py-2.5 text-center"
                        >
                          <span className="text-[9px] font-medium uppercase tracking-wider text-[#64748b]">
                            {kelas.tingkat === "Guru"
                              ? `GURU ${globalIndex}`
                              : `SISWA ${globalIndex}`}
                          </span>
                          <span className="mt-1 font-mono text-[15px] font-bold tracking-[0.14em] text-black">
                            {token.pin}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="pt-2 text-center text-[9.5px] italic text-[#64748b]">
                  OSIS Voting System - SMK Budi Bakti Ciwidey
                </p>
              </div>
            );
          }
        )}
      </div>
    </AdminModal>
  );
}
