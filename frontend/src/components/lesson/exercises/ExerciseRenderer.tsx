import type { AnswerResponse, AnswerValue, ExercisePublic } from "@/lib/types";
import { MultipleChoiceExercise } from "./MultipleChoiceExercise";
import { TranslateWordBankExercise } from "./TranslateWordBankExercise";
import { MatchPairsExercise } from "./MatchPairsExercise";
import { FillBlankExercise } from "./FillBlankExercise";
import { TypeAnswerExercise } from "./TypeAnswerExercise";

interface ExerciseRendererProps {
  exercise: ExercisePublic;
  disabled: boolean;
  result: AnswerResponse | null;
  onChange: (value: AnswerValue | null) => void;
}

export function ExerciseRenderer({ exercise, disabled, result, onChange }: ExerciseRendererProps) {
  switch (exercise.type) {
    case "multiple_choice":
      return (
        <MultipleChoiceExercise
          exercise={exercise as never}
          disabled={disabled}
          result={result}
          onChange={onChange}
        />
      );
    case "translate_word_bank":
      return (
        <TranslateWordBankExercise
          exercise={exercise as never}
          disabled={disabled}
          result={result}
          onChange={onChange}
        />
      );
    case "match_pairs":
      return (
        <MatchPairsExercise
          exercise={exercise as never}
          disabled={disabled}
          result={result}
          onChange={onChange}
        />
      );
    case "fill_blank":
      return (
        <FillBlankExercise
          exercise={exercise as never}
          disabled={disabled}
          result={result}
          onChange={onChange}
        />
      );
    case "type_answer":
      return (
        <TypeAnswerExercise
          exercise={exercise as never}
          disabled={disabled}
          result={result}
          onChange={onChange}
        />
      );
    default:
      return <p>Unsupported exercise type.</p>;
  }
}
