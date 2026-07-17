import { Flame } from "lucide-react";

export function StreakFlame({ streak }: { streak: number }) {
  const active = streak > 0;
  return (
    <div className="flex items-center gap-1" aria-label={`${streak} day streak`}>
      <Flame
        className={`h-6 w-6 ${active ? "fill-[var(--color-duo-gold)] text-[var(--color-duo-gold)]" : "fill-[var(--color-locked)] text-[var(--color-locked-icon)]"}`}
        aria-hidden="true"
      />
      <span className="text-lg font-extrabold text-[var(--color-text)]">{streak}</span>
    </div>
  );
}
