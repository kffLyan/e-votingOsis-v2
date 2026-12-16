import React from "react";
import type { Metadata } from "next";
import { AdminProvider } from "@/components/admin/AdminContext";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Admin E-Voting — SMK Budi Bakti Ciwidey",
  description: "Panel admin pemilihan Ketua OSIS SMK Budi Bakti Ciwidey.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
