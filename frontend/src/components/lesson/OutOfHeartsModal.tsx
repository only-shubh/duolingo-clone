"use client";

import { useEffect, useState } from "react";
import { HeartCrack } from "lucide-react";
import { Button } from "@/components/primitives/Button";
import { useToast } from "@/components/primitives/Toast";
import { api, ApiError } from "@/lib/api";

const REGEN_INTERVAL_MINUTES = 30; // matches backend services/hearts.py

interface OutOfHeartsModalProps {
  heartsLastRefilledAt: string;
  onClose: () => void;
  onRefilled: () => void;
}

function nextRefillCountdown(heartsLastRefilledAt: string): string {
  const last = new Date(heartsLastRefilledAt).getTime();
  const next = last + REGEN_INTERVAL_MINUTES * 60_000;
  const remainingMs = Math.max(0, next - Date.now());
  const minutes = Math.floor(remainingMs / 60_000);
  const seconds = Math.floor((remainingMs % 60_000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function OutOfHeartsModal({ heartsLastRefilledAt, onClose, onRefilled }: OutOfHeartsModalProps) {
  const [countdown, setCountdown] = useState(() => nextRefillCountdown(heartsLastRefilledAt));
  const [refilling, setRefilling] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const interval = setInterval(() => setCountdown(nextRefillCountdown(heartsLastRefilledAt)), 1000);
    return () => clearInterval(interval);
  }, [heartsLastRefilledAt]);

  const practiceToRefill = async () => {
    setRefilling(true);
    try {
      await api.refillHearts();
      onRefilled();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : "Couldn't refill hearts", "error", practiceToRefill);
    } finally {
      setRefilling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-[var(--color-surface)] p-6 text-center shadow-2xl">
        <HeartCrack className="mx-auto h-16 w-16 text-[var(--color-duo-red)]" aria-hidden="true" />
        <h2 className="mt-3 text-2xl font-extrabold">Out of hearts!</h2>
        <p className="mt-2 text-[var(--color-text-muted)]">
          Next heart in <span className="font-bold text-[var(--color-text)]">{countdown}</span>
        </p>

        <Button fullWidth className="mt-6" onClick={practiceToRefill} disabled={refilling}>
          {refilling ? "Refilling…" : "Practice to refill"}
        </Button>
        <Button variant="secondary" fullWidth className="mt-3" onClick={onClose}>
          Back to home
        </Button>
      </div>
    </div>
  );
}
