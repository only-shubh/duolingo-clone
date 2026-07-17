"use client";

import { useState } from "react";
import type { MultipleChoicePayload } from "@/lib/types";
import type { ExerciseProps } from "./types";

export function MultipleChoiceExercise({ exercise, disabled, result, onChange }: ExerciseProps<MultipleChoicePayload>) {
  const [selected, setSelected] = useState<string | null>(null);
  const correctId =
    result && typeof result.correct_answer === "object" && result.correct_answer
      ? (result.correct_answer as Record<string, unknown>).correct_option_id
      : null;

  const select = (id: string) => {
    if (disabled) return;
    setSelected(id);
    onChange({ selected_option_id: id });
  };

  return (
    <div>
      <h2 className="mb-6 text-xl font-extrabold sm:text-2xl">{exercise.prompt}</h2>
      <div role="radiogroup" aria-label={exercise.prompt} className="grid grid-cols-2 gap-3">
        {exercise.payload.options.map((opt) => {
          const isSelected = selected === opt.id;
          const isCorrectOpt = result && opt.id === correctId;
          const isWrongSelected = result && isSelected && !result.is_correct;

          let stateClasses = "border-[var(--color-border)] hover:border-[var(--color-duo-blue)]";
          if (result) {
            if (isCorrectOpt) {
              stateClasses = "border-[var(--color-duo-green)] bg-[var(--color-duo-green)]/10";
            } else if (isWrongSelected) {
              stateClasses = "border-[var(--color-duo-red)] bg-[var(--color-duo-red)]/10";
            }
          } else if (isSelected) {
            stateClasses = "border-[var(--color-duo-blue)] bg-[var(--color-duo-blue)]/10";
          }

          return (
            <button
              key={opt.id}
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => select(opt.id)}
              className={`focus-ring rounded-2xl border-2 px-4 py-4 text-left text-base font-bold transition-colors disabled:cursor-not-allowed ${stateClasses}`}
            >
              {opt.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
