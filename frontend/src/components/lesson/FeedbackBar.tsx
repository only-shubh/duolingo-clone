"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/primitives/Button";

interface FeedbackBarProps {
  isCorrect: boolean;
  correctAnswerText: string | null;
  onContinue: () => void;
}

export function FeedbackBar({ isCorrect, correctAnswerText, onContinue }: FeedbackBarProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-slide-up fixed inset-x-0 bottom-0 z-20 border-t-2 px-4 pb-6 pt-4 sm:pb-4 ${
        isCorrect
          ? "border-[var(--color-duo-green)] bg-[color-mix(in_srgb,var(--color-duo-green)_12%,var(--color-surface))]"
          : "border-[var(--color-duo-red)] bg-[color-mix(in_srgb,var(--color-duo-red)_12%,var(--color-surface))]"
      }`}
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isCorrect ? (
            <CheckCircle2
              className="h-9 w-9 shrink-0 text-[var(--color-duo-green)]"
              aria-hidden="true"
            />
          ) : (
            <XCircle className="h-9 w-9 shrink-0 text-[var(--color-duo-red)]" aria-hidden="true" />
          )}
          <div>
            <p
              className={`text-lg font-extrabold ${isCorrect ? "text-[var(--color-duo-green-dark)]" : "text-[var(--color-duo-red-dark)]"}`}
            >
              {isCorrect ? "Nice!" : "Not quite"}
            </p>
            {!isCorrect && correctAnswerText && (
              <p className="text-sm text-[var(--color-text-muted)]">
                Correct answer: <span className="font-bold">{correctAnswerText}</span>
              </p>
            )}
          </div>
        </div>
        <Button
          variant={isCorrect ? "primary" : "danger"}
          onClick={onContinue}
          autoFocus
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
