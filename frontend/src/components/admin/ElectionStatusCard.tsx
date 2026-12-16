"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAdmin } from "./AdminContext";
import AdminModal from "./AdminModal";
import { CheckIcon, LockIcon, PlayIcon, WarningIcon } from "./AdminIcons";
import {
  adminCloseElection,
  adminOpenElection,
  apiErrorMessage,
  formatWIB,
  type AdminDashboard,
} from "@/lib/api";

type ElectionStatus = AdminDashboard["election"]["status"];
type ElectionAction = "open" | "close";

interface ElectionStatusCardProps {
  election: AdminDashboard["election"];
  totalPaslon: number;
  onChanged: () => void;
}

const STATUS_META: Record<
  ElectionStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    iconWrapClass: string;
    description: string;
  }
> = {
  draft: {
    label: "Belum Dibuka",
    badgeClass: "border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
    dotClass: "bg-[#d97706]",
    iconWrapClass: "bg-[#fef3c7] text-[#d97706]",
    description:
      "Pemilihan belum dibuka. Siswa belum dapat melakukan vote sampai pemilihan dibuka.",
  },
  open: {
    label: "Berlangsung",
    badgeClass: "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]",
    dotClass: "bg-[#16a34a]",
    iconWrapClass: "bg-[#dcfce7] text-[#15803d]",
    description:
      "Pemilihan sedang berlangsung. Siswa dapat menggunakan token untuk memberikan suara.",
  },
  closed: {
    label: "Ditutup",
    badgeClass: "border-[#e2e8f0] bg-[#f8fafc] text-[#475569]",
    dotClass: "bg-[#64748b]",
    iconWrapClass: "bg-[#f1f5f9] text-[#475569]",
    description:
      "Pemilihan telah ditutup. Perolehan suara bersifat final dan tidak dapat diubah.",
  },
};

export default function ElectionStatusCard({
  election,
  totalPaslon,
  onChanged,
}: ElectionStatusCardProps) {
  const { csrfToken, handleAuthError, showToast } = useAdmin();
  const [pendingAction, setPendingAction] = useState<ElectionAction | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  const meta = STATUS_META[election.status];
  const openedLabel = election.opened_at ? formatWIB(election.opened_at) : null;
  const closedLabel = election.closed_at ? formatWIB(election.closed_at) : null;
  const isOpenAction = pendingAction === "open";
  const canOpen = election.status === "draft" && totalPaslon > 0;
  const canClose = election.status === "open";

  const openConfirm = (action: ElectionAction) => {
    if (action === "open" && !canOpen) return;
    if (action === "close" && !canClose) return;
    setActionError("");
    setPendingAction(action);
  };

  const closeConfirm = () => {
    if (submitting) return;
    setPendingAction(null);
    setActionError("");
  };

  const handleConfirm = async () => {
    if (!pendingAction || submitting) return;
    if (pendingAction === "open" && !canOpen) return;
    if (pendingAction === "close" && !canClose) return;

    setSubmitting(true);
    setActionError("");
    try {
      if (pendingAction === "open") {
        await adminOpenElection(csrfToken);
        showToast("Pemilihan berhasil dibuka");
      } else {
        await adminCloseElection(csrfToken);
        showToast("Pemilihan berhasil ditutup", "warning");
      }
      setPendingAction(null);
      onChanged();
    } catch (err) {
      if (handleAuthError(err)) {
        setPendingAction(null);
        return;
      }
      setActionError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="rounded-[14px] border border-[#e4ebf3] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-[12px] ${meta.iconWrapClass}`}
            >
              {election.status === "draft" ? (
                <PlayIcon className="size-5" />
              ) : election.status === "open" ? (
                <CheckIcon className="size-5" />
              ) : (
                <LockIcon className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-bold text-[#1c2e4a]">
                  Status Pemilihan
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${meta.badgeClass}`}
                >
                  <span
                    className={`size-1.5 rounded-full ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  {meta.label}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6b7d96]">
                {meta.description}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#6b7d96]">
                <span className="font-medium text-[#4d617d]">
                  {election.title}
                </span>
                {election.status === "open" && openedLabel && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span>Dibuka {openedLabel}</span>
                  </>
                )}
                {election.status === "closed" && closedLabel && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span>Ditutup {closedLabel}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 lg:items-end">
            {election.status === "draft" && (
              <>
                <motion.button
                  type="button"
                  whileTap={canOpen ? { scale: 0.97 } : undefined}
                  onClick={() => openConfirm("open")}
                  disabled={!canOpen}
                  className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#1c2e4a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#263d61] disabled:cursor-not-allowed disabled:opacity-50 lg:w-auto"
                >
                  <PlayIcon className="size-4" />
                  <span>Buka Pemilihan</span>
                </motion.button>
                {totalPaslon < 1 && (
                  <p className="max-w-[240px] text-[11.5px] leading-snug text-[#b45309] lg:text-right">
                    Tambahkan minimal 1 paslon di{" "}
                    <Link
                      href="/admin/paslon"
                      className="font-semibold underline underline-offset-2"
                    >
                      Data Paslon
                    </Link>{" "}
                    sebelum membuka pemilihan.
                  </p>
                )}
              </>
            )}

            {election.status === "open" && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => openConfirm("close")}
                className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#d97706] px-4 text-[13px] font-semibold text-white transition hover:bg-[#b45309] lg:w-auto"
              >
                <LockIcon className="size-4" />
                <span>Tutup Pemilihan</span>
              </motion.button>
            )}
          </div>
        </div>
      </section>

      <AdminModal
        open={pendingAction !== null}
        onClose={closeConfirm}
        maxWidthClass="max-w-[480px]"
      >
        <div className="flex flex-col items-center pt-2 text-center">
          <div
            className={`flex h-[56px] w-[56px] items-center justify-center rounded-[14px] ${
              isOpenAction
                ? "bg-[#e8eef7] text-[#1c2e4a]"
                : "bg-[#fef3c7] text-[#d97706]"
            }`}
          >
            {isOpenAction ? (
              <PlayIcon className="size-7" />
            ) : (
              <WarningIcon className="size-7" />
            )}
          </div>
          <h2 className="mt-4 text-[22px] font-bold text-[#0f172a]">
            {isOpenAction ? "Buka Pemilihan?" : "Tutup Pemilihan?"}
          </h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#64748b]">
            {isOpenAction
              ? "Setelah dibuka, siswa dapat melakukan vote menggunakan token. Pastikan paslon yang tampil sudah dipublikasikan dan token telah dibagikan."
              : "Setelah ditutup, pemilihan bersifat final dan tidak dapat dibuka kembali. Siswa tidak dapat melakukan vote lagi."}
          </p>

          {actionError && (
            <p
              role="alert"
              className="mt-4 w-full rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
            >
              {actionError}
            </p>
          )}

          <div className="mt-7 flex w-full items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={closeConfirm}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[13px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                isOpenAction
                  ? "bg-[#1c2e4a] hover:bg-[#263d61]"
                  : "bg-[#d97706] hover:bg-[#b45309]"
              }`}
            >
              {submitting
                ? isOpenAction
                  ? "Membuka..."
                  : "Menutup..."
                : isOpenAction
                ? "Ya, Buka Pemilihan"
                : "Ya, Tutup Pemilihan"}
            </button>
          </div>
        </div>
      </AdminModal>
    </>
  );
}
