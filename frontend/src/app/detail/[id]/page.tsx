import { Suspense } from "react";
import MobileShell from "@/components/MobileShell";
import DetailView from "@/components/DetailView";

async function DetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DetailView initialId={id} />;
}

export default function DetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <MobileShell className="bg-[#f6f8fb] flex items-center justify-center">
          <span className="text-[14px] text-[#41516a]">Memuat...</span>
        </MobileShell>
      }
    >
      <DetailLoader params={params} />
    </Suspense>
  );
}
