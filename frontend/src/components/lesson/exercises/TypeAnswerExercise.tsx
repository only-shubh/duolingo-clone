"use client";

import { useEffect, useId, useState } from "react";
import type { TypeAnswerPayload } from "@/lib/types";
import type { ExerciseProps } from "./types";

export function TypeAnswerExercise({ exercise, disabled, onChange }: ExerciseProps<TypeAnswerPayload>) {
  const [text, setText] = useState("");
  const inputId = useId();

  useEffect(() => {
    onChange(text.trim() ? { text } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div>
      <h2 className="mb-6 text-xl font-extrabold sm:text-2xl">{exercise.payload.prompt}</h2>
      <label htmlFor={inputId} className="sr-only">
        Your answer
      </label>
      <input
        id={inputId}
        type="text"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="focus-ring w-full rounded-2xl border-2 border-[var(--color-border)] px-4 py-3 text-lg font-bold disabled:cursor-not-allowed"
        placeholder="Type your answer"
      />
    </div>
  );
}
