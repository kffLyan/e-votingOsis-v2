"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";

const TOKEN_LENGTH = 6;

export default function LoginPage() {
  const router = useRouter();
  const [chars, setChars] = useState<string[]>(Array(TOKEN_LENGTH).fill(""));
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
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
    const token = chars.join("");
    // Demo shortcuts so all Figma status screens are reachable without extra UI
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
        className="relative z-10 w-full bg-white rounded-[16px] shadow-[0px_4px_10px_0px_#0000001a] px-[16px] pt-[24px] pb-[32px] flex flex-col items-center"
      >
        {/* Key icon badge */}
        <div className="size-[58px] rounded-[8px] bg-[#1c2e4a1a] flex items-center justify-center">
          <svg
            width="36"
            height="36"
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

        <h1 className="mt-[8px] text-[24px] font-bold leading-normal text-[#1c2e4a] text-center">
          Masukkan Token
        </h1>

        <p className="mt-[8px] text-[12px] font-normal leading-normal text-[#1c2e4a] text-center max-w-[294px]">
          Masukkan kode token yang telah diberikan oleh panitia.
        </p>

        {/* 6-character OTP token input: XXX - XXX */}
        <div
          className="mt-[28px] w-full flex items-center justify-center gap-[5px]"
          aria-label="Kode Token"
        >
          {[0, 1, 2].map((idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputsRef.current[idx] = el;
              }}
              type="text"
              inputMode="text"
              maxLength={6}
              value={chars[idx]}
              placeholder="X"
              aria-label={`Karakter token ${idx + 1}`}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="w-[54px] h-[80px] rounded-[8px] bg-[#dce5f040] text-center text-[42px] font-semibold text-[#1c2e4a] placeholder:text-[#1c2e4a1a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a] transition"
            />
          ))}

          <span
            aria-hidden="true"
            className="text-[24px] font-normal text-[#1c2e4a] px-[2px] select-none"
          >
            -
          </span>

          {[3, 4, 5].map((idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputsRef.current[idx] = el;
              }}
              type="text"
              inputMode="text"
              maxLength={6}
              value={chars[idx]}
              placeholder="X"
              aria-label={`Karakter token ${idx + 1}`}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              className="w-[54px] h-[80px] rounded-[8px] bg-[#dce5f040] text-center text-[42px] font-semibold text-[#1c2e4a] placeholder:text-[#1c2e4a1a] focus:outline-none focus:ring-2 focus:ring-[#1c2e4a] transition"
            />
          ))}
        </div>

        <button
          type="submit"
          className="mt-[37px] w-full max-w-[294px] h-[48px] rounded-[16px] bg-[#1c2e4a] shadow-[0px_4px_10px_0px_#1c2e4a21] text-[15px] font-semibold leading-[22px] text-white cursor-pointer hover:bg-[#16253c] active:scale-[0.99] transition"
        >
          Masuk
        </button>

        <p className="mt-[8px] text-[10px] font-normal leading-normal text-[#1c2e4a] text-center">
          Mengalami kendala? Hubungi panitia MPK.
        </p>
      </form>
    </MobileShell>
  );
}
