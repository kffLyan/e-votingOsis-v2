"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  adminGetKelasTokens,
  apiErrorMessage,
  type AdminKelasToken,
} from "@/lib/api";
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

const TOKENS_PER_PAGE = 45;

const STATUS_LABEL: Record<AdminKelasToken["status"], string> = {
  unused: "Tersedia",
  in_use: "Sedang Dipakai",
  used: "Terpakai",
  revoked: "Dicabut",
};

export default function CredentialModal({
  open,
  kelas,
  onClose,
}: CredentialModalProps) {
  const { showToast, handleAuthError, isAuthenticated, authReady } = useAdmin();
  const [queryState, setQueryState] = useState<{
    kelasId: number | null;
    value: string;
  }>({ kelasId: null, value: "" });
  const [filterState, setFilterState] = useState<{
    kelasId: number | null;
    value: FilterTab;
  }>({ kelasId: null, value: "semua" });
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tokensState, setTokensState] = useState<{
    key: string;
    items: AdminKelasToken[];
  }>({ key: "", items: [] });
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    key: string;
    message: string | null;
  }>({ key: "", message: null });
  const [reloadKey, setReloadKey] = useState(0);

  const kelasId = kelas?.id ?? null;
  const requestKey =
    open && kelasId !== null ? `${kelasId}:${reloadKey}` : null;
  const query = queryState.kelasId === kelasId ? queryState.value : "";
  const filter = filterState.kelasId === kelasId ? filterState.value : "semua";
  const tokens = useMemo(
    () => (requestKey && tokensState.key === requestKey ? tokensState.items : []),
    [requestKey, tokensState]
  );
  const error =
    requestKey && errorState.key === requestKey ? errorState.message : null;
  const loading = Boolean(requestKey && loadedKey !== requestKey);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!requestKey || kelasId === null) return;
    if (!authReady || !isAuthenticated) return;
    let cancelled = false;
    adminGetKelasTokens(String(kelasId))
      .then((res) => {
        if (cancelled) return;
        setTokensState({ key: requestKey, items: res.tokens ?? [] });
        setErrorState({ key: requestKey, message: null });
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        if (handleAuthError(err)) return;
        setErrorState({ key: requestKey, message: apiErrorMessage(err) });
        setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, kelasId, authReady, isAuthenticated, handleAuthError]);

  const handleClose = () => {
    setQueryState({ kelasId: null, value: "" });
    setFilterState({ kelasId: null, value: "semua" });
    setCopiedId(null);
    onClose();
  };

  const filteredTokens = useMemo(() => {
    return tokens.filter((token) => {
      if (filter === "tersedia" && token.status !== "unused") return false;
      if (filter === "terpakai" && token.status !== "used") return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const nomor = String(token.nomor).padStart(2, "0");
        return (
          token.pin.toLowerCase().includes(q) || nomor.includes(q)
        );
      }
      return true;
    });
  }, [tokens, filter, query]);

  const handleCopy = async (token: AdminKelasToken) => {
    if (!token.pin) {
      showToast("PIN token ini tidak dapat ditampilkan", "warning");
      return;
    }
    try {
      await navigator.clipboard.writeText(token.pin);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      setCopiedId(token.id);
      showToast(`PIN ${token.pin} berhasil disalin`);
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedId((cur) => (cur === token.id ? null : cur));
      }, 1500);
    } catch {
      showToast("Gagal menyalin PIN ke clipboard", "warning");
    }
  };

  if (!kelas) return null;

  const handlePrint = () => {
    const safeKelas = kelas.nama.replace(/[/\\:*?"<>|]+/g, "-").trim();
    const filterSuffix =
      filter === "tersedia"
        ? " (Tersedia)"
        : filter === "terpakai"
        ? " (Terpakai)"
        : "";
    const prevTitle = document.title;
    document.title = `Token OSIS - ${safeKelas}${filterSuffix}`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
      },
      { once: true }
    );
    window.print();
  };

  const availableCount = tokens.filter((t) => t.status === "unused").length;
  const usedCount = tokens.filter((t) => t.status === "used").length;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTokens.length / TOKENS_PER_PAGE)
  );
  const printDisabled =
    loading || Boolean(error) || filteredTokens.length === 0;

  return (
    <AdminModal open={open} onClose={handleClose} maxWidthClass="max-w-[1060px]">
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
              Total: {tokens.length}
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
              onChange={(e) =>
                setQueryState({ kelasId, value: e.target.value })
              }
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
                  onClick={() => setFilterState({ kelasId, value: tab.key })}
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

        {loading ? (
          <div className="mt-5 flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc]">
            <div className="size-7 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#1c2e4a]" />
            <p className="text-[13px] text-[#64748b]">Memuat kredensial...</p>
          </div>
        ) : error ? (
          <div className="mt-5 flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[12px] border border-[#fecaca] bg-[#fef2f2] p-6 text-center">
            <p className="text-[13px] font-medium text-[#b91c1c]">{error}</p>
            <button
              type="button"
              onClick={() => {
                if (requestKey) setLoadedKey(null);
                setReloadKey((k) => k + 1);
              }}
              className="h-[36px] cursor-pointer rounded-[9px] bg-[#1c2e4a] px-4 text-[12px] font-semibold text-white hover:bg-[#263d61]"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            {/* Interactive Screen Grid */}
            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredTokens.map((token) => {
                const isUsed = token.status === "used";
                const isAvailable = token.status === "unused";
                return (
                  <div
                    key={token.id}
                    className={`flex flex-col justify-between rounded-[14px] border p-4 transition ${
                      isUsed
                        ? "border-[#e2e8f0] bg-[#f8fafc]"
                        : "border-[#cbd5e1] bg-white shadow-[0px_2px_8px_rgba(15,23,42,0.04)] hover:border-[#1c2e4a]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-6 items-center rounded-md bg-[#f1f5f9] px-2 text-[11px] font-bold text-[#1c2e4a]">
                        #{String(token.nomor).padStart(2, "0")}
                      </span>
                      {isAvailable ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                          <span className="size-1.5 rounded-full bg-[#16a34a]" />
                          Tersedia
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isUsed
                              ? "bg-[#e2e8f0] text-[#475569]"
                              : "bg-[#fef3c7] text-[#b45309]"
                          }`}
                        >
                          {isUsed && <CheckIcon className="size-2.5" />}
                          {STATUS_LABEL[token.status]}
                        </span>
                      )}
                    </div>

                    <div className="my-3 flex h-[48px] items-center justify-center rounded-[10px] border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-3">
                      <span
                        className={`font-mono text-[19px] font-bold tracking-[0.22em] text-[#0f172a] ${
                          isUsed ? "line-through opacity-45" : ""
                        }`}
                      >
                        {token.pin || "PIN tidak tersedia"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#64748b]">
                      <span>{kelas.nama}</span>
                      <button
                        type="button"
                        disabled={!token.pin}
                        onClick={() => handleCopy(token)}
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#1c2e4a] transition hover:text-[#3b5b83] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <CopyIcon className="size-3.5" />
                        <span>{copiedId === token.id ? "Tersalin!" : "Salin"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredTokens.length === 0 && (
              <div className="mt-5 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] py-10 text-center text-[13px] text-[#64748b]">
                Tidak ada token yang sesuai dengan filter.
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[#e2e8f0] pt-4 sm:flex-row sm:items-center">
          <p className="text-[12px] text-[#64748b]">
            Format cetak A4 otomatis terbagi 5 kolom (maks. 45 token per lembar
            HVS) dengan garis putus-putus siap potong untuk panitia TPS.
          </p>
          <div className="flex w-full items-center justify-end gap-3 sm:w-auto">
            <button
              type="button"
              onClick={handleClose}
              className="h-[40px] min-w-[110px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white px-5 text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={printDisabled}
              onClick={handlePrint}
              className="inline-flex h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-6 text-[13px] font-semibold text-white transition hover:bg-[#263d61] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[210px]"
            >
              <DownloadIcon className="size-4" />
              <span>Cetak A4 (PDF)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated A4 Cut-Ready Print Sheet (45 cards per page: 5 cols x 9 rows) */}
      {!loading && !error && filteredTokens.length > 0 && (
        <div className="hidden print:block print:text-black">
          {Array.from({ length: totalPages }, (_, pageIndex) => {
            const pageTokens = filteredTokens.slice(
              pageIndex * TOKENS_PER_PAGE,
              (pageIndex + 1) * TOKENS_PER_PAGE
            );
            return (
              <div
                key={`print-page-${pageIndex}`}
                className="flex h-[296mm] w-[210mm] flex-col justify-between overflow-hidden p-[8mm] print:break-after-page last:print:break-after-auto"
              >
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="border-b-[1.5px] border-black pb-1.5 text-center">
                    <p className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#334155]">
                      KPU OSIS SMK BUDI BAKTI CIWIDEY
                    </p>
                    <h2 className="mt-0.5 text-[16px] font-bold uppercase tracking-tight text-black">
                      KARTU TOKEN PIN PEMILIHAN OSIS
                    </h2>
                    <p className="mt-0.5 text-[11px] font-bold text-black">
                      Kelas: {kelas.nama} &bull; Masa Bakti 2027/2028
                      {totalPages > 1 ? ` • Halaman ${pageIndex + 1}/${totalPages}` : ""}
                    </p>
                    <p className="mt-0.5 text-[9px] text-[#475569]">
                      PENTING: Dokumen bersifat RAHASIA. Potong dan bagikan setiap
                      kotak PIN kepada {kelas.tingkat === "Guru" ? "guru" : "siswa"}.
                      Setiap PIN berlaku 1 kali.
                    </p>
                  </div>

                  <div className="mt-2.5 grid flex-1 grid-cols-5 grid-rows-9 gap-2">
                    {pageTokens.map((token) => (
                      <div
                        key={`print-${token.id}`}
                        className="flex h-full break-inside-avoid flex-col items-center justify-center border border-dashed border-[#94a3b8] px-2 py-2.5 text-center"
                      >
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#475569]">
                          {kelas.tingkat === "Guru"
                            ? `GURU ${token.nomor}`
                            : `SISWA ${token.nomor}`}
                        </span>
                        <span className="mt-1 font-mono text-[18px] font-bold tracking-[0.14em] text-black">
                          {token.pin || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="pt-1.5 text-center text-[9px] italic text-[#64748b]">
                  OSIS Voting System - SMK Budi Bakti Ciwidey
                </p>
              </div>
            );
          })}
        </div>
      )}
    </AdminModal>
  );
}
