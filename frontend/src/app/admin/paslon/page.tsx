"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useAdmin } from "@/components/admin/AdminContext";
import AdminModal from "@/components/admin/AdminModal";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { AdminErrorCard, AdminLoadingCard } from "@/components/admin/AdminStates";
import SearchableKelasSelect from "@/components/admin/SearchableKelasSelect";
import StatCard from "@/components/admin/StatCard";
import {
  CloseIcon,
  EditIcon,
  EyeIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  WarningIcon,
} from "@/components/admin/AdminIcons";
import {
  PLACEHOLDER_PASLON,
  padNomor,
  toPaslonRow,
  type KelasItem,
  type PaslonRow,
} from "@/data/admin";
import {
  adminCreatePaslon,
  adminDeletePaslon,
  adminListKelas,
  adminListPaslon,
  adminSetPaslonStatus,
  adminUpdatePaslon,
  adminUploadPaslonPhoto,
  apiErrorMessage,
  type AdminPaslon,
  type AdminPaslonInput,
} from "@/lib/api";

function nextNomor(paslon: AdminPaslon[]): string {
  const max = paslon.reduce((acc, p) => Math.max(acc, p.nomor_urut), 0);
  return padNomor(Math.min(99, max + 1));
}

export default function AdminPaslonPage() {
  const { csrfToken, authReady, isAuthenticated, handleAuthError, showToast } =
    useAdmin();
  const [paslonList, setPaslonList] = useState<AdminPaslon[]>([]);
  const [kelasList, setKelasList] = useState<KelasItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [detailTarget, setDetailTarget] = useState<PaslonRow | null>(null);
  const [editTarget, setEditTarget] = useState<PaslonRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PaslonRow | null>(null);

  const [formNomor, setFormNomor] = useState("");
  const [formKetua, setFormKetua] = useState("");
  const [formKetuaKelas, setFormKetuaKelas] = useState("");
  const [formWakil, setFormWakil] = useState("");
  const [formWakilKelas, setFormWakilKelas] = useState("");
  const [formFoto, setFormFoto] = useState(PLACEHOLDER_PASLON);
  const [formFotoFile, setFormFotoFile] = useState<File | null>(null);
  const [formVisi, setFormVisi] = useState("");
  const [formMisiList, setFormMisiList] = useState<string[]>([""]);
  const [formStatus, setFormStatus] = useState<"published" | "draft">("draft");

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthenticated) return;
    let cancelled = false;
    Promise.all([adminListPaslon(), adminListKelas()])
      .then(([paslonRes, kelasRes]) => {
        if (cancelled) return;
        setPaslonList(paslonRes.paslon ?? []);
        setKelasList(kelasRes.kelas ?? []);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (handleAuthError(err)) return;
        setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, isAuthenticated, reloadKey, handleAuthError]);

  const rows = useMemo(() => paslonList.map(toPaslonRow), [paslonList]);

  const filteredPaslon = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.nomor.toLowerCase().includes(q) ||
        p.ketua.nama.toLowerCase().includes(q) ||
        p.wakil.nama.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const dataLengkapCount = rows.filter(
    (p) => p.kelengkapan === "Lengkap"
  ).length;
  const perluDilengkapiCount = rows.filter(
    (p) => p.kelengkapan === "Belum Lengkap"
  ).length;
  const dipublikasikanCount = rows.filter(
    (p) => p.statusPublikasi === "Dipublikasikan"
  ).length;

  const resetFormPhoto = () => {
    setFormFoto(PLACEHOLDER_PASLON);
    setFormFotoFile(null);
  };

  const openAdd = () => {
    setModalError("");
    setEditTarget(null);
    setFormNomor(nextNomor(paslonList));
    setFormKetua("");
    setFormKetuaKelas(kelasList[0]?.nama ?? "");
    setFormWakil("");
    setFormWakilKelas(kelasList[1]?.nama ?? kelasList[0]?.nama ?? "");
    resetFormPhoto();
    setFormVisi("");
    setFormMisiList([""]);
    setFormStatus("draft");
    setAddOpen(true);
  };

  const openEdit = (p: PaslonRow) => {
    setModalError("");
    setAddOpen(false);
    setEditTarget(p);
    setFormNomor(p.nomor);
    setFormKetua(p.ketua.nama);
    setFormKetuaKelas(
      p.ketuaKelas || (p.ketua.kelas === "-" ? "" : p.ketua.kelas)
    );
    setFormWakil(p.wakil.nama);
    setFormWakilKelas(
      p.wakilKelas || (p.wakil.kelas === "-" ? "" : p.wakil.kelas)
    );
    setFormFoto(p.foto);
    setFormFotoFile(null);
    setFormVisi(p.visi);
    setFormMisiList(p.misi.length > 0 ? [...p.misi] : [""]);
    setFormStatus(p.statusKey);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setAddOpen(false);
    setEditTarget(null);
    setModalError("");
    resetFormPhoto();
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setModalError("Ukuran foto maksimal 2 MB.");
      return;
    }
    const allowed = ["image/jpeg", "image/png"];
    if (file.type && !allowed.includes(file.type)) {
      setModalError("Format foto harus JPG atau PNG.");
      return;
    }
    setModalError("");
    setFormFotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormFoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMisiChange = (idx: number, val: string) => {
    setFormMisiList((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleAddMisi = () => {
    setFormMisiList((prev) => [...prev, ""]);
  };

  const handleRemoveMisi = (idx: number) => {
    setFormMisiList((prev) =>
      prev.length <= 1 ? [""] : prev.filter((_, i) => i !== idx)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const isAdd = addOpen;
    if (!isAdd && !editTarget) return;

    const nomor = Number(formNomor);
    if (!Number.isInteger(nomor) || nomor < 1 || nomor > 99) {
      setModalError("Nomor urut paslon harus berupa angka 1 sampai 99.");
      return;
    }
    if (!formKetua.trim() || !formWakil.trim()) {
      setModalError("Nama calon ketua dan wakil ketua wajib diisi.");
      return;
    }
    if (!formKetuaKelas.trim() || !formWakilKelas.trim()) {
      setModalError("Pilih kelas untuk ketua dan wakil terlebih dahulu.");
      return;
    }
    if (!formVisi.trim()) {
      setModalError("Visi paslon wajib diisi.");
      return;
    }
    const misiArr = formMisiList.map((s) => s.trim()).filter(Boolean);
    if (misiArr.length === 0) {
      setModalError("Isi minimal satu poin misi.");
      return;
    }

    const input: AdminPaslonInput = {
      nomor_urut: nomor,
      nama_ketua: formKetua.trim(),
      nama_wakil: formWakil.trim(),
      ketua_kelas: formKetuaKelas.trim(),
      wakil_kelas: formWakilKelas.trim(),
      status_publikasi: formStatus,
      tagline: editTarget?.tagline ?? "",
      visi: formVisi.trim(),
      misi: misiArr,
      program_kerja: editTarget?.programKerja ?? [],
    };

    setSubmitting(true);
    setModalError("");
    let savedId: string | null = null;
    let savedNomor = padNomor(nomor);
    try {
      if (isAdd) {
        const res = await adminCreatePaslon(input, csrfToken);
        savedId = String(res.paslon.id);
        savedNomor = padNomor(res.paslon.nomor_urut);
      } else if (editTarget) {
        const res = await adminUpdatePaslon(editTarget.id, input, csrfToken);
        savedId = String(res.paslon.id);
        savedNomor = padNomor(res.paslon.nomor_urut);
      }

      let photoWarning = "";
      if (savedId && formFotoFile) {
        try {
          await adminUploadPaslonPhoto(savedId, formFotoFile, csrfToken);
        } catch (err) {
          if (handleAuthError(err)) return;
          photoWarning = apiErrorMessage(err);
        }
      }

      setAddOpen(false);
      setEditTarget(null);
      resetFormPhoto();
      reload();
      if (photoWarning) {
        showToast(
          `Paslon ${savedNomor} tersimpan, namun foto gagal diunggah: ${photoWarning}`,
          "warning"
        );
      } else {
        showToast(
          isAdd
            ? `Paslon ${savedNomor} berhasil ditambahkan`
            : `Data Paslon ${savedNomor} diperbarui`
        );
      }
    } catch (err) {
      if (handleAuthError(err)) return;
      setModalError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: PaslonRow) => {
    if (togglingId) return;
    const nextStatus = item.statusKey === "published" ? "draft" : "published";
    setTogglingId(item.id);
    try {
      const res = await adminSetPaslonStatus(item.id, nextStatus, csrfToken);
      setPaslonList((prev) =>
        prev.map((p) => (p.id === res.paslon.id ? res.paslon : p))
      );
      showToast(
        `Paslon ${item.nomor} diubah ke ${
          nextStatus === "published" ? "Dipublikasikan" : "Draft"
        }`
      );
      reload();
    } catch (err) {
      if (handleAuthError(err)) return;
      showToast(apiErrorMessage(err), "warning");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || submitting) return;
    const deletedNomor = deleteTarget.nomor;
    setSubmitting(true);
    setModalError("");
    try {
      await adminDeletePaslon(deleteTarget.id, csrfToken);
      setDeleteTarget(null);
      reload();
      showToast(`Paslon ${deletedNomor} dihapus`, "warning");
    } catch (err) {
      if (handleAuthError(err)) return;
      setModalError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const initialLoading = loading && paslonList.length === 0;
  const initialError = Boolean(error) && paslonList.length === 0 && !loading;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Data Pasangan Calon"
        subtitle="Kelola profil paslon (1 foto pasangan), relasi kelas, visi misi, dan status publikasi."
      />

      {initialLoading ? (
        <AdminLoadingCard label="Memuat data paslon..." />
      ) : initialError ? (
        <AdminErrorCard
          message={error ?? "Gagal memuat data paslon."}
          onRetry={reload}
        />
      ) : (
        <>
          {error && (
            <div className="flex flex-col items-start justify-between gap-2 rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[12.5px] font-medium text-[#b91c1c] sm:flex-row sm:items-center">
              <span>{error}</span>
              <button
                type="button"
                onClick={reload}
                className="cursor-pointer text-[12px] font-semibold underline underline-offset-2"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Top 4 Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Paslon"
              value={paslonList.length}
              subtitle="Kandidat terdaftar"
              tone="navy"
              compactValue
            />
            <StatCard
              title="Data Lengkap"
              value={dataLengkapCount}
              subtitle="Siap dipublikasikan"
              tone="navy"
              compactValue
            />
            <StatCard
              title="Perlu Dilengkapi"
              value={perluDilengkapiCount}
              subtitle="Menunggu kelengkapan"
              tone="amber"
              compactValue
            />
            <StatCard
              title="Dipublikasikan"
              value={dipublikasikanCount}
              subtitle="Tampil di halaman pemilih"
              tone="green"
              compactValue
            />
          </div>

          {/* Main Card */}
          <div className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-[18px] font-bold text-[#0f172a]">
                  Manajemen Paslon
                </h2>
                <p className="text-[12px] text-[#64748b]">
                  Klik badge Status Publikasi untuk mengganti status tayang secara
                  cepat
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-[300px] sm:flex-initial">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama paslon atau nomor urut..."
                    className="h-[38px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] pl-9 pr-3 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15"
                  />
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={openAdd}
                  className="inline-flex h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#263d61]"
                >
                  <PlusIcon className="size-4" />
                  <span>Tambah Paslon</span>
                </motion.button>
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="mt-5 space-y-3 md:hidden">
              {filteredPaslon.map((row) => (
                <div
                  key={`mobile-${row.id}`}
                  className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={row.foto}
                        alt={`Foto Paslon ${row.nomor}`}
                        className="size-12 shrink-0 rounded-[10px] border border-[#e2e8f0] bg-white object-cover object-top"
                      />
                      <div>
                        <span className="inline-block rounded-md bg-[#1c2e4a] px-2 py-0.5 text-[10.5px] font-bold text-white">
                          Paslon {row.nomor}
                        </span>
                        <p className="mt-1 text-[14px] font-bold leading-tight text-[#0f172a]">
                          {row.ketua.nama} &amp; {row.wakil.nama}
                        </p>
                        <p className="text-[11.5px] text-[#64748b]">
                          {row.ketua.kelas} &bull; {row.wakil.kelas}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          row.kelengkapan === "Lengkap"
                            ? "bg-[#dcfce7] text-[#15803d]"
                            : "bg-[#fef3c7] text-[#b45309]"
                        }`}
                      >
                        {row.kelengkapan}
                      </span>
                      <button
                        type="button"
                        disabled={togglingId === row.id}
                        onClick={() => handleToggleStatus(row)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold disabled:cursor-wait disabled:opacity-60 ${
                          row.statusPublikasi === "Dipublikasikan"
                            ? "bg-[#dbeafe] text-[#1d4ed8]"
                            : "bg-[#e2e8f0] text-[#475569]"
                        }`}
                      >
                        {row.statusPublikasi}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(row)}
                        title="Lihat Detail"
                        className="cursor-pointer rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#475569]"
                      >
                        <EyeIcon className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        title="Edit Paslon"
                        className="cursor-pointer rounded-lg border border-[#e2e8f0] bg-white p-1.5 text-[#475569]"
                      >
                        <EditIcon className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModalError("");
                          setDeleteTarget(row);
                        }}
                        title="Hapus Paslon"
                        className="cursor-pointer rounded-lg border border-[#fed7aa] bg-[#fffbeb] p-1.5 text-[#d97706]"
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {filteredPaslon.length === 0 && (
                <div className="rounded-[12px] border border-[#e2e8f0] py-8 text-center text-[13px] text-[#64748b]">
                  <p>Tidak ada paslon yang cocok dengan pencarian.</p>
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="mt-2 cursor-pointer text-[12px] font-semibold text-[#1c2e4a] underline"
                    >
                      Reset Pencarian
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="mt-5 hidden overflow-x-auto rounded-[12px] border border-[#e2e8f0] md:block">
              <table className="w-full min-w-[860px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
                    <th className="w-[100px] px-4 py-3.5 text-center">
                      No. Paslon
                    </th>
                    <th className="w-[96px] px-4 py-3.5 text-center">Foto</th>
                    <th className="px-4 py-3.5">Ketua</th>
                    <th className="px-4 py-3.5">Wakil</th>
                    <th className="px-4 py-3.5 text-center">Kelengkapan</th>
                    <th className="px-4 py-3.5 text-center">Status Publikasi</th>
                    <th className="w-[140px] px-4 py-3.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0] bg-white">
                  {filteredPaslon.map((row) => (
                    <motion.tr
                      layout
                      key={row.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25 }}
                      className="transition-colors hover:bg-[#f8fafc]"
                    >
                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#f1f5f9] text-[13px] font-bold text-[#1c2e4a]">
                          {row.nomor}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-center">
                          <img
                            src={row.foto}
                            alt={`Foto Paslon ${row.nomor}`}
                            className="size-11 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] object-cover object-top"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[14px] font-semibold leading-tight text-[#0f172a]">
                          {row.ketua.nama}
                        </p>
                        <p className="mt-1 text-[12px] leading-tight text-[#64748b]">
                          {row.ketua.kelas}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[14px] font-semibold leading-tight text-[#0f172a]">
                          {row.wakil.nama}
                        </p>
                        <p className="mt-1 text-[12px] leading-tight text-[#64748b]">
                          {row.wakil.kelas}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold ${
                            row.kelengkapan === "Lengkap"
                              ? "bg-[#dcfce7] text-[#15803d]"
                              : "bg-[#fef3c7] text-[#b45309]"
                          }`}
                        >
                          {row.kelengkapan}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          disabled={togglingId === row.id}
                          onClick={() => handleToggleStatus(row)}
                          title="Klik untuk ubah status publikasi"
                          className={`inline-flex cursor-pointer items-center rounded-full px-3 py-1 text-[12px] font-semibold transition hover:opacity-80 disabled:cursor-wait disabled:opacity-60 ${
                            row.statusPublikasi === "Dipublikasikan"
                              ? "bg-[#dbeafe] text-[#1d4ed8]"
                              : "bg-[#f1f5f9] text-[#475569]"
                          }`}
                        >
                          {row.statusPublikasi}
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(row)}
                            title="Lihat Detail"
                            className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#475569] transition hover:border-[#e2e8f0] hover:bg-white hover:text-[#1c2e4a] hover:shadow-xs"
                          >
                            <EyeIcon className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            title="Edit Paslon"
                            className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#475569] transition hover:border-[#e2e8f0] hover:bg-white hover:text-[#1c2e4a] hover:shadow-xs"
                          >
                            <EditIcon className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalError("");
                              setDeleteTarget(row);
                            }}
                            title="Hapus Paslon"
                            className="cursor-pointer rounded-lg border border-transparent p-1.5 text-[#d97706] transition hover:border-[#fed7aa] hover:bg-[#fffbeb] hover:shadow-xs"
                          >
                            <TrashIcon className="size-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  {filteredPaslon.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-[13px] text-[#64748b]"
                      >
                        <p>Tidak ada paslon yang cocok dengan pencarian.</p>
                        {search && (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="mt-2 cursor-pointer text-[12px] font-semibold text-[#1c2e4a] underline"
                          >
                            Reset Pencarian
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
              <span className="font-semibold text-[#0f172a]">
                {filteredPaslon.length}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-[#0f172a]">
                {paslonList.length}
              </span>{" "}
              paslon.
            </p>
          </div>
        </>
      )}

      {/* Modal: Detail Pasangan Calon (Sesuai Figma Frame 10) */}
      <AdminModal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        maxWidthClass="max-w-[780px]"
      >
        {detailTarget && (
          <div>
            <h2 className="text-[22px] font-bold text-[#1c2e4a]">
              Detail Pasangan Calon
            </h2>
            <p className="mt-0.5 text-[13px] text-[#4d617d]">
              Pasangan Calon Nomor Urut {detailTarget.nomor}
            </p>

            {/* 2-Column Content: Left Photo, Right Visi & Misi */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <div className="aspect-square w-full overflow-hidden rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa]">
                  <img
                    src={detailTarget.foto}
                    alt={`Paslon ${detailTarget.nomor}`}
                    className="size-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3.5 sm:col-span-7">
                {/* Visi Box */}
                <div className="rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa] p-4">
                  <h3 className="text-[13px] font-bold text-[#1c2e4a]">Visi</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#334155]">
                    {detailTarget.visi}
                  </p>
                </div>

                {/* Misi Box */}
                <div className="flex-1 rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa] p-4">
                  <h3 className="text-[13px] font-bold text-[#1c2e4a]">Misi</h3>
                  <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-[13px] leading-relaxed text-[#334155]">
                    {detailTarget.misi.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>

            {/* Bottom Card: Identitas Paslon */}
            <div className="mt-4 rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa] p-4">
              <h3 className="text-[13px] font-bold text-[#1c2e4a]">
                Identitas Paslon
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium text-[#6b7d96]">
                    Calon Ketua
                  </p>
                  <p className="mt-0.5 text-[14px] font-bold text-[#1c2e4a]">
                    {detailTarget.ketua.nama}
                  </p>
                  <p className="text-[12px] text-[#4d617d]">
                    {detailTarget.ketua.kelas}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#6b7d96]">
                    Calon Wakil Ketua
                  </p>
                  <p className="mt-0.5 text-[14px] font-bold text-[#1c2e4a]">
                    {detailTarget.wakil.nama}
                  </p>
                  <p className="text-[12px] text-[#4d617d]">
                    {detailTarget.wakil.kelas}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Modal: Edit / Tambah Pasangan Calon (Sesuai Figma Frame 11) */}
      <AdminModal
        open={addOpen || Boolean(editTarget)}
        onClose={closeFormModal}
        maxWidthClass="max-w-[820px]"
      >
        <form onSubmit={handleSave}>
          <div className="flex flex-col justify-between gap-2 pr-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[22px] font-bold text-[#1c2e4a]">
                {addOpen ? "Tambah Pasangan Calon" : "Edit Pasangan Calon"}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#4d617d]">
                {addOpen
                  ? "Lengkapi data pasangan calon baru."
                  : "Ubah data pasangan calon."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                disabled={submitting}
                value={formNomor}
                onChange={(e) => setFormNomor(e.target.value)}
                aria-label="Nomor Urut"
                title="Nomor Urut Paslon"
                className="h-[34px] w-[58px] rounded-[8px] border border-[#cbd5e1] bg-[#f8fafc] text-center text-[13px] font-bold text-[#1c2e4a] focus:border-[#1c2e4a] focus:bg-white focus:outline-none disabled:opacity-60"
              />
              <select
                value={formStatus}
                disabled={submitting}
                onChange={(e) =>
                  setFormStatus(e.target.value as "published" | "draft")
                }
                className="h-[34px] cursor-pointer rounded-[8px] border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none disabled:opacity-60"
              >
                <option value="draft">Draft</option>
                <option value="published">Dipublikasikan</option>
              </select>
            </div>
          </div>

          {/* 2-Column Content: Left Hover-Upload Photo, Right Visi & Dynamic Misi */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
            {/* Left Photo with Hover Upload Overlay */}
            <div className="sm:col-span-5">
              <label className="group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa]">
                <img
                  src={formFoto || PLACEHOLDER_PASLON}
                  alt="Foto Pasangan Calon"
                  className="size-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1c2e4a]/65 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <svg
                    className="size-8 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span className="mt-2 text-[12px] font-semibold text-white">
                    Ubah Foto Paslon
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  disabled={submitting}
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />
              </label>
              <p className="mt-2 text-[11.5px] text-[#6b7d96]">
                JPG/PNG, maksimal 2 MB. Foto diunggah otomatis saat menyimpan.
              </p>
            </div>

            {/* Right Visi & Misi */}
            <div className="flex flex-col gap-3.5 sm:col-span-7">
              <div>
                <label className="block text-[13px] font-bold text-[#1c2e4a]">
                  Visi
                </label>
                <textarea
                  rows={3}
                  required
                  disabled={submitting}
                  value={formVisi}
                  onChange={(e) => setFormVisi(e.target.value)}
                  placeholder="Tuliskan visi pasangan calon..."
                  className="mt-1.5 w-full rounded-[10px] border border-[#cbd5e1] bg-white p-3 text-[13px] leading-relaxed text-[#1c2e4a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15 disabled:opacity-60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-[13px] font-bold text-[#1c2e4a]">
                    Misi
                  </label>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleAddMisi}
                    className="cursor-pointer text-[12px] font-semibold text-[#2563eb] hover:text-[#1d4ed8] disabled:opacity-60"
                  >
                    + Tambah Misi
                  </button>
                </div>

                <div className="mt-1.5 max-h-[220px] space-y-2 overflow-y-auto pr-1">
                  {formMisiList.map((misiItem, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-4 shrink-0 text-[12px] font-semibold text-[#4d617d]">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        disabled={submitting}
                        value={misiItem}
                        onChange={(e) => handleMisiChange(idx, e.target.value)}
                        placeholder={`Poin misi ke-${idx + 1}...`}
                        className="h-[36px] flex-1 rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[12.5px] text-[#1c2e4a] placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none disabled:opacity-60"
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleRemoveMisi(idx)}
                        aria-label={`Hapus misi ${idx + 1}`}
                        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#6b7d96] transition hover:bg-[#f3f6fa] hover:text-[#1c2e4a] disabled:opacity-60"
                      >
                        <CloseIcon className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Card: Identitas Paslon */}
          <div className="mt-4 rounded-[14px] border border-[#e4ebf3] bg-[#f3f6fa] p-4">
            <h3 className="text-[13px] font-bold text-[#1c2e4a]">
              Identitas Paslon
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-[11.5px] font-medium text-[#6b7d96]">
                  Calon Ketua
                </p>
                <input
                  type="text"
                  required
                  disabled={submitting}
                  value={formKetua}
                  onChange={(e) => setFormKetua(e.target.value)}
                  placeholder="Nama Calon Ketua"
                  className="h-[38px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none disabled:opacity-60"
                />
                <SearchableKelasSelect
                  options={kelasList}
                  value={formKetuaKelas}
                  onChange={setFormKetuaKelas}
                  disabled={submitting}
                  placeholder="Cari & pilih kelas..."
                />
              </div>

              <div className="space-y-2">
                <p className="text-[11.5px] font-medium text-[#6b7d96]">
                  Calon Wakil Ketua
                </p>
                <input
                  type="text"
                  required
                  disabled={submitting}
                  value={formWakil}
                  onChange={(e) => setFormWakil(e.target.value)}
                  placeholder="Nama Calon Wakil Ketua"
                  className="h-[38px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none disabled:opacity-60"
                />
                <SearchableKelasSelect
                  options={kelasList}
                  value={formWakilKelas}
                  onChange={setFormWakilKelas}
                  disabled={submitting}
                  placeholder="Cari & pilih kelas..."
                />
              </div>
            </div>
          </div>

          {modalError && (
            <p
              role="alert"
              className="mt-4 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
            >
              {modalError}
            </p>
          )}

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={closeFormModal}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#4d617d] transition hover:bg-[#f7f9fc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <motion.button
              type="submit"
              disabled={submitting}
              whileTap={{ scale: submitting ? 1 : 0.98 }}
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#1c2e4a] text-[13px] font-semibold text-white transition hover:bg-[#263d61] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan Perubahan"}
            </motion.button>
          </div>
        </form>
      </AdminModal>

      {/* Modal: Hapus Data Paslon (Sesuai Figma Screenshot) */}
      <AdminModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (submitting) return;
          setDeleteTarget(null);
        }}
      >
        <div className="flex flex-col items-center pt-2 text-center">
          <div className="flex h-[56px] w-[56px] items-center justify-center rounded-[14px] bg-[#fff2de] text-[#d97706]">
            <WarningIcon className="size-7" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold text-[#1c2e4a]">
            Hapus Data Paslon
          </h2>
          <p className="mt-2 max-w-[440px] text-[13px] leading-relaxed text-[#4d617d]">
            Apakah Anda yakin ingin menghapus data pasangan calon berikut?
          </p>
          <p className="mt-2 text-[13px] font-bold text-[#1c2e4a]">
            Paslon {deleteTarget?.nomor}
          </p>
          <p className="text-[13px] font-medium text-[#4d617d]">
            {deleteTarget?.ketua.nama} &amp; {deleteTarget?.wakil.nama}
          </p>

          {modalError && (
            <p
              role="alert"
              className="mt-4 w-full rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
            >
              {modalError}
            </p>
          )}

          <div className="mt-7 flex w-full items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setDeleteTarget(null)}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#4d617d] transition hover:bg-[#f7f9fc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <motion.button
              type="button"
              disabled={submitting}
              whileTap={{ scale: submitting ? 1 : 0.98 }}
              onClick={handleDelete}
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#d97706] text-[13px] font-semibold text-white transition hover:bg-[#b45309] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Menghapus..." : "Ya, Hapus Paslon"}
            </motion.button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
