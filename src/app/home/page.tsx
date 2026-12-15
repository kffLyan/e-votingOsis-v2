import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES } from "@/data/candidates";

export default function HomePage() {
  return (
    <MobileShell className="bg-white pb-[48px]">
      {/* Hero Banner */}
      <header className="relative h-[389px] w-full overflow-hidden bg-[#1c2e4a]">
        {/* School background photo */}
        <div className="absolute inset-x-0 top-0 h-[365px] overflow-hidden">
          <img
            src="/assets/school-bg.png"
            alt="SMK Budi Bakti Ciwidey"
            className="absolute h-[261.89%] left-[-0.07%] top-[-90.22%] w-[162.6%] max-w-none pointer-events-none"
          />
          <img
            src="/assets/hero-overlay.svg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#1c2e4a] via-[#1c2e4a]/75 to-transparent"
          />
        </div>

        {/* Decorative bottom waves */}
        <img
          src="/assets/hero-wave-1.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[191px] h-[178px] w-[446px] max-w-none"
        />
        <img
          src="/assets/hero-wave-2.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-[250px] h-[139.139px] w-[446.24px] max-w-none"
        />

        {/* School identity */}
        <div className="relative z-10 flex items-center gap-[19px] px-[24px] pt-[64px]">
          <img
            src="/assets/logo-bebesye.png"
            alt="Logo SMK Budi Bakti Ciwidey"
            className="size-[49px] shrink-0 object-cover"
          />
          <p className="w-[135px] text-[16px] font-bold leading-[0.95] text-white">
            SMK BUDI BAKTI CIWIDEY
          </p>
        </div>

        {/* Welcome text */}
        <div className="relative z-10 px-[24px] pt-[117px]">
          <h1 className="text-[32px] font-extrabold leading-normal text-white">
            Halo, BBC Rangers!
          </h1>
          <p className="mt-[2px] max-w-[323px] text-[14px] font-normal leading-normal text-white">
            Gunakan hak suaramu untuk menentukan masa depan OSIS sekolah kita.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 bg-white px-[24px] pt-[16px]">
        {/* Info Banner */}
        <div className="flex h-[66px] w-full items-center gap-[20px] rounded-[8px] border border-[#1c2e4a] bg-white px-[16px]">
          <img
            src="/assets/icon-info.svg"
            alt=""
            aria-hidden="true"
            className="size-[32px] shrink-0"
          />
          <p className="text-[12px] font-normal leading-normal text-black">
            Pemilihan Ketua OSIS periode 2027/2028 sedang berlangsung.
          </p>
        </div>

        {/* Section Heading */}
        <h2 className="mt-[16px] text-[24px] font-bold leading-normal text-[#1c1c1c]">
          Pemilihan Ketua OSIS
        </h2>
        <p className="mt-[4px] text-[12px] font-normal leading-normal text-black">
          Pilih pasangan calon Ketua dan Wakil Ketua OSIS periode 2027/2028.
        </p>

        {/* Candidate List */}
        <div className="mt-[24px] flex flex-col gap-[24px]">
          {CANDIDATES.map((candidate) => (
            <article
              key={candidate.id}
              className="flex h-[176px] w-full overflow-hidden rounded-[8px] bg-white shadow-[0px_4px_10px_0px_#0000001a]"
            >
              <div className="relative h-[176px] w-[186px] shrink-0 overflow-hidden rounded-l-[8px] bg-[#f3f6fa]">
                <img
                  src={candidate.photo}
                  alt={candidate.shortName}
                  className={`absolute max-w-none pointer-events-none ${candidate.homeImgClass}`}
                />
              </div>

              <div className="flex flex-1 flex-col justify-between px-[16px] py-[14px] min-w-0">
                <div>
                  <p className="text-[12px] font-bold leading-normal text-black">
                    {candidate.label}
                  </p>
                  <h3 className="text-[14px] font-bold leading-normal text-black">
                    {candidate.shortName}
                  </h3>
                  <p className="mt-[8px] text-[12px] font-normal leading-[1.35] text-black">
                    {candidate.tagline}
                  </p>
                </div>

                <Link
                  href={`/detail/${candidate.id}`}
                  className="inline-flex items-center justify-end gap-[6px] text-[12px] font-light leading-normal text-black hover:text-[#1c2e4a] transition"
                >
                  <span>Lihat detail</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </MobileShell>
  );
}
