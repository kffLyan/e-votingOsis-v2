"use client";

import React from "react";

export function AdminLoadingCard({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[14px] border border-[#e4ebf3] bg-white p-8 text-center">
      <div className="size-8 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#1c2e4a]" />
      <p className="text-[13px] font-medium text-[#4d617d]">{label}</p>
    </div>
  );
}

export function AdminErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-8 text-center">
      <p className="max-w-[460px] text-[13px] font-medium text-[#b91c1c]">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="h-[38px] cursor-pointer rounded-[10px] bg-[#1c2e4a] px-5 text-[13px] font-semibold text-white transition hover:bg-[#263d61]"
      >
        Coba Lagi
      </button>
    </div>
  );
}
