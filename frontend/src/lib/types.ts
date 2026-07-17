// Mirrors docs/API_CONTRACT.md — keep in sync with the backend Pydantic schemas.

export type SkillStatus = "locked" | "available" | "completed";
export type LessonAttemptStatus = "in_progress" | "completed" | "failed" | "abandoned";

export interface SkillNode {
  id: number;
  order: number;
  title: string;
  icon_slug: string;
  status: SkillStatus;
  crowns: number;
  lesson_count: number;
}

export interface UnitNode {
  id: number;
  order: number;
  title: string;
  description: string;
  color_theme: string;
  skills: SkillNode[];
}

export interface PathResponse {
  course_id: number;
  course_name: string;
  units: UnitNode[];
}

export interface LessonSummary {
  id: number;
  order: number;
  kind: "normal" | "practice";
  status: SkillStatus;
  best_correct_count: number;
}

export interface SkillLessonsResponse {
  skill_id: number;
  skill_title: string;
  lessons: LessonSummary[];
}

export type ExerciseType =
  | "multiple_choice"
  | "translate_word_bank"
  | "match_pairs"
  | "fill_blank"
  | "type_answer";

export interface MultipleChoicePayload {
  question: string;
  options: { id: string; text: string }[];
}
export interface TranslateWordBankPayload {
  source_text: string;
  word_bank: string[];
}
export interface MatchPairsPayload {
  left: { id: string; text: string }[];
  right: { id: string; text: string }[];
}
export interface FillBlankPayload {
  sentence_with_blank: string;
  hint?: string;
}
export interface TypeAnswerPayload {
  prompt: string;
}

export type ExercisePayload =
  | MultipleChoicePayload
  | TranslateWordBankPayload
  | MatchPairsPayload
  | FillBlankPayload
  | TypeAnswerPayload;

export interface ExercisePublic {
  id: number;
  order: number;
  type: ExerciseType;
  prompt: string;
  payload: ExercisePayload;
}

export interface StartAttemptResponse {
  lesson_attempt_id: number;
  lesson_id: number;
  status: LessonAttemptStatus;
  exercises: ExercisePublic[];
}

export type AnswerValue =
  | { selected_option_id: string }
  | { tokens: string[] }
  | { mapping: Record<string, string> }
  | { text: string };

export interface AnswerResponse {
  is_correct: boolean;
  hearts_remaining: number;
  correct_answer: unknown;
  lesson_attempt_status: LessonAttemptStatus;
  exercises_remaining: number;
}

export interface CompleteResponse {
  lesson_attempt_id: number;
  status: LessonAttemptStatus;
  correct_count: number;
  incorrect_count: number;
  xp_earned: number;
  hearts_remaining: number;
  total_xp: number;
  current_streak: number;
  daily_xp_goal_met: boolean;
  newly_unlocked_skill_ids: number[];
  newly_earned_achievement_codes: string[];
}

export interface UserPublic {
  id: number;
  username: string;
  display_name: string;
  timezone: string;
  active_course_id: number | null;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  total_xp: number;
  hearts: number;
  max_hearts: number;
  hearts_last_refilled_at: string;
  gems: number;
  daily_xp_goal: number;
}

export interface UserStats {
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  skills_completed: number;
  lessons_completed: number;
  achievements_earned: number;
  daily_xp_today: number;
  daily_xp_goal: number;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  display_name: string;
  xp: number;
  is_current_user: boolean;
}

export interface LeaderboardResponse {
  scope: string;
  entries: LeaderboardEntry[];
}

export interface HeartsRefillResponse {
  hearts: number;
  max_hearts: number;
  hearts_last_refilled_at: string;
}

export interface AchievementPublic {
  id: number;
  code: string;
  title: string;
  description: string;
  icon_slug: string;
  earned: boolean;
  earned_at: string | null;
}
