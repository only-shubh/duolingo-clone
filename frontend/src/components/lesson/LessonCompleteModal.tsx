"use client";

import { Mascot } from "@/components/primitives/Mascot";
import { Button } from "@/components/primitives/Button";
import { Zap, Flame, Target } from "lucide-react";
import type { CompleteResponse } from "@/lib/types";

interface LessonCompleteModalProps {
  result: CompleteResponse;
  onContinue: () => void;
}

export function LessonCompleteModal({ result, onContinue }: LessonCompleteModalProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-[var(--color-surface)] p-6 text-center shadow-2xl">
        <Mascot className="mx-auto h-24 w-24" />
        <h2 className="mt-2 text-2xl font-extrabold text-[var(--color-duo-green)]">Lesson Complete!</h2>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <StatTile icon={<Zap className="h-6 w-6 text-[var(--color-duo-gold)]" aria-hidden="true" />} label="XP" value={`+${result.xp_earned}`} />
          <StatTile icon={<Flame className="h-6 w-6 text-[var(--color-duo-gold)]" aria-hidden="true" />} label="Streak" value={String(result.current_streak)} />
          <StatTile icon={<Target className="h-6 w-6 text-[var(--color-duo-blue)]" aria-hidden="true" />} label="Correct" value={`${result.correct_count}`} />
        </div>

        {result.daily_xp_goal_met && (
          <p className="mt-4 rounded-xl bg-[var(--color-duo-green)]/10 px-3 py-2 text-sm font-bold text-[var(--color-duo-green-dark)]">
            Daily goal reached! 🎯
          </p>
        )}

        <Button fullWidth className="mt-6" onClick={onContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}

function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--color-bg-subtle)] py-3">
      {icon}
      <span className="text-lg font-extrabold">{value}</span>
      <span className="text-xs font-bold uppercase text-[var(--color-text-muted)]">{label}</span>
    </div>
  );
}
