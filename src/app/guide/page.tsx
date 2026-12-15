import React from "react";
import Link from "next/link";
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
    <MobileShell className="bg-[#f3f6fa] flex flex-col px-[24px] pt-[52px] pb-[32px]">
      <BgCircles />

      <div className="relative z-10 flex flex-1 flex-col">
        <div
          className="anim-enter"
          style={{ "--delay": "0ms" } as React.CSSProperties}
        >
          <span className="inline-block rounded-full bg-[#1c2e4a]/10 px-[12px] py-[4px] text-[11px] font-semibold tracking-[0.04em] text-[#1c2e4a]">
            PEMILIHAN OSIS 2027/2028
          </span>
          <h1 className="mt-[10px] text-[46px] font-black leading-[1.02] tracking-[-0.03em] text-[#17253a]">
            Panduan
            <br />
            Pemilihan
          </h1>
        </div>

        <div className="mt-[28px] flex flex-col gap-[16px]">
          {STEPS.map((step, idx) => (
            <section
              key={step.num}
              style={{ "--delay": `${100 + idx * 90}ms` } as React.CSSProperties}
              className="anim-enter bg-white rounded-[18px] shadow-[0px_6px_18px_0px_rgba(28,46,74,0.07)] hover:shadow-[0px_10px_26px_0px_rgba(28,46,74,0.11)] hover:-translate-y-[2px] transition-all duration-200 p-[16px] flex items-start gap-[14px]"
            >
              <div className="size-[44px] shrink-0 rounded-[14px] bg-[#1c2e4a] flex items-center justify-center text-[20px] font-bold text-white shadow-[0px_4px_10px_rgba(28,46,74,0.2)]">
                {step.num}
              </div>
              <div className="min-w-0">
                <h2 className="text-[18px] font-bold leading-[1.3] tracking-[-0.01em] text-[#17253a]">
                  {step.title}
                </h2>
                <p className="mt-[6px] text-[13px] font-normal leading-[1.55] text-[#41516a]">
                  {step.body}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div
          className="anim-enter mt-auto pt-[28px]"
          style={{ "--delay": "380ms" } as React.CSSProperties}
        >
          <div className="rounded-[14px] bg-white/80 border border-[#1c2e4a]/10 px-[16px] py-[12px] text-[12px] font-normal leading-[1.55] text-[#41516a]">
            <p className="font-semibold text-[#17253a] mb-[4px]">Catatan:</p>
            <ul className="list-disc pl-[16px] space-y-[2px]">
              <li>Setiap siswa hanya memiliki satu hak suara.</li>
              <li>Pastikan pilihan sudah benar sebelum dikonfirmasi.</li>
              <li>Suara yang berhasil tercatat tidak dapat diubah kembali.</li>
            </ul>
          </div>

          <Link
            href="/home"
            className="btn-shimmer mt-[16px] flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.25)] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] hover:-translate-y-[1px] active:scale-[0.98] transition-all duration-200"
          >
            Saya Mengerti, Mulai Pemilihan
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
