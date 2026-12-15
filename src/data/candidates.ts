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
    homeImgClass: "h-[214.13%] left-[-13.29%] top-[-32.34%] w-[113.44%]",
    votingImgClass: "h-[238.57%] left-[-15.81%] top-[-40.42%] w-[115.56%]",
    detailImgClass: "h-[254.07%] left-[-6.92%] top-[-43.2%] w-[106.85%]",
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
    homeImgClass: "h-[124.16%] left-[-9.14%] top-[-3.91%] w-[118.03%]",
    votingImgClass: "h-[132.51%] left-[-7.29%] top-[-9.88%] w-[115.18%]",
    detailImgClass: "h-[135%] left-[-5%] top-[-6%] w-[110%]",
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
    homeImgClass: "h-[130.25%] left-[0.17%] top-[0.23%] w-full",
    votingImgClass: "h-[164.07%] left-[-7.75%] top-[0.1%] w-[115.18%]",
    detailImgClass: "h-[165%] left-[-5%] top-[0%] w-[110%]",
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
