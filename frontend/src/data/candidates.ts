export interface ProgramItem {
  title: string;
  points: string[];
}

export interface Candidate {
  id: string;
  number: string;
  label: string;
  shortName: string;
  ketua: string;
  wakil: string;
  tagline: string;
  photo: string;
  homeImgClass: string;
  votingImgClass: string;
  detailImgClass: string;
  visi: string;
  misi: string[];
  programKerja: ProgramItem[];
}

export const CANDIDATES: Candidate[] = [
  {
    id: "01",
    number: "01",
    label: "PASLON 01",
    shortName: "Keenan & Nazmi",
    ketua: "Keenan Tsu Naami",
    wakil: "Nazmi Al-Omback",
    tagline: "“Tidak ada kiri tanpa kanan, tidak ada Nazmi tanpa Keenan.”",
    photo: "/assets/paslon-01.png",
    homeImgClass: "h-auto left-[-13%] top-[-32%] w-[113%]",
    votingImgClass: "h-auto left-[-15%] top-[-40%] w-[115%]",
    detailImgClass: "h-auto left-[-7%] top-[-43%] w-[107%]",
    visi: "Mewujudkan OSIS sebagai organisasi yang aktif, inovatif, dan aspiratif dalam menciptakan lingkungan sekolah yang kolaboratif, kreatif, serta berprestasi.",
    misi: [
      "Meningkatkan partisipasi siswa dalam kegiatan dan organisasi sekolah.",
      "Menjadi wadah penyaluran aspirasi dan kreativitas seluruh siswa.",
      "Mengembangkan program kerja yang inovatif dan bermanfaat.",
      "Membangun hubungan yang harmonis antara siswa, OSIS, MPK, dan pihak sekolah.",
      "Menumbuhkan sikap disiplin, tanggung jawab, dan solidaritas.",
    ],
    programKerja: [
      {
        title: "1. Student Voice",
        points: [
          "Menyediakan wadah aspirasi digital bagi siswa.",
          "Mengadakan evaluasi aspirasi secara berkala.",
        ],
      },
      {
        title: "2. Creative Space",
        points: [
          "Menyelenggarakan kegiatan pengembangan minat dan bakat.",
          "Memberikan ruang bagi siswa untuk menampilkan karya.",
        ],
      },
      {
        title: "3. School Collaboration",
        points: [
          "Mengadakan kegiatan kolaborasi antarkelas.",
          "Meningkatkan sinergi antara OSIS, MPK, dan ekstrakurikuler.",
        ],
      },
    ],
  },
  {
    id: "02",
    number: "02",
    label: "PASLON 02",
    shortName: "Prabowo & Gibran",
    ketua: "Prabowo Subianto",
    wakil: "Gibran Rakabuming",
    tagline: "“Bersama Indonesia Maju Menuju Indonesia Emas 2045.”",
    photo: "/assets/paslon-02.png",
    homeImgClass: "size-full object-cover object-[50%_15%]",
    votingImgClass: "size-full object-cover object-[50%_15%]",
    detailImgClass: "size-full object-cover object-[50%_15%]",
    visi: "Membangun OSIS yang tegas, inklusif, dan berdaya saing tinggi untuk mendukung prestasi akademik maupun non-akademik seluruh siswa.",
    misi: [
      "Memperkuat kedisiplinan dan budaya positif di lingkungan sekolah.",
      "Mendorong kolaborasi antar ekstrakurikuler untuk prestasi sekolah.",
      "Menghadirkan program kerja yang berdampak nyata dan berkelanjutan.",
      "Membuka komunikasi transparan antara pengurus OSIS dan siswa.",
    ],
    programKerja: [
      {
        title: "1. Sinergi Ekskul",
        points: [
          "Festival unjuk karya dan kompetisi antar ekstrakurikuler.",
          "Dukungan publikasi kegiatan siswa di media sekolah.",
        ],
      },
      {
        title: "2. Pekan Prestasi",
        points: [
          "Apresiasi rutin bagi siswa berprestasi akademik & non-akademik.",
          "Kelas berbagi pengalaman bersama alumni berprestasi.",
        ],
      },
    ],
  },
  {
    id: "03",
    number: "03",
    label: "PASLON 03",
    shortName: "Reza & Ladesh",
    ketua: "Reza",
    wakil: "Ladesh",
    tagline: "“Lima ribu!? AMSSRBLHGSHARK”",
    photo: "/assets/paslon-03.png",
    homeImgClass: "size-full object-cover object-[50%_10%]",
    votingImgClass: "size-full object-cover object-[50%_10%]",
    detailImgClass: "size-full object-cover object-[50%_10%]",
    visi: "Menjadikan OSIS sebagai ruang yang santai, terbuka, dan kreatif bagi setiap siswa untuk berekspresi tanpa batas.",
    misi: [
      "Menciptakan suasana kegiatan sekolah yang menyenangkan dan inklusif.",
      "Mendukung ide-ide segar siswa dalam bidang seni, olahraga, dan teknologi.",
      "Menjaga komunikasi akrab dan responsif terhadap kebutuhan siswa.",
    ],
    programKerja: [
      {
        title: "1. Open Mic & Art Day",
        points: [
          "Panggung ekspresi bulanan untuk musik, seni, dan komunitas siswa.",
          "Kolaborasi konten kreatif media sosial sekolah.",
        ],
      },
      {
        title: "2. Forum Santai OSIS",
        points: [
          "Sesi diskusi terbuka bulanan bersama perwakilan kelas.",
          "Tindak lanjut cepat untuk usulan kegiatan siswa.",
        ],
      },
    ],
  },
];

export function getCandidateById(id: string): Candidate {
  return CANDIDATES.find((c) => c.id === id) ?? CANDIDATES[0];
}
