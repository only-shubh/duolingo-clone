"use client";

import { useEffect, useState } from "react";
import type { MatchPairsPayload } from "@/lib/types";
import type { ExerciseProps } from "./types";

export function MatchPairsExercise({ exercise, disabled, result, onChange }: ExerciseProps<MatchPairsPayload>) {
  const { left, right } = exercise.payload;
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});

  useEffect(() => {
    const complete = Object.keys(pairs).length === left.length;
    onChange(complete ? { mapping: pairs } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pairs]);

  const pairedRightIds = new Set(Object.values(pairs));

  const pickLeft = (id: string) => {
    if (disabled) return;
    setSelectedLeft((prev) => (prev === id ? null : id));
  };

  const pickRight = (id: string) => {
    if (disabled) return;
    if (!selectedLeft) return;
    setPairs((prev) => {
      const next = { ...prev };
      // clear any existing pairing that used this right id or this left id
      for (const [l, r] of Object.entries(next)) {
        if (r === id) delete next[l];
      }
      next[selectedLeft] = id;
      return next;
    });
    setSelectedLeft(null);
  };

  const unpairLeft = (id: string) => {
    if (disabled) return;
    setPairs((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setSelectedLeft(id);
  };

  return (
    <div>
      <h2 className="mb-6 text-xl font-extrabold sm:text-2xl">{exercise.prompt}</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2" role="group" aria-label="Left column">
          {left.map((item) => {
            const isPaired = item.id in pairs;
            const isSelected = selectedLeft === item.id;
            return (
              <button
                key={item.id}
                disabled={disabled}
                onClick={() => (isPaired ? unpairLeft(item.id) : pickLeft(item.id))}
                aria-pressed={isSelected}
                className={`focus-ring rounded-xl border-2 px-3 py-3 font-bold transition-colors disabled:cursor-not-allowed ${
                  isSelected
                    ? "border-[var(--color-duo-blue)] bg-[var(--color-duo-blue)]/10"
                    : isPaired
                      ? "border-[var(--color-duo-green)] bg-[var(--color-duo-green)]/10"
                      : "border-[var(--color-border)]"
                }`}
              >
                {item.text}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2" role="group" aria-label="Right column">
          {right.map((item) => {
            const isUsed = pairedRightIds.has(item.id);
            return (
              <button
                key={item.id}
                disabled={disabled || (isUsed && selectedLeft === null)}
                onClick={() => pickRight(item.id)}
                className={`focus-ring rounded-xl border-2 px-3 py-3 font-bold transition-colors disabled:cursor-not-allowed ${
                  isUsed
                    ? "border-[var(--color-duo-green)] bg-[var(--color-duo-green)]/10"
                    : "border-[var(--color-border)]"
                }`}
              >
                {item.text}
              </button>
            );
          })}
        </div>
      </div>
      {result && !result.is_correct && (
        <p className="mt-4 text-sm text-[var(--color-text-muted)]">
          Tap a matched pair to undo it and try again.
        </p>
      )}
    </div>
  );
}
