import { Gem, Zap } from "lucide-react";

export function XPBadge({ xp }: { xp: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${xp} experience points`}>
      <Zap className="h-6 w-6 fill-[var(--color-duo-gold)] text-[var(--color-duo-gold)]" aria-hidden="true" />
      <span className="text-lg font-extrabold text-[var(--color-text)]">{xp}</span>
    </div>
  );
}

export function GemBadge({ gems }: { gems: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${gems} gems`}>
      <Gem className="h-6 w-6 fill-[var(--color-duo-blue)] text-[var(--color-duo-blue)]" aria-hidden="true" />
      <span className="text-lg font-extrabold text-[var(--color-text)]">{gems}</span>
    </div>
  );
}
