import { Suspense } from "react";
import { notFound } from "next/navigation";
import MobileShell from "@/components/MobileShell";
import StatusClient, { type StatusType } from "./StatusClient";

export function generateStaticParams() {
  return [{ type: "success" }, { type: "failed" }, { type: "already-voted" }];
}

async function StatusLoader({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  if (type !== "success" && type !== "failed" && type !== "already-voted") {
    notFound();
  }
  const key: StatusType = type;
  return <StatusClient type={key} />;
}

export default function StatusPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  return (
    <Suspense
      fallback={
        <MobileShell className="bg-[#f3f6fa] flex items-center justify-center">
          <span className="text-[14px] text-[#41516a]">Memuat...</span>
        </MobileShell>
      }
    >
      <StatusLoader params={params} />
    </Suspense>
  );
}
