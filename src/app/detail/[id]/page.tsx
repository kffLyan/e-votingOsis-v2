import Link from "next/link";
import MobileShell from "@/components/MobileShell";
import { CANDIDATES, getCandidateById } from "@/data/candidates";

export function generateStaticParams() {
  return CANDIDATES.map((c) => ({ id: c.id }));
}

export default async function DetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const candidate = getCandidateById(id);

  return (
    <MobileShell className="bg-[#f6f8fb] pb-[42px]">
      {/* Hero portrait */}
      <div className="relative h-[365px] w-full overflow-hidden">
        <img
          src={candidate.photo}
          alt={candidate.shortName}
          className={`absolute max-w-none pointer-events-none ${candidate.detailImgClass}`}
        />

        {/* Portrait bottom fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[180px] bg-gradient-to-t from-[#f6f8fb] via-[#f6f8fb73] via-[55%] to-[#f6f8fb00]"
        />

        {/* Back button */}
        <Link
          href="/home"
          aria-label="Kembali ke beranda"
          className="absolute left-[24px] top-[42px] z-10 block size-[49px] hover:opacity-90 active:scale-95 transition"
        >
          <img
            src="/assets/btn-back.svg"
            alt=""
            className="size-full max-w-none"
          />
        </Link>

        {/* Candidate number badge */}
        <div className="absolute right-[24px] top-[253px] z-10 flex h-[64px] w-[78px] items-center justify-center rounded-[18px] bg-[#1c2e4a] drop-shadow-[0px_4px_6px_#1c2e4a24]">
          <span
            className="text-[35px] font-bold leading-[46px] tracking-[-1.2px] text-white"
            style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
          >
            {candidate.number}
          </span>
        </div>
      </div>

      {/* Content cards */}
      <div className="relative z-10 -mt-[29px] flex flex-col gap-[16px] px-[24px]">
        {/* Candidate identity card */}
        <section className="rounded-[16px] bg-white p-[20px] shadow-[0px_8px_13px_#1c2e4a14]">
          <h1 className="text-[24px] font-bold leading-[34px] tracking-[-0.8px] text-[#17253a]">
            Profil Pasangan Calon
          </h1>

          <div className="mt-[29px] grid grid-cols-2 gap-[16px]">
            <div>
              <p className="text-[11px] font-medium leading-[16px] tracking-[0.05px] text-[#4d617d]">
                Calon Ketua OSIS
              </p>
              <p className="mt-[4px] text-[15px] font-semibold leading-[21px] tracking-[-0.2px] text-[#17253a]">
                {candidate.ketua}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium leading-[16px] tracking-[0.05px] text-[#4d617d]">
                Calon Wakil Ketua OSIS
              </p>
              <p className="mt-[4px] text-[15px] font-semibold leading-[21px] tracking-[-0.2px] text-[#17253a]">
                {candidate.wakil}
              </p>
            </div>
          </div>
        </section>

        {/* Vision card */}
        <section className="rounded-[16px] bg-[#eaf0f8] px-[20px] py-[16px]">
          <h2 className="text-[24px] font-bold leading-[26px] tracking-[-0.28px] text-[#1c2e4a]">
            Visi
          </h2>
          <p className="mt-[8px] text-[14px] font-normal leading-[22px] text-[#41516a]">
            {candidate.visi}
          </p>
        </section>

        {/* Mission card */}
        <section className="rounded-[16px] bg-white px-[20px] py-[16px]">
          <h2 className="text-[24px] font-bold leading-[26px] tracking-[-0.28px] text-[#17253a]">
            Misi
          </h2>
          <ol className="mt-[8px] list-decimal pl-[21px] text-[14px] font-normal leading-[21px] text-[#41516a]">
            {candidate.misi.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </section>

        {/* Program Kerja card */}
        <section className="rounded-[16px] bg-white px-[20px] py-[16px]">
          <h2 className="text-[24px] font-bold leading-[26px] tracking-[-0.28px] text-[#17253a]">
            Program Kerja
          </h2>
          <div className="mt-[10px] flex flex-col gap-[16px]">
            {candidate.programKerja.map((prog) => (
              <div key={prog.title}>
                <h3 className="text-[15px] font-semibold leading-[22px] tracking-[-0.1px] text-[#1c2e4a]">
                  {prog.title}
                </h3>
                <ul className="mt-[4px] list-disc pl-[21px] text-[14px] font-normal leading-[21px] text-[#41516a]">
                  {prog.points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Primary CTA */}
        <Link
          href={`/voting?selected=${candidate.id}`}
          className="mt-[16px] flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] shadow-[0px_4px_10px_0px_#1c2e4a21] text-[15px] font-semibold leading-[22px] text-white hover:bg-[#16253c] active:scale-[0.99] transition"
        >
          Pilih Paslon
        </Link>
      </div>
    </MobileShell>
  );
}
