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
    <div className="min-h-dvh w-full flex justify-center bg-[#e6ecf4]">
      <main
        className={`relative w-full max-w-[440px] min-h-dvh overflow-x-hidden shadow-[0_0_40px_rgba(28,46,74,0.08)] ${className}`}
      >
        {children}
      </main>
    </div>
  );
}
