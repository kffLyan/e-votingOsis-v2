"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useAdmin } from "@/components/admin/AdminContext";
import AdminModal from "@/components/admin/AdminModal";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CredentialModal from "@/components/admin/CredentialModal";
import StatCard from "@/components/admin/StatCard";
import {
  ChevronDownIcon,
  EyeIcon,
  PlusIcon,
  SearchIcon,
  SortIcon,
} from "@/components/admin/AdminIcons";
import { generateRandomPin, type TingkatCode } from "@/data/admin";

export default function AdminTokenPage() {
  const { kelasList, setKelasList, showToast } = useAdmin();
  const [search, setSearch] = useState("");
  const [tingkatFilter, setTingkatFilter] = useState<"ALL" | TingkatCode>("ALL");
  const [sortAsc, setSortAsc] = useState(true);

  const [buatTokenOpen, setBuatTokenOpen] = useState(false);
  const [selectedKelasId, setSelectedKelasId] = useState<string>("");
  const [jumlahPin, setJumlahPin] = useState<string>("6");

  const [detailKelasId, setDetailKelasId] = useState<string | null>(null);

  const filteredKelas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...kelasList]
      .filter((k) => {
        if (tingkatFilter !== "ALL" && k.tingkat !== tingkatFilter) return false;
        if (q && !k.nama.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) =>
        sortAsc ? a.nama.localeCompare(b.nama) : b.nama.localeCompare(a.nama)
      );
  }, [kelasList, search, tingkatFilter, sortAsc]);

  const totalTokenDibuat = useMemo(
    () => kelasList.reduce((acc, k) => acc + k.totalToken, 0),
    [kelasList]
  );
  const totalBelumDigunakan = useMemo(
    () => kelasList.reduce((acc, k) => acc + k.belumDigunakan, 0),
    [kelasList]
  );
  const totalSudahDigunakan = useMemo(
    () => kelasList.reduce((acc, k) => acc + k.sudahMemilih, 0),
    [kelasList]
  );

  const detailKelas = useMemo(
    () => kelasList.find((k) => k.id === detailKelasId) ?? null,
    [kelasList, detailKelasId]
  );

  const handleCreateTokens = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedKelasId || kelasList[0]?.id;
    const count = Math.max(1, Math.min(100, Number(jumlahPin) || 6));
    if (!targetId) return;

    setKelasList((prev) =>
      prev.map((k) => {
        if (k.id !== targetId) return k;
        const startIdx = k.tokens.length;
        const newTokens = Array.from({ length: count }, (_, idx) => ({
          id: `${k.id}-${Date.now()}-${idx}`,
          nomor: String(startIdx + idx + 1).padStart(2, "0"),
          pin: generateRandomPin(6),
          used: false,
        }));
        return {
          ...k,
          totalToken: k.totalToken + count,
          belumDigunakan: k.belumDigunakan + count,
          tokens: [...k.tokens, ...newTokens],
        };
      })
    );
    const targetKelas = kelasList.find((k) => k.id === targetId);
    setBuatTokenOpen(false);
    setSelectedKelasId("");
    setJumlahPin("6");
    showToast(`${count} token baru dibuat untuk ${targetKelas?.nama ?? "kelas"}`);
  };

  return (
    <div className="space-y-6">
      <div className={detailKelas ? "space-y-6 print:hidden" : "space-y-6"}>
        <AdminPageHeader
          title="Manajemen Token"
          subtitle="Kelola, buat, dan cetak kartu PIN 6-digit siap potong untuk setiap kelas."
        />

        {/* 3 Stat Cards: Total Token Dibuat, Belum Digunakan, Sudah Digunakan */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Token Dibuat"
            value={totalTokenDibuat.toLocaleString("id-ID")}
            subtitle="Seluruh token yang dihasilkan"
            tone="navy"
          />
          <StatCard
            title="Token Belum Digunakan"
            value={totalBelumDigunakan.toLocaleString("id-ID")}
            subtitle="Siap dipakai memilih"
            tone="amber"
          />
          <StatCard
            title="Token Sudah Digunakan"
            value={totalSudahDigunakan.toLocaleString("id-ID")}
            subtitle="Sudah melakukan voting"
            tone="green"
          />
        </div>

        {/* Main Card */}
        <div className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6">
        {/* Toolbar (single line on desktop) */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-[#0f172a]">Daftar Token Kelas</h2>
            <p className="text-[12px] text-[#64748b]">
              Klik Detail pada baris kelas untuk melihat dan mencetak kartu PIN A4
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 xl:flex-nowrap">
            {/* Search */}
            <div className="relative min-w-[180px] flex-1 sm:w-[210px] sm:flex-initial">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kelas..."
                className="h-[38px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] pl-9 pr-3 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
              />
            </div>

            {/* Filter Tingkat */}
            <div className="relative shrink-0">
              <select
                value={tingkatFilter}
                onChange={(e) =>
                  setTingkatFilter(e.target.value as "ALL" | TingkatCode)
                }
                className="h-[38px] cursor-pointer appearance-none rounded-[10px] border border-[#cbd5e1] bg-white pl-3.5 pr-8 text-[13px] font-medium text-[#334155] transition hover:border-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none"
              >
                <option value="ALL">Semua Tingkat</option>
                <option value="X">Tingkat X</option>
                <option value="XI">Tingkat XI</option>
                <option value="XII">Tingkat XII</option>
                <option value="Guru">Guru</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#64748b]" />
            </div>

            {/* Sortir */}
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 text-[13px] font-medium text-[#334155] transition hover:border-[#94a3b8] hover:bg-[#f8fafc]"
            >
              <SortIcon className="size-4 text-[#64748b]" />
              <span>Sortir ({sortAsc ? "A–Z" : "Z–A"})</span>
            </button>

            {/* Buat Token */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setBuatTokenOpen(true)}
              className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#263d61]"
            >
              <PlusIcon className="size-4" />
              <span>Buat Token</span>
            </motion.button>
          </div>
        </div>

        {/* Mobile Card List (< md) */}
        <div className="mt-5 space-y-3 md:hidden">
          {filteredKelas.map((row) => (
            <div
              key={`mobile-${row.id}`}
              className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[15px] font-bold text-[#0f172a]">{row.nama}</p>
                <button
                  type="button"
                  onClick={() => setDetailKelasId(row.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1c2e4a]"
                >
                  <EyeIcon className="size-3.5" />
                  <span>Detail</span>
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#e2e8f0] pt-3 text-center">
                <div>
                  <p className="text-[10.5px] text-[#64748b]">Total</p>
                  <p className="text-[14px] font-bold tabular-nums text-[#0f172a]">
                    {row.totalToken}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#64748b]">Belum</p>
                  <p className="text-[14px] font-bold tabular-nums text-[#b45309]">
                    {row.belumDigunakan}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] text-[#64748b]">Sudah</p>
                  <p className="text-[14px] font-bold tabular-nums text-[#15803d]">
                    {row.sudahMemilih}
                  </p>
                </div>
              </div>
            </div>
          ))}
          {filteredKelas.length === 0 && (
            <div className="rounded-[12px] border border-[#e2e8f0] py-8 text-center text-[13px] text-[#64748b]">
              <p>Tidak ada kelas yang sesuai dengan pencarian.</p>
              {(search || tingkatFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setTingkatFilter("ALL");
                  }}
                  className="mt-2 cursor-pointer text-[12px] font-semibold text-[#1c2e4a] underline"
                >
                  Reset Filter
                </button>
              )}
            </div>
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="mt-5 hidden overflow-x-auto rounded-[12px] border border-[#e2e8f0] md:block">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="px-5 py-3.5">Kelas</th>
                <th className="px-4 py-3.5 text-center">Total Token</th>
                <th className="px-4 py-3.5 text-center">Belum Digunakan</th>
                <th className="px-4 py-3.5 text-center">Sudah Memilih</th>
                <th className="px-5 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e8f0] bg-white">
              {filteredKelas.map((row) => (
                <motion.tr
                  layout
                  key={row.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="text-[14px] text-[#1e293b] transition-colors hover:bg-[#f8fafc]"
                >
                  <td className="px-5 py-3.5 font-semibold text-[#0f172a]">
                    {row.nama}
                  </td>
                  <td className="px-4 py-3.5 text-center tabular-nums">
                    {row.totalToken}
                  </td>
                  <td className="px-4 py-3.5 text-center tabular-nums text-[#b45309]">
                    {row.belumDigunakan}
                  </td>
                  <td className="px-4 py-3.5 text-center font-medium tabular-nums text-[#15803d]">
                    {row.sudahMemilih}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => setDetailKelasId(row.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1c2e4a] transition hover:border-[#1c2e4a] hover:bg-[#f1f5f9]"
                    >
                      <EyeIcon className="size-3.5" />
                      <span>Detail</span>
                    </button>
                  </td>
                </motion.tr>
              ))}
              {filteredKelas.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[13px] text-[#64748b]">
                    <p>Tidak ada kelas yang sesuai dengan pencarian.</p>
                    {(search || tingkatFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setTingkatFilter("ALL");
                        }}
                        className="mt-2 cursor-pointer text-[12px] font-semibold text-[#1c2e4a] underline"
                      >
                        Reset Filter
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-[12px] text-[#64748b]">
          Menampilkan <span className="font-semibold text-[#0f172a]">{filteredKelas.length}</span> dari{" "}
          <span className="font-semibold text-[#0f172a]">{kelasList.length}</span> kelas
        </p>
      </div>
      </div>

      {/* Modal: Buat Token */}
      <AdminModal open={buatTokenOpen} onClose={() => setBuatTokenOpen(false)}>
        <form onSubmit={handleCreateTokens}>
          <h2 className="text-[22px] font-bold text-[#0f172a]">Buat Token</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748b]">
            Pilih kelas dan tentukan jumlah token PIN 6-digit yang akan dihasilkan
            secara acak.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#0f172a]">
                Kelas
              </label>
              <div className="relative mt-1.5">
                <select
                  value={selectedKelasId}
                  onChange={(e) => setSelectedKelasId(e.target.value)}
                  className="h-[40px] w-full cursor-pointer appearance-none rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 pr-9 text-[13px] text-[#0f172a] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
                >
                  <option value="">Pilih Kelas</option>
                  {kelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-[#64748b]" />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#0f172a]">
                Jumlah PIN
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={jumlahPin}
                onChange={(e) => setJumlahPin(e.target.value)}
                placeholder="Contoh: 6"
                className="mt-1.5 h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
              />
            </div>
          </div>

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setBuatTokenOpen(false)}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#1c2e4a] text-[13px] font-semibold text-white transition hover:bg-[#263d61]"
            >
              Buat Token
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal: Kredensial Kelas */}
      <CredentialModal
        open={Boolean(detailKelas)}
        kelas={detailKelas}
        onClose={() => setDetailKelasId(null)}
      />
    </div>
  );
}
