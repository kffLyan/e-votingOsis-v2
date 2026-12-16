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
  EditIcon,
  EyeIcon,
  PlusIcon,
  SearchIcon,
  SortIcon,
  TrashIcon,
  WarningIcon,
} from "@/components/admin/AdminIcons";
import {
  inferTingkatFromName,
  type KelasItem,
  type TingkatCode,
} from "@/data/admin";

export default function AdminKelasPage() {
  const { kelasList, setKelasList, showToast } = useAdmin();
  const [search, setSearch] = useState("");
  const [tingkatFilter, setTingkatFilter] = useState<"ALL" | TingkatCode>("ALL");
  const [sortAsc, setSortAsc] = useState(true);

  const [addOpen, setAddOpen] = useState(false);
  const [addNama, setAddNama] = useState("");

  const [editTarget, setEditTarget] = useState<KelasItem | null>(null);
  const [editNama, setEditNama] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<KelasItem | null>(null);
  const [credentialTarget, setCredentialTarget] = useState<KelasItem | null>(null);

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

  const totalPinDibuat = useMemo(
    () => kelasList.reduce((acc, k) => acc + k.totalToken, 0),
    [kelasList]
  );
  const kelasSudahPin = useMemo(
    () => kelasList.filter((k) => k.totalToken > 0).length,
    [kelasList]
  );
  const kelasBelumPin = kelasList.length - kelasSudahPin;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addNama.trim();
    if (!trimmed) return;
    const detectedTingkat = inferTingkatFromName(trimmed);
    const newItem: KelasItem = {
      id: `${trimmed.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`,
      nama: trimmed,
      tingkat: detectedTingkat,
      totalToken: 0,
      belumDigunakan: 0,
      sudahMemilih: 0,
      tanggalTerdaftar: "16 Des 2026",
      tokens: [],
    };
    setKelasList((prev) => [...prev, newItem]);
    setAddNama("");
    setAddOpen(false);
    showToast(`Kelas ${trimmed} (${detectedTingkat}) berhasil ditambahkan`);
  };

  const openEdit = (item: KelasItem) => {
    setEditTarget(item);
    setEditNama(item.nama);
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editNama.trim()) return;
    const trimmed = editNama.trim();
    const detectedTingkat = inferTingkatFromName(trimmed);
    setKelasList((prev) =>
      prev.map((k) =>
        k.id === editTarget.id
          ? {
              ...k,
              nama: trimmed,
              tingkat: detectedTingkat,
            }
          : k
      )
    );
    setEditTarget(null);
    setEditNama("");
    showToast(`Data kelas ${trimmed} (${detectedTingkat}) diperbarui`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    const deletedName = deleteTarget.nama;
    setKelasList((prev) => prev.filter((k) => k.id !== deleteTarget.id));
    setDeleteTarget(null);
    showToast(`Kelas ${deletedName} dihapus`, "warning");
  };

  return (
    <div className="space-y-6">
      <div className={credentialTarget ? "space-y-6 print:hidden" : "space-y-6"}>
        <AdminPageHeader
          title="Data Kelas"
          subtitle="Kelola daftar kelas, tingkat, dan jumlah PIN yang sudah dibuat."
        />

        {/* 4 Stat Cards (Tanpa jurusan / tanpa per 40) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Kelas"
            value={kelasList.length}
            subtitle="Rombongan belajar terdaftar"
            tone="navy"
          />
          <StatCard
            title="Total PIN Dibuat"
            value={totalPinDibuat.toLocaleString("id-ID")}
            subtitle="Akumulasi seluruh kelas"
          />
          <StatCard
            title="Sudah Ada PIN"
            value={kelasSudahPin}
            subtitle="Kelas siap voting"
            tone="green"
          />
          <StatCard
            title="Belum Ada PIN"
            value={kelasBelumPin}
            subtitle="Perlu dibuatkan PIN"
            tone="amber"
          />
        </div>

        {/* Main Card */}
        <div className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6">
        {/* Toolbar (single line on desktop) */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-[#0f172a]">Daftar Kelas</h2>
            <p className="text-[12px] text-[#64748b]">
              Tambah, ubah, atau lihat kredensial token per kelas &amp; guru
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
                placeholder="Cari nama kelas..."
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

            {/* Tambah Kelas */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setAddOpen(true)}
              className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#263d61]"
            >
              <PlusIcon className="size-4" />
              <span>Tambah Kelas</span>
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
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-[15px] font-bold text-[#0f172a]">{row.nama}</p>
                    <span className="rounded-md bg-[#e2e8f0]/70 px-2 py-0.5 text-[11px] font-semibold text-[#334155]">
                      {row.tingkat}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#64748b]">
                    Terdaftar: {row.tanggalTerdaftar}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCredentialTarget(row)}
                    title="Lihat Token"
                    className="cursor-pointer rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#475569]"
                  >
                    <EyeIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    title="Edit Kelas"
                    className="cursor-pointer rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#475569]"
                  >
                    <EditIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(row)}
                    title="Hapus Kelas"
                    className="cursor-pointer rounded-lg border border-[#fed7aa] bg-[#fffbeb] p-1.5 text-[#d97706]"
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#e2e8f0] pt-2.5 text-[12.5px]">
                <span className="text-[#64748b]">PIN Dibuat</span>
                <span className="font-bold tabular-nums text-[#1c2e4a]">
                  {row.totalToken}
                </span>
              </div>
            </div>
          ))}
          {filteredKelas.length === 0 && (
            <div className="rounded-[12px] border border-[#e2e8f0] py-8 text-center text-[13px] text-[#64748b]">
              <p>Tidak ada kelas yang ditemukan.</p>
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
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
                <th className="px-5 py-3.5">Nama Kelas</th>
                <th className="px-4 py-3.5 text-center">Tingkat</th>
                <th className="px-4 py-3.5 text-center">PIN Dibuat</th>
                <th className="px-4 py-3.5 text-center">Tanggal Terdaftar</th>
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
                  <td className="px-4 py-3.5 text-center">
                    <span className="inline-flex min-w-[32px] justify-center rounded-md bg-[#f1f5f9] px-2.5 py-0.5 text-[12px] font-semibold text-[#334155]">
                      {row.tingkat}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-[#1c2e4a]">
                    {row.totalToken}
                  </td>
                  <td className="px-4 py-3.5 text-center text-[13px] text-[#64748b]">
                    {row.tanggalTerdaftar}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCredentialTarget(row)}
                        title="Lihat Token"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#475569] transition hover:border-[#e2e8f0] hover:bg-white hover:text-[#1c2e4a] hover:shadow-xs"
                      >
                        <EyeIcon className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        title="Edit Kelas"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#475569] transition hover:border-[#e2e8f0] hover:bg-white hover:text-[#1c2e4a] hover:shadow-xs"
                      >
                        <EditIcon className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        title="Hapus Kelas"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#d97706] transition hover:border-[#fed7aa] hover:bg-[#fffbeb] hover:shadow-xs"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {filteredKelas.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[13px] text-[#64748b]">
                    <p>Tidak ada kelas yang ditemukan.</p>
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
          Menampilkan{" "}
          <span className="font-semibold text-[#0f172a]">{filteredKelas.length}</span>{" "}
          dari <span className="font-semibold text-[#0f172a]">{kelasList.length}</span>{" "}
          kelas.
        </p>
      </div>
      </div>

      {/* Modal: Tambah Kelas Baru (Auto-detect Tingkat / Guru) */}
      <AdminModal open={addOpen} onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAdd}>
          <h2 className="text-[22px] font-bold text-[#0f172a]">
            Tambah Kelas Baru
          </h2>
          <p className="mt-1.5 text-[13px] text-[#64748b]">
            Tingkat (<span className="font-semibold text-[#0f172a]">X / XI / XII</span>) atau{" "}
            <span className="font-semibold text-[#0f172a]">Guru</span> akan terdeteksi
            otomatis dari awal nama yang dimasukkan.
          </p>

          <div className="mt-5">
            <label className="block text-[13px] font-semibold text-[#0f172a]">
              Nama Kelas / Kelompok
            </label>
            <input
              type="text"
              required
              value={addNama}
              onChange={(e) => setAddNama(e.target.value)}
              placeholder="Contoh: XII RPL 1 atau Dewan Guru"
              className="mt-1.5 h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
            />
            {addNama.trim() && (
              <p className="mt-2 text-[12px] text-[#64748b]">
                Terdeteksi otomatis:{" "}
                <span className="inline-flex rounded-md bg-[#f1f5f9] px-2 py-0.5 font-semibold text-[#1c2e4a]">
                  {inferTingkatFromName(addNama) === "Guru"
                    ? "Guru"
                    : `Tingkat ${inferTingkatFromName(addNama)}`}
                </span>
              </p>
            )}
          </div>

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#1c2e4a] text-[13px] font-semibold text-white transition hover:bg-[#263d61]"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal: Edit Data Kelas (Auto-detect Tingkat / Guru) */}
      <AdminModal open={Boolean(editTarget)} onClose={() => setEditTarget(null)}>
        <form onSubmit={handleEdit}>
          <h2 className="text-[22px] font-bold text-[#0f172a]">
            Edit Data Kelas
          </h2>
          <p className="mt-1.5 text-[13px] text-[#64748b]">
            Ubah nama kelas. Tingkat atau kategori Guru akan menyesuaikan otomatis.
          </p>

          <div className="mt-5">
            <label className="block text-[13px] font-semibold text-[#0f172a]">
              Nama Kelas / Kelompok
            </label>
            <input
              type="text"
              required
              value={editNama}
              onChange={(e) => setEditNama(e.target.value)}
              placeholder="Contoh: XII RPL 1 atau Dewan Guru"
              className="mt-1.5 h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
            />
            {editNama.trim() && (
              <p className="mt-2 text-[12px] text-[#64748b]">
                Terdeteksi otomatis:{" "}
                <span className="inline-flex rounded-md bg-[#f1f5f9] px-2 py-0.5 font-semibold text-[#1c2e4a]">
                  {inferTingkatFromName(editNama) === "Guru"
                    ? "Guru"
                    : `Tingkat ${inferTingkatFromName(editNama)}`}
                </span>
              </p>
            )}
          </div>

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#1c2e4a] text-[13px] font-semibold text-white transition hover:bg-[#263d61]"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal: Hapus Data Kelas */}
      <AdminModal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <div className="flex flex-col items-center pt-2 text-center">
          <div className="flex h-[56px] w-[56px] items-center justify-center rounded-[14px] bg-[#fef3c7] text-[#d97706]">
            <WarningIcon className="size-7" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold text-[#0f172a]">
            Hapus Data Kelas
          </h2>
          <p className="mt-2 max-w-[440px] text-[13px] leading-relaxed text-[#64748b]">
            Apakah Anda yakin ingin menghapus{" "}
            <span className="font-semibold text-[#0f172a]">
              “{deleteTarget?.nama}”
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </p>

          <div className="mt-7 flex w-full items-center gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#d97706] text-[13px] font-semibold text-white transition hover:bg-[#b45309]"
            >
              Ya, Hapus Kelas
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Modal: Kredensial Kelas */}
      <CredentialModal
        open={Boolean(credentialTarget)}
        kelas={credentialTarget}
        onClose={() => setCredentialTarget(null)}
      />
    </div>
  );
}
