"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { KelasItem } from "@/data/admin";
import { ChevronDownIcon, SearchIcon } from "./AdminIcons";

interface SearchableKelasSelectProps {
  options: KelasItem[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function SearchableKelasSelect({
  options,
  value,
  onChange,
  placeholder = "Pilih kelas...",
  disabled = false,
}: SearchableKelasSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (k) =>
        k.nama.toLowerCase().includes(q) ||
        k.tingkat.toLowerCase().includes(q)
    );
  }, [options, query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex h-[38px] w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#cbd5e1] bg-white px-3 text-left text-[13px] transition hover:border-[#94a3b8] focus:border-[#1c2e4a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/15 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={value ? "text-[#0f172a]" : "text-[#94a3b8]"}>
          {value || placeholder}
        </span>
        <ChevronDownIcon className="size-3.5 text-[#64748b]" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-[12px] border border-[#cbd5e1] bg-white shadow-[0px_12px_30px_rgba(15,23,42,0.14)]"
          >
            <div className="relative border-b border-[#e2e8f0] p-2">
              <SearchIcon className="pointer-events-none absolute left-4.5 top-1/2 size-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (filtered.length > 0) {
                      onChange(filtered[0].nama);
                      setOpen(false);
                      setQuery("");
                    }
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setOpen(false);
                  }
                }}
                placeholder="Cari kelas..."
                className="h-[32px] w-full rounded-[8px] bg-[#f8fafc] pl-8 pr-2.5 text-[12px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none"
              />
            </div>

            <div className="max-h-[180px] overflow-y-auto p-1">
              {filtered.map((item) => {
                const selected = item.nama === value;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onChange(item.nama);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13px] transition ${
                      selected
                        ? "bg-[#1c2e4a] font-semibold text-white"
                        : "text-[#1e293b] hover:bg-[#f1f5f9]"
                    }`}
                  >
                    <span>{item.nama}</span>
                    <span
                      className={`text-[11px] ${
                        selected ? "text-white/80" : "text-[#64748b]"
                      }`}
                    >
                      {item.tingkat === "Guru" ? "Guru" : `Tingkat ${item.tingkat}`}
                    </span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="py-4 text-center text-[12px] text-[#64748b]">
                  Kelas tidak ditemukan.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
