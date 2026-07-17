import type {
  PathResponse,
  SkillLessonsResponse,
  StartAttemptResponse,
  AnswerResponse,
  AnswerValue,
  CompleteResponse,
  UserPublic,
  UserStats,
  LeaderboardResponse,
  HeartsRefillResponse,
  AchievementPublic,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  detail: string | null;

  constructor(status: number, message: string, detail: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new ApiError(0, "Network error — check your connection and try again.");
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let detail: string | null = null;
    try {
      const body = await res.json();
      message = body.error || message;
      detail = body.detail ?? null;
    } catch {
      // response wasn't JSON; fall back to the generic message
    }
    throw new ApiError(res.status, message, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getPath: () => request<PathResponse>("/api/path"),
  getSkillLessons: (skillId: number) =>
    request<SkillLessonsResponse>(`/api/skills/${skillId}/lessons`),
  startLessonAttempt: (lessonId: number) =>
    request<StartAttemptResponse>(`/api/lesson-attempts/${lessonId}/start`, { method: "POST" }),
  submitAnswer: (attemptId: number, exerciseId: number, answer: AnswerValue) =>
    request<AnswerResponse>(`/api/lesson-attempts/${attemptId}/answers`, {
      method: "POST",
      body: JSON.stringify({ exercise_id: exerciseId, answer }),
    }),
  completeLessonAttempt: (attemptId: number) =>
    request<CompleteResponse>(`/api/lesson-attempts/${attemptId}/complete`, { method: "POST" }),
  getMe: () => request<UserPublic>("/api/users/me"),
  getMyStats: () => request<UserStats>("/api/users/me/stats"),
  getLeaderboard: (scope: string = "weekly") =>
    request<LeaderboardResponse>(`/api/leaderboard?scope=${scope}`),
  refillHearts: () => request<HeartsRefillResponse>("/api/hearts/refill", { method: "POST" }),
  getAchievements: () => request<AchievementPublic[]>("/api/achievements"),
};
