export type TingkatCode = "X" | "XI" | "XII" | "Guru";

export function inferTingkatFromName(nama: string): TingkatCode {
  const upper = nama.trim().toUpperCase();
  if (/^(XII|12)(\b|\s|-|_)/.test(upper)) return "XII";
  if (/^(XI|11)(\b|\s|-|_)/.test(upper)) return "XI";
  if (/^(X|10)(\b|\s|-|_)/.test(upper)) return "X";
  if (/(GURU|STAF|STAFF|TENDIK|TU\b|KEPSEK)/.test(upper)) return "Guru";
  return "Guru";
}

export interface TokenItem {
  id: string;
  nomor: string;
  pin: string;
  used: boolean;
}

export interface KelasItem {
  id: string;
  nama: string;
  tingkat: TingkatCode;
  totalToken: number;
  belumDigunakan: number;
  sudahMemilih: number;
  tanggalTerdaftar: string;
  tokens: TokenItem[];
}

export interface ClassParticipationItem {
  nama: string;
  jumlah: number;
}

export interface PaslonAdminItem {
  id: string;
  nomor: string;
  ketua: {
    nama: string;
    kelas: string;
  };
  wakil: {
    nama: string;
    kelas: string;
  };
  foto: string;
  kelengkapan: "Lengkap" | "Belum Lengkap";
  statusPublikasi: "Dipublikasikan" | "Draft";
  visi: string;
  misi: string[];
}

export const VOTE_ACQUISITION = [
  { paslon: "01", label: "Paslon 01", votes: 560, percentage: "28.72%", color: "#1c2e4a" },
  { paslon: "02", label: "Paslon 02", votes: 600, percentage: "30.77%", color: "#3b6cb7" },
  { paslon: "03", label: "Paslon 03", votes: 790, percentage: "40.51%", color: "#8fb3e2" },
];

export const CLASS_PARTICIPATION: Record<TingkatCode, ClassParticipationItem[]> = {
  X: [
    { nama: "X PPLG 1", jumlah: 38 },
    { nama: "X DKV 1", jumlah: 36 },
    { nama: "X BRP 1", jumlah: 34 },
    { nama: "X PPLG 2", jumlah: 21 },
    { nama: "X DKV 2", jumlah: 14 },
    { nama: "X BRP 2", jumlah: 11 },
  ],
  XI: [
    { nama: "XI PPLG 1", jumlah: 35 },
    { nama: "XI DKV 1", jumlah: 29 },
    { nama: "XI BRP 1", jumlah: 24 },
    { nama: "XI PPLG 2", jumlah: 18 },
    { nama: "XI DKV 2", jumlah: 12 },
    { nama: "XI BRP 2", jumlah: 8 },
  ],
  XII: [
    { nama: "XII PPLG 1", jumlah: 32 },
    { nama: "XII DKV 1", jumlah: 27 },
    { nama: "XII BRP 1", jumlah: 19 },
    { nama: "XII PPLG 2", jumlah: 15 },
    { nama: "XII DKV 2", jumlah: 10 },
    { nama: "XII BRP 2", jumlah: 6 },
  ],
  Guru: [
    { nama: "Dewan Guru", jumlah: 28 },
    { nama: "Staf & Tata Usaha", jumlah: 12 },
  ],
};

function makeSampleTokens(prefix: string): TokenItem[] {
  const samplePins = [
    { pin: `${prefix}Z53`, used: false },
    { pin: `${prefix}Z54`, used: false },
    { pin: `${prefix}Z55`, used: false },
    { pin: `${prefix}Z56`, used: false },
    { pin: `${prefix}Z57`, used: false },
    { pin: `${prefix}Z58`, used: false },
    { pin: `${prefix}Z59`, used: false },
    { pin: `${prefix}Z60`, used: true },
  ];
  return samplePins.map((item, idx) => ({
    id: `${prefix}-${idx + 1}`,
    nomor: String(idx + 1).padStart(2, "0"),
    pin: item.pin,
    used: item.used,
  }));
}

