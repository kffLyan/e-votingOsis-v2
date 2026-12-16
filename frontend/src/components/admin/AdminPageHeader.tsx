import React from "react";

interface AdminPageHeaderProps {
  title: string;
  subtitle: string;
}

export default function AdminPageHeader({
  title,
  subtitle,
}: AdminPageHeaderProps) {
  return (
    <div className="border-b border-[#e4ebf3] pb-4">
      <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1c2e4a]">
        {title}
      </h1>
      <p className="mt-1 text-[13px] text-[#4d617d]">{subtitle}</p>
    </div>
  );
}
