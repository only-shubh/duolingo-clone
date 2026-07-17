import type { AnswerResponse, AnswerValue, ExercisePublic } from "@/lib/types";

export interface ExerciseProps<P> {
  exercise: ExercisePublic & { payload: P };
  disabled: boolean;
  result: AnswerResponse | null;
  onChange: (value: AnswerValue | null) => void;
}
