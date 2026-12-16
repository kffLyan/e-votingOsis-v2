"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  tone?: "default" | "green" | "amber" | "navy";
  compactValue?: boolean;
  delay?: number;
}

const TONE_VALUE: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-[#1c2e4a]",
  navy: "text-[#1c2e4a]",
  green: "text-[#15803d]",
  amber: "text-[#b45309]",
};

function parseNumericValue(val: string | number): {
  numeric: number | null;
  hadDotSeparator: boolean;
} {
  if (typeof val === "number") return { numeric: val, hadDotSeparator: val >= 1000 };
  const cleaned = val.replace(/\./g, "").trim();
  if (/^\d+$/.test(cleaned)) {
    return {
      numeric: Number(cleaned),
      hadDotSeparator: val.includes("."),
    };
  }
  return { numeric: null, hadDotSeparator: false };
}

export default function StatCard({
  title,
  value,
  subtitle,
  tone = "default",
  compactValue = false,
  delay = 0,
}: StatCardProps) {
  const { numeric, hadDotSeparator } = parseNumericValue(value);
  const [displayNum, setDisplayNum] = useState<number>(numeric ?? 0);

  useEffect(() => {
    if (numeric === null) return;
    let frame = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(Math.round(numeric * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [numeric]);

  const formattedValue =
    numeric !== null
      ? hadDotSeparator || numeric >= 1000
        ? displayNum.toLocaleString("id-ID")
        : String(displayNum)
      : value;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col justify-between rounded-[14px] border border-[#e4ebf3] bg-white px-5 py-4.5 transition-colors hover:border-[#cbd5e1]"
    >
      <p className="text-[13px] font-semibold text-[#4d617d]">{title}</p>

      <p
        className={`mt-2.5 tabular-nums tracking-[-0.03em] ${
          compactValue ? "text-[32px] font-bold" : "text-[36px] font-bold"
        } leading-none ${TONE_VALUE[tone]}`}
      >
        {formattedValue}
      </p>

      {subtitle && (
        <p className="mt-2.5 text-[12px] text-[#6b7d96]">{subtitle}</p>
      )}
    </motion.div>
  );
}
