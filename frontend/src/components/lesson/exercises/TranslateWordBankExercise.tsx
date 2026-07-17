"use client";

import { useEffect, useState } from "react";
import type { TranslateWordBankPayload } from "@/lib/types";
import type { ExerciseProps } from "./types";

interface Token {
  key: string;
  text: string;
}

export function TranslateWordBankExercise({
  exercise,
  disabled,
  result,
  onChange,
}: ExerciseProps<TranslateWordBankPayload>) {
  const bankTokens: Token[] = exercise.payload.word_bank.map((text, i) => ({ key: `${i}-${text}`, text }));
  const [selected, setSelected] = useState<Token[]>([]);

  useEffect(() => {
    onChange(selected.length > 0 ? { tokens: selected.map((t) => t.text) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const usedKeys = new Set(selected.map((t) => t.key));
  const available = bankTokens.filter((t) => !usedKeys.has(t.key));

  return (
    <div>
      <h2 className="mb-2 text-xl font-extrabold sm:text-2xl">{exercise.prompt}</h2>
      <p className="mb-6 text-lg text-[var(--color-text-muted)]">{exercise.payload.source_text}</p>

      <div className="mb-6 flex min-h-14 flex-wrap gap-2 rounded-2xl border-2 border-dashed border-[var(--color-border)] p-3">
        {selected.map((t, i) => (
          <button
            key={t.key}
            disabled={disabled}
            onClick={() => setSelected((prev) => prev.filter((_, idx) => idx !== i))}
            className="focus-ring rounded-xl bg-[var(--color-duo-blue)] px-3 py-2 font-bold text-white disabled:cursor-not-allowed"
          >
            {t.text}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Word bank">
        {available.map((t) => (
          <button
            key={t.key}
            disabled={disabled}
            onClick={() => setSelected((prev) => [...prev, t])}
            className="focus-ring rounded-xl border-2 border-[var(--color-border)] px-3 py-2 font-bold hover:border-[var(--color-duo-blue)] disabled:cursor-not-allowed"
          >
            {t.text}
          </button>
        ))}
      </div>

      {result && !result.is_correct && (
        <p className="mt-4 text-sm text-[var(--color-text-muted)]">
          Your answer: {selected.map((t) => t.text).join(" ") || "(empty)"}
        </p>
      )}
    </div>
  );
}