export const INITIAL_KELAS: KelasItem[] = [
  {
    id: "x-brp-1",
    nama: "X BRP 1",
    tingkat: "X",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("O5Z"),
  },
  {
    id: "x-pplg-1",
    nama: "X PPLG 1",
    tingkat: "X",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("P1A"),
  },
  {
    id: "x-dkv-1",
    nama: "X DKV 1",
    tingkat: "X",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("D2K"),
  },
  {
    id: "xi-brp-1",
    nama: "XI BRP 1",
    tingkat: "XI",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("B3R"),
  },
  {
    id: "xi-pplg-1",
    nama: "XI PPLG 1",
    tingkat: "XI",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("L4G"),
  },
  {
    id: "xi-dkv-1",
    nama: "XI DKV 1",
    tingkat: "XI",
    totalToken: 40,
    belumDigunakan: 20,
    sudahMemilih: 20,
    tanggalTerdaftar: "14 Des 2026",
    tokens: makeSampleTokens("K5V"),
  },
];

export const INITIAL_PASLON: PaslonAdminItem[] = [
  {
    id: "01",
    nomor: "01",
    ketua: {
      nama: "Ilham",
      kelas: "XI PPLG 1",
    },
    wakil: {
      nama: "Clarissa",
      kelas: "XI DKV 1",
    },
    foto: "/assets/paslon-01.png",
    kelengkapan: "Lengkap",
    statusPublikasi: "Dipublikasikan",
    visi: "Mewujudkan OSIS sebagai organisasi yang aktif, inovatif, dan aspiratif dalam menciptakan lingkungan sekolah yang kolaboratif, kreatif, serta berprestasi.",
    misi: [
      "Meningkatkan partisipasi siswa dalam kegiatan dan organisasi sekolah.",
      "Menjadi wadah penyaluran aspirasi dan kreativitas seluruh siswa.",
      "Mengembangkan program kerja yang inovatif dan bermanfaat.",
      "Membangun hubungan yang harmonis antara siswa, OSIS, MPK, dan pihak sekolah.",
      "Menumbuhkan sikap disiplin, tanggung jawab, dan solidaritas.",
    ],
  },
  {
    id: "02",
    nomor: "02",
    ketua: {
      nama: "Risya",
      kelas: "XI BRP 1",
    },
    wakil: {
      nama: "Silva",
      kelas: "XI PPLG 1",
    },
    foto: "/assets/paslon-02.png",
    kelengkapan: "Lengkap",
    statusPublikasi: "Draft",
    visi: "Membangun OSIS yang tegas, inklusif, dan berdaya saing tinggi untuk mendukung prestasi akademik maupun non-akademik seluruh siswa.",
    misi: [
      "Memperkuat kedisiplinan dan budaya positif di lingkungan sekolah.",
      "Mendorong kolaborasi antar ekstrakurikuler untuk prestasi sekolah.",
      "Menghadirkan program kerja yang berdampak nyata dan berkelanjutan.",
    ],
  },
  {
    id: "03",
    nomor: "03",
    ketua: {
      nama: "Ucok Bieber",
      kelas: "X DKV 1",
    },
    wakil: {
      nama: "Siti Rodrigo",
      kelas: "X BRP 1",
    },
    foto: "/assets/paslon-03.png",
    kelengkapan: "Belum Lengkap",
    statusPublikasi: "Draft",
    visi: "Menjadikan OSIS sebagai ruang yang santai, terbuka, dan kreatif bagi setiap siswa untuk berekspresi tanpa batas.",
    misi: [
      "Menciptakan suasana kegiatan sekolah yang menyenangkan dan inklusif.",
      "Mendukung ide-ide segar siswa dalam bidang seni, olahraga, dan teknologi.",
    ],
  },
];

export function generateRandomPin(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
