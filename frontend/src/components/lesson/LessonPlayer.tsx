"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { LessonProgressBar } from "./LessonProgressBar";
import { FeedbackBar } from "./FeedbackBar";
import { ExerciseRenderer } from "./exercises/ExerciseRenderer";
import { LessonCompleteModal } from "./LessonCompleteModal";
import { OutOfHeartsModal } from "./OutOfHeartsModal";
import { HeartsDisplay } from "@/components/primitives/HeartsDisplay";
import { Button } from "@/components/primitives/Button";
import { LessonSkeleton } from "@/components/primitives/Skeleton";
import { useToast } from "@/components/primitives/Toast";
import { useUser } from "@/hooks/useUser";
import { api, ApiError } from "@/lib/api";
import { formatCorrectAnswer } from "@/lib/exerciseFormat";
import type { AnswerResponse, AnswerValue, CompleteResponse, ExercisePublic } from "@/lib/types";

type PlayerStatus = "loading" | "no_hearts" | "playing" | "submitting" | "feedback" | "failed" | "complete" | "error";

export function LessonPlayer({ lessonId }: { lessonId: number }) {
  const router = useRouter();
  const { user, refresh: refreshUser } = useUser();
  const { showToast } = useToast();

  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [totalExercises, setTotalExercises] = useState(0);
  const [queue, setQueue] = useState<ExercisePublic[]>([]);
  const [draftAnswer, setDraftAnswer] = useState<AnswerValue | null>(null);
  const [lastResult, setLastResult] = useState<AnswerResponse | null>(null);
  const [hearts, setHearts] = useState<number>(0);
  const [justLostHeart, setJustLostHeart] = useState(false);
  const [completeResult, setCompleteResult] = useState<CompleteResponse | null>(null);
  const [heartsRefilledAt, setHeartsRefilledAt] = useState<string | null>(null);

  const completedCalledRef = useRef(false);
  const startedRef = useRef(false);
  const initialStreakRef = useRef<number | null>(null);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      try {
        const me = await api.getMe();
        initialStreakRef.current = me.current_streak;
        setHearts(me.hearts);
        setHeartsRefilledAt(me.hearts_last_refilled_at);
        if (me.hearts <= 0) {
          setStatus("no_hearts");
          return;
        }
        const started = await api.startLessonAttempt(lessonId);
        setAttemptId(started.lesson_attempt_id);
        setQueue(started.exercises);
        setTotalExercises(started.exercises.length);
        setStatus("playing");
      } catch (e) {
        if (e instanceof ApiError && e.status === 422) {
          setStatus("no_hearts");
        } else {
          setStatus("error");
          showToast(e instanceof ApiError ? e.message : "Failed to start lesson", "error");
        }
      }
    })();
  }, [lessonId, showToast]);

  const currentExercise = queue[0] ?? null;
  const completedCount = totalExercises - queue.length;

  const submitCurrentAnswer = async () => {
    if (!attemptId || !currentExercise || !draftAnswer) return;
    setStatus("submitting");
    try {
      const result = await api.submitAnswer(attemptId, currentExercise.id, draftAnswer);
      setLastResult(result);
      setHearts(result.hearts_remaining);
      if (!result.is_correct) setJustLostHeart(true);
      setStatus("feedback");
    } catch (e) {
      setStatus("playing");
      showToast(e instanceof ApiError ? e.message : "Couldn't submit your answer", "error", submitCurrentAnswer);
    }
  };

  const finishLesson = async () => {
    if (!attemptId || completedCalledRef.current) return;
    completedCalledRef.current = true;
    try {
      const result = await api.completeLessonAttempt(attemptId);
      setCompleteResult(result);
      setStatus("complete");

      if (initialStreakRef.current !== null && result.current_streak > initialStreakRef.current) {
        showToast(`Streak up to ${result.current_streak}! 🔥`, "streak");
      }
      for (const code of result.newly_earned_achievement_codes) {
        showToast(`Achievement unlocked: ${code.replace(/_/g, " ")}`, "achievement");
      }
    } catch (e) {
      completedCalledRef.current = false;
      showToast(e instanceof ApiError ? e.message : "Couldn't complete the lesson", "error", finishLesson);
    }
  };

  const handleContinue = () => {
    setJustLostHeart(false);
    if (!lastResult || !currentExercise) return;

    if (lastResult.lesson_attempt_status === "failed") {
      setStatus("failed");
      setLastResult(null);
      return;
    }

    if (lastResult.is_correct) {
      const nextQueue = queue.slice(1);
      setQueue(nextQueue);
      setLastResult(null);
      setDraftAnswer(null);
      if (nextQueue.length === 0) {
        finishLesson();
      } else {
        setStatus("playing");
      }
    } else {
      // requeue the missed exercise at the end so it comes back around
      const [missed, ...rest] = queue;
      setQueue([...rest, missed]);
      setLastResult(null);
      setDraftAnswer(null);
      setStatus("playing");
    }
  };

  const handleExit = () => router.push("/");

  if (status === "loading") return <LessonSkeleton />;

  if (status === "no_hearts") {
    return (
      <OutOfHeartsModal
        heartsLastRefilledAt={heartsRefilledAt ?? new Date().toISOString()}
        onClose={handleExit}
        onRefilled={() => {
          refreshUser();
          window.location.reload();
        }}
      />
    );
  }

  if (status === "failed") {
    return (
      <OutOfHeartsModal
        heartsLastRefilledAt={heartsRefilledAt ?? new Date().toISOString()}
        onClose={handleExit}
        onRefilled={() => {
          refreshUser();
          window.location.reload();
        }}
      />
    );
  }

  if (status === "complete" && completeResult) {
    return <LessonCompleteModal result={completeResult} onContinue={handleExit} />;
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-[var(--color-text-muted)]">Something went wrong loading this lesson.</p>
        <Button onClick={handleExit}>Back to home</Button>
      </div>
    );
  }

  if (!currentExercise) return <LessonSkeleton />;

  const isSubmitting = status === "submitting";
  const showFeedback = status === "feedback" && lastResult;

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex items-center gap-4 px-4 py-4">
        <button onClick={handleExit} aria-label="Exit lesson" className="focus-ring text-[var(--color-text-muted)]">
          <X className="h-7 w-7" aria-hidden="true" />
        </button>
        <div className="flex-1">
          <LessonProgressBar total={totalExercises} completed={completedCount} />
        </div>
        <HeartsDisplay hearts={hearts} maxHearts={user?.max_hearts ?? 5} justLost={justLostHeart} />
      </div>

      <div className="mx-auto w-full max-w-lg flex-1 px-4 py-8 pb-32">
        <ExerciseRenderer
          key={currentExercise.id}
          exercise={currentExercise}
          disabled={isSubmitting || status === "feedback"}
          result={status === "feedback" ? lastResult : null}
          onChange={setDraftAnswer}
        />
      </div>

      {showFeedback ? (
        <FeedbackBar
          isCorrect={lastResult.is_correct}
          correctAnswerText={formatCorrectAnswer(currentExercise.type, lastResult.correct_answer)}
          onContinue={handleContinue}
        />
      ) : (
        <div className="fixed inset-x-0 bottom-0 border-t-2 border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-4">
          <div className="mx-auto max-w-lg">
            <Button fullWidth disabled={!draftAnswer || isSubmitting} onClick={submitCurrentAnswer}>
              {isSubmitting ? "Checking…" : "Check"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
