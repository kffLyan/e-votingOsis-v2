"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, getBallotCandidates, type Candidate } from "@/lib/api";

export function useBallotCandidates(options?: { enabled?: boolean }) {
  const router = useRouter();
  const enabled = options?.enabled ?? true;
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    setError("");
    setCandidates(null);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    getBallotCandidates()
      .then((list) => {
        if (!cancelled) setCandidates(list);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError) {
          if (err.code === "already_voted") {
            router.replace("/status/already-voted");
            return;
          }
          if (err.status === 401) {
            router.replace("/");
            return;
          }
          setError(err.message);
          return;
        }
        setError(
          "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi."
        );
      });
    return () => {
      cancelled = true;
    };
  }, [router, attempt, enabled]);

  return { candidates, error, reload };
}
