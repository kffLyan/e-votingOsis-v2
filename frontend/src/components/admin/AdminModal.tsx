"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloseIcon } from "./AdminIcons";

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export default function AdminModal({
  open,
  onClose,
  maxWidthClass = "max-w-[560px]",
  children,
}: AdminModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="admin-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px] print:static print:block print:bg-white print:p-0 print:backdrop-blur-none"
          onClick={onClose}
        >
          <motion.div
            key="admin-modal-dialog"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className={`relative max-h-[92vh] w-full ${maxWidthClass} overflow-y-auto rounded-[20px] border border-[#e4ebf3] bg-white p-4 shadow-[0px_20px_50px_rgba(15,23,42,0.2)] sm:p-7 print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-none print:p-0 print:shadow-none print:!transform-none print:!opacity-100`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="absolute right-5 top-5 flex size-8 cursor-pointer items-center justify-center rounded-full text-[#4d617d] transition hover:bg-[#f3f6fa] hover:text-[#1c2e4a] print:hidden"
            >
              <CloseIcon className="size-5" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
