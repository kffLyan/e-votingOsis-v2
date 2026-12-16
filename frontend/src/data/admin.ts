import type {
  AdminKelas,
  AdminPaslon,
  AdminTingkat,
  ApiProgramItem,
} from "@/lib/api";

export type TingkatCode = AdminTingkat;
export type KelasItem = AdminKelas;

export const PLACEHOLDER_PASLON = "/assets/placeholder-paslon.svg";

export const PASLON_COLORS = [
  "#1c2e4a",
  "#3b6cb7",
  "#8fb3e2",
  "#16a34a",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#0891b2",
];

export function paslonColor(index: number): string {
  return PASLON_COLORS[index % PASLON_COLORS.length];
}

export function inferTingkatFromName(nama: string): TingkatCode {
  const upper = nama.trim().toUpperCase();
  if (/^(XII|12)(\b|\s|-|_)/.test(upper)) return "XII";
  if (/^(XI|11)(\b|\s|-|_)/.test(upper)) return "XI";
  if (/^(X|10)(\b|\s|-|_)/.test(upper)) return "X";
  if (/(GURU|STAF|STAFF|TENDIK|TU\b|KEPSEK)/.test(upper)) return "Guru";
  return "Guru";
}

export function padNomor(nomor: number | string): string {
  return String(nomor).padStart(2, "0");
}

export function formatTanggal(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "short",
      year: "numeric",
    })
      .format(date)
      .replace(/\./g, "");
  } catch {
    return "-";
  }
}

export function formatPercent(
  value: number,
  fractionDigits = 2
): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toLocaleString("id-ID", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}%`;
}

export interface PaslonRow {
  id: string;
  apiId: number;
  nomorUrut: number;
  nomor: string;
  ketua: { nama: string; kelas: string };
  wakil: { nama: string; kelas: string };
  ketuaKelas: string;
  wakilKelas: string;
  foto: string;
  kelengkapan: "Lengkap" | "Belum Lengkap";
  statusPublikasi: "Dipublikasikan" | "Draft";
  statusKey: "published" | "draft";
  visi: string;
  misi: string[];
  tagline: string;
  programKerja: ApiProgramItem[];
}

export function toPaslonRow(p: AdminPaslon): PaslonRow {
  const published = p.status_publikasi === "published";
  return {
    id: String(p.id),
    apiId: p.id,
    nomorUrut: p.nomor_urut,
    nomor: padNomor(p.nomor_urut),
    ketua: {
      nama: p.nama_ketua,
      kelas: p.ketua_kelas || "-",
    },
    wakil: {
      nama: p.nama_wakil,
      kelas: p.wakil_kelas || "-",
    },
    ketuaKelas: p.ketua_kelas,
    wakilKelas: p.wakil_kelas,
    foto: p.foto_url || PLACEHOLDER_PASLON,
    kelengkapan: p.kelengkapan,
    statusPublikasi: published ? "Dipublikasikan" : "Draft",
    statusKey: published ? "published" : "draft",
    visi: p.visi,
    misi: p.misi ?? [],
    tagline: p.tagline ?? "",
    programKerja: p.program_kerja ?? [],
  };
}
