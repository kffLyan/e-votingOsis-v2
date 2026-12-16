"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import MobileShell from "@/components/MobileShell";
import BgCircles from "@/components/BgCircles";
import RollingNumber from "@/components/RollingNumber";
import { ApiError, apiErrorMessage, redeemToken } from "@/lib/api";

const TOKEN_LENGTH = 6;
type SubmitState = "idle" | "loading" | "success";

export default function LoginPage() {
  const router = useRouter();
  const [token, setToken] = useState<string>("");
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [shakeKey, setShakeKey] = useState(0);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingRef = useRef(false);
  const activeRef = useRef(true);

  const filledCount = token.length;
  const isComplete = filledCount === TOKEN_LENGTH;
  const activeIdx = Math.min(filledCount, TOKEN_LENGTH - 1);

  const resetForm = () => {
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }
    if (navTimerRef.current) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    submittingRef.current = false;
    setToken("");
    setError("");
    setSubmitState("idle");
    setShakeKey(0);
  };

  // Reset preserved state only after "/" hides/unmounts (Next.js cacheComponents),
  // so the green checkmark button never snaps back to "Masuk" during navigation.
  useEffect(() => {
    activeRef.current = true;
    router.prefetch("/guide");
    return () => {
      activeRef.current = false;
      if (navTimerRef.current) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
      if (submittingRef.current) {
        resetForm();
      }
    };
  }, [router]);

  const submitToken = async (code: string) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    if (autoSubmitTimerRef.current) {
      clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = null;
    }

    inputRef.current?.blur();
    setError("");
    setSubmitState("loading");
    const minLoading = new Promise((resolve) => setTimeout(resolve, 480));

    try {
      const session = await redeemToken(code);
      if (!activeRef.current) return;
      if (session.status !== "active") {
        router.replace("/status/already-voted");
        return;
      }
      await minLoading;
      if (!activeRef.current) return;
      setSubmitState("success");
      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        if (!activeRef.current) return;
        router.push("/guide");
      }, 420);
    } catch (err) {
      if (!activeRef.current) return;
      if (err instanceof ApiError && err.code === "token_used") {
        router.replace("/status/already-voted");
        return;
      }

      submittingRef.current = false;

      if (err instanceof ApiError && err.code === "invalid_token") {
        setToken("");
        setSubmitState("idle");
        setError("Token tidak valid. Periksa kembali atau hubungi panitia MPK.");
        setShakeKey((k) => k + 1);
        inputRef.current?.focus();
        return;
      }

      setSubmitState("idle");
      setError(
        err instanceof ApiError
          ? apiErrorMessage(err)
          : "Terjadi kesalahan. Silakan coba lagi."
      );
      setShakeKey((k) => k + 1);
    }
  };

  // Auto-submit cleanly after the 6-box completion wave finishes
  useEffect(() => {
    if (isComplete && !submittingRef.current) {
      autoSubmitTimerRef.current = setTimeout(() => {
        void submitToken(token);
      }, 420);
    }
    return () => {
      if (autoSubmitTimerRef.current) {
        clearTimeout(autoSubmitTimerRef.current);
        autoSubmitTimerRef.current = null;
      }
    };
  }, [isComplete, token]);

  const pinCaretToEnd = () => {
    const el = inputRef.current;
    if (!el) return;
    const end = el.value.length;
    try {
      el.setSelectionRange(end, end);
    } catch {
      // Ignore browsers that disallow selectionRange on certain input states
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (submittingRef.current) return;
    // Keep original case in the native input value so Android Gboard IME composition doesn't reset
    const cleaned = e.target.value
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, TOKEN_LENGTH);
    if (error) setError("");
    setToken(cleaned);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    if (!isComplete) {
      setError("Lengkapi 6 karakter kode token terlebih dahulu.");
      setShakeKey((k) => k + 1);
      inputRef.current?.focus();
      pinCaretToEnd();
      return;
    }

    void submitToken(token);
  };

  const renderBox = (idx: number) => {
    const val = (token[idx] ?? "").toUpperCase();
    const filled = Boolean(val);
    const isActiveBox =
      isFocused && submitState === "idle" && idx === activeIdx;

    return (
      <motion.div
        key={idx}
        animate={
          isComplete
            ? { y: [0, -6, 0], scale: [1, 1.04, 1] }
            : { y: 0, scale: 1 }
        }
        transition={
          isComplete
            ? {
                duration: 0.34,
                delay: idx * 0.035,
                ease: [0.34, 1.56, 0.64, 1],
              }
            : { type: "spring", stiffness: 420, damping: 28 }
        }
        className={`relative flex-1 min-w-0 h-[56px] sm:h-[68px] rounded-[12px] border flex items-center justify-center transition-colors duration-200 ${
          error && !filled
            ? "border-red-400 bg-red-50/40"
            : isComplete
              ? "border-emerald-500/45 bg-emerald-50/35 shadow-[0_4px_14px_rgba(16,185,129,0.12)]"
              : filled
                ? "border-[#1c2e4a]/35 bg-[#eef3f9] shadow-[0_3px_10px_rgba(28,46,74,0.08)]"
                : "border-[#dce5f0] bg-[#f4f7fb]"
        }`}
      >
        {/* Gliding active focus ring */}
        {isActiveBox && (
          <motion.span
            layoutId="otp-active-ring"
            transition={{ type: "spring", stiffness: 520, damping: 32 }}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1.5px] rounded-[12px] border-[2px] border-[#1c2e4a] shadow-[0_0_0_3px_rgba(28,46,74,0.1)]"
          />
        )}

        {/* Animated character layer */}
        <AnimatePresence mode="popLayout" initial={false}>
          {filled && (
            <motion.span
              key={`${idx}-${val}`}
              initial={{ opacity: 0, y: 10, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 540, damping: 24 }}
              className="pointer-events-none select-none text-[24px] sm:text-[32px] font-bold leading-none text-[#1c2e4a]"
            >
              {val}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Instant-unmount caret (never overlaps typed character) */}
        {!filled && isActiveBox && (
          <span
            aria-hidden="true"
            className="pointer-events-none h-[24px] sm:h-[28px] w-[2px] rounded-full bg-[#1c2e4a] animate-pulse"
          />
        )}
      </motion.div>
    );
  };

  return (
    <MobileShell className="bg-[#f3f6fa] flex items-center justify-center px-[16px] sm:px-[24px] py-[32px] sm:py-[48px]">
      <BgCircles />

      <motion.form
        onSubmit={handleSubmit}
        noValidate
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        className="relative z-10 w-full max-w-[440px] md:max-w-[460px] bg-white rounded-[20px] shadow-[0px_12px_34px_0px_rgba(28,46,74,0.1)] px-[16px] sm:px-[28px] pt-[28px] sm:pt-[34px] pb-[30px] sm:pb-[34px] flex flex-col items-center"
      >
        {/* Ballot box icon badge (matches navy monochrome login theme) */}
        <motion.div
          initial={{ scale: 0.78, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 450,
            damping: 22,
            delay: 0.06,
          }}
          className={`size-[56px] rounded-[14px] flex items-center justify-center transition-colors duration-300 ${
            isComplete ? "bg-emerald-500/12" : "bg-[#1c2e4a]/10"
          }`}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke={isComplete ? "#059669" : "#1c2e4a"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="transition-colors duration-300"
          >
            <path d="m9 12 2 2 4-4" />
            <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
            <path d="M22 19H2" />
          </svg>
        </motion.div>

        <h1 className="mt-[14px] text-[23px] sm:text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#17253a] text-center">
          Masukkan Token
        </h1>

        <p className="mt-[8px] text-[13px] font-normal leading-[1.5] text-[#4d617d] text-center max-w-[280px]">
          Masukkan 6 digit kode token yang telah diberikan oleh panitia.
        </p>

        {/* Sequential 6-character OTP input — native full-area overlay for reliable mobile keyboard & paste */}
        <div
          key={shakeKey}
          className={`relative mt-[26px] w-full flex items-center justify-center gap-[5px] ${
            shakeKey > 0 ? "anim-shake" : ""
          }`}
          aria-label="Kode Token"
        >
          {[0, 1, 2].map(renderBox)}

          <span
            aria-hidden="true"
            className="text-[18px] sm:text-[20px] font-semibold text-[#94a3b8] px-[2px] select-none shrink-0"
          >
            -
          </span>

          {[3, 4, 5].map(renderBox)}

          {/* Full-area transparent native input: opens mobile keyboard & paste reliably, always pinned to end */}
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            data-form-type="other"
            enterKeyHint="go"
            value={token}
            disabled={submitState !== "idle"}
            aria-label="Masukkan 6 karakter kode token"
            onFocus={() => {
              setIsFocused(true);
              pinCaretToEnd();
            }}
            onBlur={() => setIsFocused(false)}
            onClick={pinCaretToEnd}
            onChange={handleChange}
            className="absolute inset-0 z-20 size-full opacity-0 cursor-text text-[16px] caret-transparent text-transparent selection:bg-transparent"
          />
        </div>

        {/* Rolling digit progress / validation message */}
        <div className="mt-[12px] min-h-[20px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {error ? (
              <motion.p
                key="error"
                role="alert"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[12px] font-medium text-red-600"
              >
                {error}
              </motion.p>
            ) : isComplete ? (
              <motion.p
                key="ready"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[11.5px] font-semibold text-emerald-600 flex items-center gap-[5px]"
              >
                <span className="size-[6px] rounded-full bg-emerald-500" />
                <span>Token siap diverifikasi</span>
              </motion.p>
            ) : (
              <motion.p
                key="counter"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-[11.5px] font-medium text-[#64748b] flex items-center gap-[4px]"
              >
                <RollingNumber
                  value={filledCount}
                  className="font-bold text-[#1c2e4a]"
                />
                <span>/ 6 karakter terisi</span>
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Morphing Submit Button: Masuk -> Loading -> Checkmark */}
        <div className="mt-[16px] w-full flex justify-center">
          <motion.button
            layout
            type="submit"
            disabled={submitState !== "idle"}
            whileTap={submitState === "idle" ? { scale: 0.97 } : undefined}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className={`h-[50px] flex items-center justify-center text-[15px] font-semibold leading-[22px] text-white cursor-pointer transition-colors duration-200 ${
              submitState === "success"
                ? "w-[50px] rounded-full bg-emerald-500 shadow-[0px_8px_20px_rgba(16,185,129,0.35)]"
                : submitState === "loading"
                  ? "w-[180px] rounded-full bg-[#1c2e4a] shadow-[0px_8px_20px_rgba(28,46,74,0.28)]"
                  : isComplete
                    ? "w-full rounded-[14px] btn-shimmer bg-[#1c2e4a] shadow-[0px_8px_20px_0px_rgba(28,46,74,0.28)] hover:bg-[#16253c]"
                    : "w-full rounded-[14px] bg-[#1c2e4a]/80 hover:bg-[#1c2e4a]"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {submitState === "idle" && (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                >
                  Masuk
                </motion.span>
              )}

              {submitState === "loading" && (
                <motion.span
                  key="loading"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.15 }}
                  className="inline-flex items-center gap-[8px] text-[14px]"
                >
                  <svg
                    className="size-[17px] animate-spin text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path
                      className="opacity-90"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                    />
                  </svg>
                  <span>Memeriksa...</span>
                </motion.span>
              )}

              {submitState === "success" && (
                <motion.svg
                  key="success"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 520, damping: 22 }}
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-label="Berhasil"
                >
                  <motion.path
                    d="M5 13l4 4L19 7"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                  />
                </motion.svg>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        <p className="mt-[14px] text-[11px] font-normal leading-normal text-[#64748b] text-center">
          Mengalami kendala? Hubungi panitia MPK.
        </p>
      </motion.form>
    </MobileShell>
  );
}
