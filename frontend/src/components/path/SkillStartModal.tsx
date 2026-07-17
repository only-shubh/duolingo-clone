"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/primitives/Modal";
import { Button } from "@/components/primitives/Button";
import { Skeleton } from "@/components/primitives/Skeleton";
import { getSkillIcon } from "@/lib/icons";
import { api, ApiError } from "@/lib/api";
import type { SkillNode as SkillNodeType, LessonSummary } from "@/lib/types";

interface SkillStartModalProps {
  skill: SkillNodeType | null;
  colorTheme: string;
  onClose: () => void;
}

const THEME_COLORS: Record<string, string> = {
  green: "var(--color-duo-green)",
  blue: "var(--color-duo-blue)",
  gold: "var(--color-duo-gold)",
};

export function SkillStartModal({ skill, colorTheme, onClose }: SkillStartModalProps) {
  const router = useRouter();
  const [lessons, setLessons] = useState<LessonSummary[] | null>(null);
  const [loadedSkillId, setLoadedSkillId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!skill) return;
    let cancelled = false;
    api
      .getSkillLessons(skill.id)
      .then((r) => {
        if (cancelled) return;
        setLessons(r.lessons);
        setLoadedSkillId(skill.id);
        setError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : "Failed to load lessons");
      });
    return () => {
      cancelled = true;
    };
  }, [skill]);

  if (!skill) return null;

  const Icon = getSkillIcon(skill.icon_slug);
  const color = THEME_COLORS[colorTheme] ?? THEME_COLORS.green;
  const displayedLessons = loadedSkillId === skill.id ? lessons : null;
  const targetLesson =
    displayedLessons?.find((l) => l.status !== "completed") ?? displayedLessons?.[0] ?? null;
  const isPractice = targetLesson?.status === "completed";

  return (
    <Modal open={!!skill} onClose={onClose} title={skill.title}>
      <div
        className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full"
        style={{ backgroundColor: color }}
      >
        {/* getSkillIcon resolves from a static, module-level map — always the same
            component reference for a given slug, so this lookup is render-safe. */}
        {/* eslint-disable-next-line react-hooks/static-components */}
        <Icon className="h-10 w-10 text-white" aria-hidden="true" />
      </div>
      <h2 className="text-2xl font-extrabold">{skill.title}</h2>
      <p className="mt-1 text-[var(--color-text-muted)]">
        {skill.crowns} / {skill.lesson_count} lessons complete
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {error && <p className="text-sm font-bold text-[var(--color-duo-red)]">{error}</p>}
        {!displayedLessons && !error && <Skeleton className="h-12 w-full" />}
        {displayedLessons && targetLesson && (
          <Button
            fullWidth
            onClick={() => router.push(`/lesson/${targetLesson.id}`)}
          >
            {isPractice ? "Practice" : targetLesson.status === "available" && targetLesson.best_correct_count > 0 ? "Continue" : "Start"}
          </Button>
        )}
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Modal>
  );
}
