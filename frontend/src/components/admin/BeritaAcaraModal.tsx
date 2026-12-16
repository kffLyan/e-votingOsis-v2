"use client";

import React, { useState } from "react";
import type { AdminDashboard } from "@/lib/api";
import { formatPercent, padNomor } from "@/data/admin";
import AdminModal from "./AdminModal";
import { DownloadIcon } from "./AdminIcons";

interface BeritaAcaraModalProps {
  open: boolean;
  onClose: () => void;
  dashboard: AdminDashboard | null;
}

function formatHariTanggal(date: Date): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "16 Desember 2026";
  }
}

export default function BeritaAcaraModal({
  open,
  onClose,
  dashboard,
}: BeritaAcaraModalProps) {
  const [nomorSurat, setNomorSurat] = useState("001/BA-KPU-OSIS/XII/2026");
  const [customHariTanggal, setCustomHariTanggal] = useState<string | null>(
    null
  );
  const [tempat, setTempat] = useState("Aula SMK Budi Bakti Ciwidey");
  const [ketuaPanitia, setKetuaPanitia] = useState("Ketua Panitia KPU OSIS");
  const [pembinaOsis, setPembinaOsis] = useState("Pembina OSIS");

  const hariTanggal =
    customHariTanggal ??
    (dashboard?.generated_at
      ? formatHariTanggal(new Date(dashboard.generated_at))
      : "");

  const results = dashboard?.results ?? [];
  const totalPemilih = dashboard?.total_voters ?? 0;
  const sudahMemilih = dashboard?.voted_voters ?? 0;
  const belumMemilih = dashboard?.not_voted_voters ?? 0;
  const partisipasiPct = dashboard?.participation_percentage ?? 0;
  const totalSuaraSah =
    dashboard?.total_votes ??
    results.reduce((acc, item) => acc + item.votes, 0);
  const tanggalTandaTangan = hariTanggal.includes(",")
    ? hariTanggal.slice(hariTanggal.indexOf(",") + 1).trim()
    : hariTanggal;

  const handlePrint = () => {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
    const prevTitle = document.title;
    document.title = `Berita Acara E-Voting OSIS - ${dateStr}`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = prevTitle;
      },
      { once: true }
    );
    window.print();
  };

  const documentContent = (
    <div className="bg-white font-[family-name:Georgia,'Times_New_Roman',serif] text-black">
      {/* Kop Surat */}
      <div className="flex items-center gap-4 pb-2.5">
        <img
          src="/assets/logo-bebesye.png"
          alt="Logo Sekolah"
          className="size-14 shrink-0 object-contain"
        />
        <div className="flex-1 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#334155] print:text-black">
            KOMISI PEMILIHAN UMUM OSIS (KPU OSIS)
          </p>
          <h1 className="text-[17px] font-bold uppercase tracking-tight text-black">
            SMK BUDI BAKTI CIWIDEY
          </h1>
          <p className="text-[10px] text-[#475569] print:text-black">
            Jl. Babakan Tiga No. 82 Ciwidey, Kec. Ciwidey, Kab. Bandung 40973
          </p>
        </div>
        <div className="w-14 shrink-0" />
      </div>
      <div className="border-t-2 border-black pt-[2px]">
        <div className="border-t border-black" />
      </div>

      {/* Judul Dokumen */}
      <div className="mt-4 text-center">
        <h2 className="text-[13px] font-bold uppercase tracking-wide underline underline-offset-4">
          BERITA ACARA PEMUNGUTAN DAN PENGHITUNGAN SUARA
        </h2>
        <p className="mt-1 text-[11.5px] font-semibold uppercase">
          PEMILIHAN KETUA &amp; WAKIL KETUA OSIS PERIODE 2027/2028
        </p>
        <p className="mt-0.5 text-[10.5px] text-[#475569] print:text-black">
          Nomor: {nomorSurat}
        </p>
      </div>

      {/* Pembukaan */}
      <p className="mt-4 text-justify text-[11px] leading-[1.6]">
        Pada hari ini <span className="font-semibold">{hariTanggal}</span>,
        bertempat di <span className="font-semibold">{tempat}</span>, telah
        dilaksanakan pemungutan dan penghitungan suara Pemilihan Ketua dan Wakil
        Ketua OSIS SMK Budi Bakti Ciwidey secara elektronik (E-Voting) dengan
        rincian hasil sebagai berikut:
      </p>

      {/* I. Rekapitulasi Pemilih */}
      <div className="mt-3.5">
        <h3 className="text-[11px] font-bold uppercase">
          I. Rekapitulasi Data Pemilih
        </h3>
        <table className="mt-1.5 w-full border-collapse border border-black text-[11px]">
          <tbody>
            <tr>
              <td className="border border-black px-2.5 py-1">
                Jumlah Pemilih Terdaftar (DPT)
              </td>
              <td className="w-[130px] border border-black px-2.5 py-1 text-right font-semibold tabular-nums">
                {totalPemilih.toLocaleString("id-ID")} pemilih
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1">
                Pemilih Menggunakan Hak Suara
              </td>
              <td className="border border-black px-2.5 py-1 text-right font-semibold tabular-nums">
                {sudahMemilih.toLocaleString("id-ID")} pemilih
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2.5 py-1">
                Pemilih Tidak Menggunakan Hak Suara
              </td>
              <td className="border border-black px-2.5 py-1 text-right font-semibold tabular-nums">
                {belumMemilih.toLocaleString("id-ID")} pemilih
              </td>
            </tr>
            <tr className="bg-[#f8fafc] print:bg-[#f1f5f9]">
              <td className="border border-black px-2.5 py-1 font-semibold">
                Persentase Partisipasi Pemilih
              </td>
              <td className="border border-black px-2.5 py-1 text-right font-bold tabular-nums">
                {formatPercent(partisipasiPct, 1)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* II. Perolehan Suara */}
      <div className="mt-3.5">
        <h3 className="text-[11px] font-bold uppercase">
          II. Perolehan Suara Pasangan Calon
        </h3>
        <table className="mt-1.5 w-full border-collapse border border-black text-[11px]">
          <thead>
            <tr className="bg-[#f8fafc] print:bg-[#f1f5f9]">
              <th className="w-[62px] border border-black px-2 py-1.5 text-center">
                No.
              </th>
              <th className="border border-black px-2.5 py-1.5 text-left">
                Pasangan Calon Ketua &amp; Wakil Ketua
              </th>
              <th className="w-[100px] border border-black px-2.5 py-1.5 text-right">
                Suara
              </th>
              <th className="w-[82px] border border-black px-2.5 py-1.5 text-right">
                Persentase
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => (
              <tr key={item.paslon_id}>
                <td className="border border-black px-2 py-1.5 text-center font-semibold">
                  {padNomor(item.nomor_urut)}
                </td>
                <td className="border border-black px-2.5 py-1.5">
                  {item.nama_ketua} &amp; {item.nama_wakil}
                </td>
                <td className="border border-black px-2.5 py-1.5 text-right font-semibold tabular-nums">
                  {item.votes.toLocaleString("id-ID")}
                </td>
                <td className="border border-black px-2.5 py-1.5 text-right tabular-nums">
                  {formatPercent(item.percentage, 2)}
                </td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="border border-black px-2.5 py-2 text-center text-[10.5px] text-[#475569]"
                >
                  Belum ada data pasangan calon.
                </td>
              </tr>
            )}
            <tr className="bg-[#f8fafc] font-bold print:bg-[#f1f5f9]">
              <td colSpan={2} className="border border-black px-2.5 py-1.5 text-right">
                Total Suara Sah
              </td>
              <td className="border border-black px-2.5 py-1.5 text-right tabular-nums">
                {totalSuaraSah.toLocaleString("id-ID")}
              </td>
              <td className="border border-black px-2.5 py-1.5 text-right tabular-nums">
                {totalSuaraSah > 0 ? "100%" : "0%"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Penutup */}
      <p className="mt-3.5 text-justify text-[11px] leading-[1.6]">
        Demikian berita acara ini dibuat dengan sebenar-benarnya untuk dapat
        dipergunakan sebagaimana mestinya.
      </p>

      {/* Tanda Tangan */}
      <div className="mt-5 grid grid-cols-2 gap-8 text-center text-[11px]">
        <div>
          <p>Mengetahui,</p>
          <p className="font-semibold">Pembina OSIS</p>
          <div className="h-12" />
          <p className="font-bold underline underline-offset-4">{pembinaOsis}</p>
        </div>
        <div>
          <p>Ciwidey, {tanggalTandaTangan}</p>
          <p className="font-semibold">Ketua Panitia Pelaksana</p>
          <div className="h-12" />
          <p className="font-bold underline underline-offset-4">{ketuaPanitia}</p>
        </div>
      </div>

      {results.length > 0 && (
        <div className="mt-5">
          <p className="text-center text-[10.5px] font-semibold">
            Saksi Pasangan Calon:
          </p>
          <div
            className="mt-2 grid gap-6 text-center text-[10.5px]"
            style={{
              gridTemplateColumns: `repeat(${Math.min(results.length, 3)}, minmax(0, 1fr))`,
            }}
          >
            {results.map((item) => (
              <div key={`saksi-${item.paslon_id}`}>
                <p>Saksi Paslon {padNomor(item.nomor_urut)}</p>
                <div className="h-10" />
                <p className="border-t border-black pt-1">
                  ( ......................... )
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AdminModal open={open} onClose={onClose} maxWidthClass="max-w-[1060px]">
      {/* Screen Layout: Form + Live A4 Document Preview */}
      <div className="print:hidden">
        <div className="border-b border-[#e4ebf3] pb-3.5 pr-8">
          <h2 className="text-[20px] font-bold text-[#1c2e4a]">
            Cetak Berita Acara Pemilihan
          </h2>
          <p className="mt-0.5 text-[13px] text-[#4d617d]">
            Sesuaikan keterangan dokumen di kiri dan lihat pratinjau lembar A4 di kanan.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Form */}
          <div className="space-y-3.5 lg:col-span-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-[#1c2e4a]">
                Nomor Berita Acara
              </label>
              <input
                type="text"
                value={nomorSurat}
                onChange={(e) => setNomorSurat(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[10px] border border-[#cbd5e1] px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#1c2e4a]">
                Hari &amp; Tanggal
              </label>
              <input
                type="text"
                value={hariTanggal}
                onChange={(e) => setCustomHariTanggal(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[10px] border border-[#cbd5e1] px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#1c2e4a]">
                Tempat Pelaksanaan
              </label>
              <input
                type="text"
                value={tempat}
                onChange={(e) => setTempat(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[10px] border border-[#cbd5e1] px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#1c2e4a]">
                Nama Ketua Panitia
              </label>
              <input
                type="text"
                value={ketuaPanitia}
                onChange={(e) => setKetuaPanitia(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[10px] border border-[#cbd5e1] px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#1c2e4a]">
                Nama Pembina OSIS
              </label>
              <input
                type="text"
                value={pembinaOsis}
                onChange={(e) => setPembinaOsis(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[10px] border border-[#cbd5e1] px-3 text-[13px] text-[#1c2e4a] focus:border-[#1c2e4a] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-[40px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white px-4 text-[13px] font-semibold text-[#4d617d] hover:bg-[#f7f9fc]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white hover:bg-[#263d61]"
              >
                <DownloadIcon className="size-4" />
                <span>Cetak A4 (PDF)</span>
              </button>
            </div>
          </div>

          {/* Right Live A4 Preview */}
          <div className="overflow-x-auto rounded-[12px] border border-[#dce4ef] bg-[#f3f6fa] p-2.5 sm:p-4 lg:col-span-8">
            <div className="mx-auto min-w-[480px] max-w-[660px] rounded-[6px] border border-[#cbd5e1] bg-white p-4 shadow-sm sm:p-7">
              {documentContent}
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Single-Page A4 Print Sheet */}
      <div className="hidden print:block print:p-[14mm]">
        {documentContent}
      </div>
    </AdminModal>
  );
}
