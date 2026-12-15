"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";

interface RollingNumberProps {
  value: string | number;
  className?: string;
  style?: React.CSSProperties;
}

export default function RollingNumber({
  value,
  className = "",
  style,
}: RollingNumberProps) {
  const digits = String(value).split("");

  return (
    <span
      className={`inline-flex overflow-hidden align-bottom ${className}`}
      style={style}
    >
      {digits.map((digit, idx) => (
        <span
          key={idx}
          className="relative inline-flex justify-center overflow-hidden"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${idx}-${digit}`}
              initial={{ y: "75%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-75%", opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 32,
                mass: 0.7,
              }}
              className="inline-block"
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
