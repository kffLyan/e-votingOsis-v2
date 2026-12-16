import React from "react";

interface MobileShellProps {
  children: React.ReactNode;
  className?: string;
}

export default function MobileShell({
  children,
  className = "bg-[#f3f6fa]",
}: MobileShellProps) {
  return (
    <main
      className={`relative w-full min-h-dvh overflow-x-clip ${className}`}
    >
      {children}
    </main>
  );
}
