import Link from "next/link";
import MobileShell from "@/components/MobileShell";

type StatusType = "success" | "failed" | "already-voted";

const STATUS_CONFIG: Record<
  StatusType,
  {
    bgClass: string;
    title: string;
    timestamp?: string;
    subtitle: string;
    icon: "success" | "failed" | "warning";
  }
> = {
  success: {
    bgClass: "bg-[#f3f6fa]",
    title: "Suara Anda sudah tercatat!",
    timestamp: "2026-12-14 07:30:00",
    subtitle: "Silahkan kembali ke beranda.",
    icon: "success",
  },
  failed: {
    bgClass: "bg-[#f3f6fa]",
    title: "Gagal mencatat suara",
    timestamp: "2026-12-14 07:30:00",
    subtitle: "Silahkan hubungi panitia.",
    icon: "failed",
  },
  "already-voted": {
    bgClass: "bg-white",
    title: "Anda sudah melakukan vote sebelumnya",
    subtitle: "Token tidak bisa dipakai lagi.",
    icon: "warning",
  },
};

export function generateStaticParams() {
  return [{ type: "success" }, { type: "failed" }, { type: "already-voted" }];
}

export default async function StatusPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const key: StatusType =
    type === "failed" || type === "already-voted" ? type : "success";
  const config = STATUS_CONFIG[key];

  return (
    <MobileShell
      className={`${config.bgClass} flex flex-col justify-between px-[24px] pt-[64px] pb-[64px]`}
    >
      {/* Header */}
      <h1 className="text-center text-[24px] font-bold leading-normal text-[#1c2e4a]">
        Konfirmasi
      </h1>

      {/* Center Status Block */}
      <div className="flex flex-col items-center text-center -mt-[40px]">
        {config.icon === "success" && (
          <img
            src="/assets/status-success.svg"
            alt="Berhasil"
            className="size-[96px]"
          />
        )}

        {config.icon === "failed" && (
          <img
            src="/assets/status-failed.svg"
            alt="Gagal"
            className="size-[96px]"
          />
        )}

        {config.icon === "warning" && (
          <div className="relative flex size-[96px] items-center justify-center">
            <img
              src="/assets/status-warning-circle.svg"
              alt="Peringatan"
              className="size-[96px]"
            />
            <img
              src="/assets/status-warning-mark.svg"
              alt=""
              aria-hidden="true"
              className="absolute h-[43px] w-[6px]"
            />
          </div>
        )}

        <h2 className="mt-[24px] max-w-[341px] text-[24px] font-bold leading-normal text-[#1c2e4a]">
          {config.title}
        </h2>

        {config.timestamp && (
          <p className="mt-[4px] text-[16px] font-bold leading-normal text-[#1c2e4a]">
            {config.timestamp}
          </p>
        )}

        <p
          className={`${
            config.timestamp ? "mt-[16px]" : "mt-[12px]"
          } max-w-[344px] text-[12px] font-normal leading-normal text-[#1c2e4a]`}
        >
          {config.subtitle}
        </p>
      </div>

      {/* Bottom CTA */}
      <Link
        href="/"
        className="flex h-[48px] w-full items-center justify-center rounded-[16px] bg-[#1c2e4a] text-[16px] font-bold leading-normal text-white hover:bg-[#16253c] active:scale-[0.99] transition"
      >
        Masuk Kembali
      </Link>
    </MobileShell>
  );
}
