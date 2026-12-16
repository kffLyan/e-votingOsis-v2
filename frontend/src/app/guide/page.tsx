"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

const STEPS = [
  {
    num: "1",
    title: "Kenali Pasangan Calon",
    body: (
      <>
        Pada halaman Beranda, tekan kartu atau tombol{" "}
        <strong className="font-semibold text-[#17253a]">Lihat Detail</strong>{" "}
        untuk melihat profil setiap pasangan calon, termasuk nama lengkap, visi,
        misi, dan program kerja.
      </>
    ),
  },
  {
    num: "2",
    title: "Tentukan Pilihan Anda",
    body: (
      <>
        Tekan tombol{" "}
        <strong className="font-semibold text-[#17253a]">Pilih Paslon</strong>,
        kemudian tentukan satu dari tiga pasangan calon yang menurut Anda paling
        layak untuk memimpin OSIS.
      </>
    ),
  },
  {
    num: "3",
    title: "Kirim Suara",
    body: (
      <>
        Tekan{" "}
        <strong className="font-semibold text-[#17253a]">Kirim Suara</strong>,
        periksa kembali pilihan Anda pada pop-up konfirmasi, lalu tekan{" "}
        <strong className="font-semibold text-[#17253a]">Kirim Suara</strong>{" "}
        untuk menyelesaikan pemilihan.
      </>
    ),
  },
];

export default function GuidePage() {
  return (
    <MobileShell className="bg-[#f3f6fa] flex flex-col px-[clamp(16px,5vw,24px)] md:px-[32px] pt-[clamp(24px,4vh,48px)] pb-[clamp(20px,3vh,32px)] md:justify-center">
      <BgCircles />

      <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-1 flex-col md:flex-initial">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
        >
          <span className="inline-block rounded-full bg-[#1c2e4a]/10 px-[12px] py-[4px] text-[clamp(10px,2.6vw,11px)] font-semibold tracking-[0.04em] text-[#1c2e4a]">
            PEMILIHAN OSIS 2027/2028
          </span>
          <h1 className="mt-[8px] text-[clamp(28px,7.8vw,44px)] lg:text-[52px] font-black leading-[1.05] tracking-[-0.03em] text-[#17253a]">
            Panduan
            <br className="md:hidden" />{" "}
            Pemilihan
          </h1>
        </motion.div>

        {/* Stagger 40ms + Spring */}
        <div className="mt-[clamp(16px,2.5vh,28px)] grid grid-cols-1 md:grid-cols-3 gap-[clamp(10px,1.6vh,16px)] lg:gap-[20px]">
          {STEPS.map((step, idx) => (
            <motion.section
              key={step.num}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{
                type: "spring",
                stiffness: 380,
                damping: 26,
                delay: 0.06 + idx * 0.04,
              }}
              className="bg-white rounded-[18px] shadow-[0px_6px_18px_0px_rgba(28,46,74,0.07)] hover:shadow-[0px_10px_26px_0px_rgba(28,46,74,0.11)] transition-shadow p-[clamp(12px,3.2vw,16px)] md:p-[22px] flex items-start md:flex-col gap-[clamp(11px,3vw,14px)]"
            >
              <div className="size-[clamp(36px,9.5vw,44px)] shrink-0 rounded-[12px] sm:rounded-[14px] bg-[#1c2e4a] flex items-center justify-center text-[clamp(16px,4.5vw,20px)] font-bold text-white shadow-[0px_4px_10px_rgba(28,46,74,0.2)]">
                {step.num}
              </div>
              <div className="min-w-0">
                <h2 className="text-[clamp(15px,4.1vw,18px)] font-bold leading-[1.3] tracking-[-0.01em] text-[#17253a]">
                  {step.title}
                </h2>
                <p className="mt-[4px] sm:mt-[6px] text-[clamp(11.5px,3.05vw,13px)] font-normal leading-[1.5] text-[#41516a]">
                  {step.body}
                </p>
              </div>
            </motion.section>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 28,
            delay: 0.22,
          }}
          className="mt-auto md:mt-0 pt-[clamp(16px,2.4vh,28px)] md:flex md:items-center md:justify-between md:gap-[24px]"
        >
          <div className="md:flex-1 rounded-[14px] bg-white/80 border border-[#1c2e4a]/10 px-[14px] sm:px-[16px] py-[10px] sm:py-[12px] text-[clamp(11px,2.85vw,12px)] font-normal leading-[1.5] text-[#41516a]">
            <p className="font-semibold text-[#17253a] mb-[3px]">Catatan:</p>
            <ul className="list-disc pl-[16px] space-y-[2px]">
              <li>Setiap siswa hanya memiliki satu hak suara.</li>
              <li>Pastikan pilihan sudah benar sebelum dikonfirmasi.</li>
              <li>Suara yang berhasil tercatat tidak dapat diubah kembali.</li>
            </ul>
          </div>

          <motion.div
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
            className="mt-[12px] sm:mt-[16px] md:mt-0 md:shrink-0"
          >
            <Link
              href="/home"
              className="btn-shimmer flex h-[clamp(48px,6vh,54px)] w-full md:w-auto md:min-w-[280px] md:px-[28px] items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[clamp(14px,3.6vw,15px)] font-semibold leading-[22px] text-white hover:bg-[#16253c] transition-colors"
            >
              Saya Mengerti, Mulai Pemilihan
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </MobileShell>
  );
}
