import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

export default function GuidePage() {
  return (
    <MobileShell className="bg-[#f3f6fa] flex flex-col px-[24px] pt-[64px] pb-[40px]">
      <BgCircles />

      <div className="relative z-10 flex flex-1 flex-col">
        <h1 className="text-[64px] font-black leading-[0.86] tracking-[-0.02em] text-[#1c2e4a]">
          Panduan
          <br />
          Pemilihan
        </h1>

        <div className="mt-[48px] flex flex-col gap-[24px]">
          {/* Step 1 */}
          <section className="bg-white rounded-[16px] shadow-[0px_4px_10px_0px_#0000001a] p-[8px] pr-[20px] pb-[18px] flex items-start gap-[12px]">
            <div className="size-[49px] shrink-0 rounded-[16px] bg-[#1c2e4a] flex items-center justify-center text-[24px] font-bold text-white">
              1
            </div>
            <div className="pt-[7px]">
              <h2 className="text-[22px] sm:text-[24px] font-bold leading-tight text-[#1c2e4a]">
                Kenali Pasangan Calon
              </h2>
              <p className="mt-[8px] text-[12px] font-normal leading-[1.5] text-[#1c2e4a] text-justify">
                Pada halaman Beranda, tekan tombol{" "}
                <strong className="font-bold">Lihat Detail</strong> untuk
                melihat profil setiap pasangan calon, termasuk nama lengkap,
                visi, misi, dan program kerja.
              </p>
            </div>
          </section>

          {/* Step 2 */}
          <section className="bg-white rounded-[16px] shadow-[0px_4px_10px_0px_#0000001a] p-[8px] pr-[20px] pb-[18px] flex items-start gap-[12px]">
            <div className="size-[49px] shrink-0 rounded-[16px] bg-[#1c2e4a] flex items-center justify-center text-[24px] font-bold text-white">
              2
            </div>
            <div className="pt-[7px]">
              <h2 className="text-[22px] sm:text-[24px] font-bold leading-tight text-[#1c2e4a]">
                Tentukan Pilihan Anda
              </h2>
              <p className="mt-[8px] text-[12px] font-normal leading-[1.5] text-[#1c2e4a] text-justify">
                Tekan tombol <strong className="font-bold">Pilih Paslon</strong>
                , kemudian tentukan satu dari tiga pasangan calon yang menurut
                Anda paling layak untuk memimpin OSIS.
              </p>
            </div>
          </section>

          {/* Step 3 */}
          <section className="bg-white rounded-[16px] shadow-[0px_4px_10px_0px_#0000001a] p-[8px] pr-[20px] pb-[18px] flex items-start gap-[12px]">
            <div className="size-[49px] shrink-0 rounded-[16px] bg-[#1c2e4a] flex items-center justify-center text-[24px] font-bold text-white">
              3
            </div>
            <div className="pt-[7px]">
              <h2 className="text-[22px] sm:text-[24px] font-bold leading-tight text-[#1c2e4a]">
                Kirim Suara
              </h2>
              <p className="mt-[8px] text-[12px] font-normal leading-[1.5] text-[#1c2e4a] text-justify">
                Tekan <strong className="font-bold">Kirim Suara</strong>,
                periksa kembali pilihan Anda pada pop-up konfirmasi, lalu tekan{" "}
                <strong className="font-bold">Ya, Kirim Suara</strong> untuk
                menyelesaikan pemilihan.
              </p>
            </div>
          </section>
        </div>

        <div className="mt-auto pt-[48px]">
          <div className="text-[12px] font-normal leading-[1.5] text-[#1c2e4a] text-justify">
            <p className="mb-0">Catatan:</p>
            <ul className="list-disc pl-[18px]">
              <li>Setiap siswa hanya memiliki satu hak suara.</li>
              <li>Pastikan pilihan sudah benar sebelum dikonfirmasi.</li>
              <li>Suara yang berhasil tercatat tidak dapat diubah kembali.</li>
            </ul>
          </div>

          <Link
            href="/home"
            className="mt-[18px] flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_4px_10px_0px_#1c2e4a21] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] active:scale-[0.99] transition"
          >
            Saya Mengerti, Mulai Pemilihan
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
