"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useAdmin } from "./AdminContext";
import AdminModal from "./AdminModal";
import {
  CheckIcon,
  LockIcon,
  PlayIcon,
  TrashIcon,
  WarningIcon,
} from "./AdminIcons";
import {
  adminCloseElection,
  adminOpenElection,
  adminResetVotes,
  apiErrorMessage,
  formatWIB,
  type AdminDashboard,
} from "@/lib/api";

type ElectionStatus = AdminDashboard["election"]["status"];
type ElectionAction = "open" | "close";

const RESET_CONFIRMATION = "RESET SUARA";

interface ElectionToggleControlProps {
  election: AdminDashboard["election"];
  totalPaslon: number;
  totalVotes: number;
  tokensAffected: number;
  onChanged: () => void;
}

export function ElectionToggleControl({
  election,
  totalPaslon,
  totalVotes,
  tokensAffected,
  onChanged,
}: ElectionToggleControlProps) {
  const { csrfToken, handleAuthError, showToast } = useAdmin();
  const [pendingAction, setPendingAction] = useState<ElectionAction | null>(
    null
  );
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetInput, setResetInput] = useState("");
  const [resetError, setResetError] = useState("");

  const isOpenAction = pendingAction === "open";
  const isReopen = election.status === "closed";
  const canOpen = election.status !== "open" && totalPaslon > 0;
  const canClose = election.status === "open";
  const requiredWord = isOpenAction ? "BUKA" : "TUTUP";
  const isConfirmed = confirmText.trim().toUpperCase() === requiredWord;
  const hasResettableState =
    election.status !== "draft" || totalVotes > 0 || tokensAffected > 0;
  const resetConfirmed = resetInput.trim() === RESET_CONFIRMATION;

  const openConfirm = (action: ElectionAction) => {
    if (action === "open" && !canOpen) return;
    if (action === "close" && !canClose) return;
    setConfirmText("");
    setActionError("");
    setPendingAction(action);
  };

  const closeConfirm = () => {
    if (submitting) return;
    setPendingAction(null);
    setConfirmText("");
    setActionError("");
  };

  const handleConfirm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!pendingAction || submitting || !isConfirmed) return;
    if (pendingAction === "open" && !canOpen) return;
    if (pendingAction === "close" && !canClose) return;

    setSubmitting(true);
    setActionError("");
    try {
      if (pendingAction === "open") {
        await adminOpenElection(csrfToken);
        showToast(
          isReopen
            ? "Pemilihan berhasil dibuka kembali"
            : "Pemilihan berhasil dibuka"
        );
      } else {
        await adminCloseElection(csrfToken);
        showToast("Pemilihan berhasil ditutup", "warning");
      }
      setPendingAction(null);
      setConfirmText("");
      onChanged();
    } catch (err) {
      if (handleAuthError(err)) {
        setPendingAction(null);
        setConfirmText("");
        return;
      }
      setActionError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openReset = () => {
    if (!hasResettableState) return;
    setResetInput("");
    setResetError("");
    setResetOpen(true);
  };

  const closeReset = () => {
    if (submitting) return;
    setResetOpen(false);
    setResetError("");
  };

  const handleReset = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting || !resetConfirmed) return;
    setSubmitting(true);
    setResetError("");
    try {
      const res = await adminResetVotes(resetInput.trim(), csrfToken);
      setResetOpen(false);
      showToast(
        `Semua suara berhasil direset (${res.votes_deleted} suara dihapus)`,
        "warning"
      );
      onChanged();
    } catch (err) {
      if (handleAuthError(err)) {
        setResetOpen(false);
        return;
      }
      setResetError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {election.status !== "open" ? (
        <motion.button
          type="button"
          whileTap={canOpen ? { scale: 0.97 } : undefined}
          onClick={() => openConfirm("open")}
          disabled={!canOpen}
          title={
            canOpen
              ? undefined
              : "Tambahkan minimal 1 paslon di Data Paslon sebelum membuka pemilihan"
          }
          className="inline-flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#16a34a] px-4 text-[13px] font-semibold text-white transition hover:bg-[#15803d] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
        >
          <PlayIcon className="size-4" />
          <span>{isReopen ? "Buka Kembali" : "Buka Pemilihan"}</span>
        </motion.button>
      ) : (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => openConfirm("close")}
          className="inline-flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#d97706] px-4 text-[13px] font-semibold text-white transition hover:bg-[#b45309] sm:flex-initial"
        >
          <LockIcon className="size-4" />
          <span>Tutup Pemilihan</span>
        </motion.button>
      )}

      <motion.button
        type="button"
        whileTap={hasResettableState ? { scale: 0.97 } : undefined}
        onClick={openReset}
        disabled={!hasResettableState}
        title={
          hasResettableState
            ? "Hapus semua suara dan kembalikan pemilihan ke status Belum Dibuka"
            : "Belum ada suara atau status pemilihan yang perlu direset"
        }
        className="inline-flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#fecaca] bg-white px-4 text-[13px] font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
      >
        <TrashIcon className="size-4" />
        <span>Reset Suara</span>
      </motion.button>

      <AdminModal
        open={pendingAction !== null}
        onClose={closeConfirm}
        maxWidthClass="max-w-[480px]"
      >
        <form
          onSubmit={handleConfirm}
          className="flex flex-col items-center pt-2 text-center"
        >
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
            {isOpenAction
              ? isReopen
                ? "Buka Kembali Pemilihan?"
                : "Buka Pemilihan?"
              : "Tutup Pemilihan?"}
          </h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#64748b]">
            {isOpenAction
              ? isReopen
                ? "Setelah dibuka kembali, siswa yang masih memiliki token belum terpakai dapat kembali memberikan suara."
                : "Setelah dibuka, siswa dapat melakukan vote menggunakan token. Pastikan paslon yang tampil sudah dipublikasikan dan token telah dibagikan."
              : "Selama ditutup, siswa tidak dapat melakukan vote. Anda tetap dapat membuka kembali pemilihan jika diperlukan."}
          </p>

          <div className="mt-5 w-full text-left">
            <label
              htmlFor="election-toggle-confirmation"
              className="block text-[12.5px] font-semibold text-[#0f172a]"
            >
              Ketik{" "}
              <span className="rounded-[6px] bg-[#f1f5f9] px-1.5 py-0.5 font-mono text-[#1c2e4a] select-all">
                {requiredWord}
              </span>{" "}
              untuk mengonfirmasi perubahan status
            </label>
            <input
              id="election-toggle-confirmation"
              type="text"
              autoComplete="off"
              autoFocus
              spellCheck={false}
              disabled={submitting}
              value={confirmText}
              onChange={(e) => {
                setConfirmText(e.target.value);
                if (actionError) setActionError("");
              }}
              placeholder={`Ketik ${requiredWord}`}
              className="mt-2 h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 font-mono text-[13px] text-[#0f172a] placeholder:font-sans placeholder:text-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15 disabled:opacity-60"
            />
            {confirmText.trim() && !isConfirmed && (
              <p className="mt-1.5 text-[11.5px] text-[#b45309]">
                Teks belum sesuai. Ketik {requiredWord}.
              </p>
            )}
          </div>

          {actionError && (
            <p
              role="alert"
              className="mt-4 w-full rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
            >
              {actionError}
            </p>
          )}

          <div className="mt-6 flex w-full items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={closeConfirm}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !isConfirmed}
              className={`h-[40px] flex-1 cursor-pointer rounded-[10px] text-[13px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-45 ${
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
                ? isReopen
                  ? "Ya, Buka Kembali"
                  : "Ya, Buka Pemilihan"
                : "Ya, Tutup Pemilihan"}
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={resetOpen}
        onClose={closeReset}
        maxWidthClass="max-w-[500px]"
      >
        <form
          onSubmit={handleReset}
          className="flex flex-col items-center pt-2 text-center"
        >
          <div className="flex h-[56px] w-[56px] items-center justify-center rounded-[14px] bg-[#fee2e2] text-[#b91c1c]">
            <WarningIcon className="size-7" />
          </div>
          <h2 className="mt-4 text-[22px] font-bold text-[#0f172a]">
            Reset Semua Suara?
          </h2>
          <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-[#64748b]">
            Tindakan ini tidak dapat dibatalkan. Seluruh data suara akan dihapus
            dan pemilihan dimulai ulang dari status Belum Dibuka.
          </p>

          <ul className="mt-4 w-full space-y-1.5 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] p-3.5 text-left text-[12.5px] leading-relaxed text-[#7f1d1d]">
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>
                <span className="font-semibold">
                  {totalVotes.toLocaleString("id-ID")}
                </span>{" "}
                suara akan dihapus permanen.
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>
                <span className="font-semibold">
                  {tokensAffected.toLocaleString("id-ID")}
                </span>{" "}
                token yang terpakai atau sedang dipesan akan kembali tersedia.
                Token yang dicabut tetap dicabut.
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>
                Pemilihan kembali ke status{" "}
                <span className="font-semibold">Belum Dibuka</span> (draft).
                Paslon, kelas, dan token tidak dihapus.
              </span>
            </li>
          </ul>

          <div className="mt-5 w-full text-left">
            <label
              htmlFor="reset-votes-confirmation"
              className="block text-[12.5px] font-semibold text-[#0f172a]"
            >
              Ketik{" "}
              <span className="rounded-[6px] bg-[#fef2f2] px-1.5 py-0.5 font-mono text-[#b91c1c]">
                {RESET_CONFIRMATION}
              </span>{" "}
              untuk menyetujui reset data suara
            </label>
            <input
              id="reset-votes-confirmation"
              type="text"
              autoComplete="off"
              autoFocus
              disabled={submitting}
              value={resetInput}
              onChange={(e) => {
                setResetInput(e.target.value);
                if (resetError) setResetError("");
              }}
              placeholder={RESET_CONFIRMATION}
              className="mt-2 h-[40px] w-full rounded-[10px] border border-[#cbd5e1] bg-white px-3.5 font-mono text-[13px] text-[#0f172a] placeholder:font-sans placeholder:text-[#94a3b8] focus:border-[#b91c1c] focus:outline-none focus:ring-2 focus:ring-[#b91c1c]/15 disabled:opacity-60"
            />
            {resetInput.trim() && !resetConfirmed && (
              <p className="mt-1.5 text-[11.5px] text-[#b45309]">
                Teks belum sesuai. Ketik persis {RESET_CONFIRMATION}.
              </p>
            )}
          </div>

          {resetError && (
            <p
              role="alert"
              className="mt-4 w-full rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#b91c1c]"
            >
              {resetError}
            </p>
          )}

          <div className="mt-6 flex w-full items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={closeReset}
              className="h-[40px] w-[120px] cursor-pointer rounded-[10px] border border-[#cbd5e1] bg-white text-[13px] font-semibold text-[#334155] transition hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !resetConfirmed}
              className="h-[40px] flex-1 cursor-pointer rounded-[10px] bg-[#b91c1c] text-[13px] font-semibold text-white transition hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Mereset..." : "Ya, Reset Semua Suara"}
            </button>
          </div>
        </form>
      </AdminModal>
    </>
  );
}

interface ElectionStatusCardProps {
  election: AdminDashboard["election"];
  totalPaslon: number;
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
      "Pemilihan sedang ditutup. Siswa tidak dapat memberikan suara sampai pemilihan dibuka kembali.",
  },
};

export default function ElectionStatusCard({
  election,
  totalPaslon,
}: ElectionStatusCardProps) {
  const meta = STATUS_META[election.status];
  const openedLabel = election.opened_at ? formatWIB(election.opened_at) : null;
  const closedLabel = election.closed_at ? formatWIB(election.closed_at) : null;

  return (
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

        {election.status !== "open" && totalPaslon < 1 && (
          <p className="max-w-[260px] shrink-0 text-[11.5px] leading-snug text-[#b45309] lg:text-right">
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
      </div>
    </section>
  );
}
