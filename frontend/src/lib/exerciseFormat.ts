import type { ExerciseType } from "./types";

/** Renders the private `correct_answer` (revealed post-submit) as display text. */
export function formatCorrectAnswer(type: ExerciseType, correctAnswer: unknown): string | null {
  if (!correctAnswer || typeof correctAnswer !== "object") return null;
  const ans = correctAnswer as Record<string, unknown>;

  switch (type) {
    case "multiple_choice":
      return null; // the correct option is highlighted inline instead
    case "translate_word_bank":
      return Array.isArray(ans.tokens) ? ans.tokens.join(" ") : null;
    case "match_pairs":
      return null; // pairs are shown inline in the exercise itself
    case "fill_blank":
    case "type_answer":
      return typeof ans.text === "string" ? ans.text : null;
    default:
      return null;
  }
}
