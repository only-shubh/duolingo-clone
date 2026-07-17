"use client";

import { Heart } from "lucide-react";

interface HeartsDisplayProps {
  hearts: number;
  maxHearts: number;
  justLost?: boolean;
}

export function HeartsDisplay({ hearts, maxHearts, justLost }: HeartsDisplayProps) {
  return (
    <div
      className={`flex items-center gap-1 ${justLost ? "animate-shake" : ""}`}
      aria-label={`${hearts} of ${maxHearts} hearts remaining`}
    >
      <Heart
        className="h-6 w-6 fill-[var(--color-duo-red)] text-[var(--color-duo-red)]"
        aria-hidden="true"
      />
      <span className="text-lg font-extrabold text-[var(--color-text)]">{hearts}</span>
    </div>
  );
}
