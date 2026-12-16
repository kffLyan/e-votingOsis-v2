"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/components/admin/AdminContext";

export default function AdminIndexRedirect() {
  const router = useRouter();
  const { isAuthenticated, authReady } = useAdmin();

  useEffect(() => {
    if (!authReady) return;
    router.replace(isAuthenticated ? "/admin/dashboard" : "/admin/login");
  }, [authReady, isAuthenticated, router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="size-8 animate-spin rounded-full border-4 border-[#cbd5e1] border-t-[#1c2e4a]" />
    </div>
  );
}
