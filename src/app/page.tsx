"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

const TOKEN_LENGTH = 6;

export default function LoginPage() {
  const router = useRouter();
  const [chars, setChars] = useState<string[]>(Array(TOKEN_LENGTH).fill(""));
  const [error, setError] = useState<string>("");
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const token = chars.join("");
  const isComplete = token.length === TOKEN_LENGTH;

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (error) setError("");

    if (!cleaned) {
      const next = [...chars];
      next[index] = "";
      setChars(next);
      return;
    }

    const next = [...chars];
    for (let i = 0; i < cleaned.length && index + i < TOKEN_LENGTH; i++) {
      next[index + i] = cleaned[i];
    }
    setChars(next);

    const nextFocus = Math.min(index + cleaned.length, TOKEN_LENGTH - 1);
    inputsRef.current[nextFocus]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !chars[index] && index > 0) {
      const next = [...chars];
      next[index - 1] = "";
      setChars(next);
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < TOKEN_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isComplete) {
      setError("Lengkapi 6 karakter kode token terlebih dahulu.");
      const firstEmpty = chars.findIndex((c) => !c);
      inputsRef.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
      return;
    }

    if (token === "USED01") {
      router.push("/status/already-voted");
      return;
    }
    if (token === "FAIL01") {
      router.push("/status/failed");
      return;
    }
    router.push("/guide");
  };

  return (
    <MobileShell className="bg-[#f3f6fa] flex items-center justify-center px-[24px] py-[40px]">
      <BgCircles />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 w-full bg-white rounded-[20px] shadow-[0px_10px_30px_0px_rgba(28,46,74,0.09)] px-[20px] pt-[28px] pb-[30px] flex flex-col items-center"
      >
        {/* Key icon badge */}
        <div className="size-[58px] rounded-[14px] bg-[#1c2e4a]/10 flex items-center justify-center">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#1c2e4a"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4" />
          </svg>
        </div>

        <h1 className="mt-[14px] text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#17253a] text-center">
          Masukkan Token
        </h1>

        <p className="mt-[8px] text-[13px] font-normal leading-[1.5] text-[#4d617d] text-center max-w-[280px]">
          Masukkan 6 digit kode token yang telah diberikan oleh panitia.
        </p>

        {/* 6-character OTP token input: XXX - XXX */}
        <div
          className="mt-[26px] w-full flex items-center justify-center gap-[5px]"
          aria-label="Kode Token"
        >
          {[0, 1, 2].map((idx) => {
            const filled = Boolean(chars[idx]);
            return (
              <input
                key={idx}
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                autoComplete="one-time-code"
                autoFocus={idx === 0}
                maxLength={6}
                value={chars[idx]}
                aria-label={`Karakter token ${idx + 1}`}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`flex-1 min-w-0 h-[72px] rounded-[12px] border text-center text-[34px] font-bold leading-none transition focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/25 focus:border-[#1c2e4a] ${
                  error && !filled
                    ? "border-red-400 bg-red-50/40 text-[#1c2e4a] placeholder:text-red-300"
                    : filled
                      ? "border-[#1c2e4a]/40 bg-[#eef3f9] text-[#1c2e4a]"
                      : "border-[#dce5f0] bg-[#f4f7fb] text-[#1c2e4a] placeholder:text-[#1c2e4a]/15"
                }`}
              />
            );
          })}

          <span
            aria-hidden="true"
            className="text-[20px] font-semibold text-[#94a3b8] px-[2px] select-none shrink-0"
          >
            -
          </span>

          {[3, 4, 5].map((idx) => {
            const filled = Boolean(chars[idx]);
            return (
              <input
                key={idx}
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                maxLength={6}
                value={chars[idx]}
                aria-label={`Karakter token ${idx + 1}`}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`flex-1 min-w-0 h-[72px] rounded-[12px] border text-center text-[34px] font-bold leading-none transition focus:outline-none focus:ring-2 focus:ring-[#1c2e4a]/25 focus:border-[#1c2e4a] ${
                  error && !filled
                    ? "border-red-400 bg-red-50/40 text-[#1c2e4a] placeholder:text-red-300"
                    : filled
                      ? "border-[#1c2e4a]/40 bg-[#eef3f9] text-[#1c2e4a]"
                      : "border-[#dce5f0] bg-[#f4f7fb] text-[#1c2e4a] placeholder:text-[#1c2e4a]/15"
                }`}
              />
            );
          })}
        </div>

        {/* Inline validation message */}
        <div className="mt-[10px] min-h-[18px] text-center">
          {error && (
            <p role="alert" className="text-[12px] font-medium text-red-600">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          className={`mt-[18px] w-full h-[50px] rounded-[14px] text-[15px] font-semibold leading-[22px] text-white cursor-pointer transition ${
            isComplete
              ? "bg-[#1c2e4a] shadow-[0px_6px_16px_0px_rgba(28,46,74,0.22)] hover:bg-[#16253c] active:scale-[0.99]"
              : "bg-[#1c2e4a]/80 hover:bg-[#1c2e4a] active:scale-[0.99]"
          }`}
        >
          Masuk
        </button>

        <p className="mt-[14px] text-[11px] font-normal leading-normal text-[#64748b] text-center">
          Mengalami kendala? Hubungi panitia MPK.
        </p>
      </form>
    </MobileShell>
  );
}
