"use client";

import { useUser } from "@/hooks/useUser";
import { HeartsDisplay } from "@/components/primitives/HeartsDisplay";
import { XPBadge, GemBadge } from "@/components/primitives/XPBadge";
import { StreakFlame } from "@/components/primitives/StreakFlame";
import { Skeleton } from "@/components/primitives/Skeleton";
import { Mascot } from "@/components/primitives/Mascot";

export function TopBar() {
  const { user, loading } = useUser();

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-2">
          <Mascot className="h-8 w-8" />
          <span className="hidden text-lg font-extrabold text-[var(--color-duo-green)] sm:inline">
            Lingorama
          </span>
        </div>

        {loading || !user ? (
          <div className="flex gap-4">
            <Skeleton className="h-6 w-12" />
            <Skeleton className="h-6 w-12" />
            <Skeleton className="h-6 w-12" />
          </div>
        ) : (
          <div className="flex items-center gap-4 sm:gap-6">
            <StreakFlame streak={user.current_streak} />
            <XPBadge xp={user.total_xp} />
            <GemBadge gems={user.gems} />
            <HeartsDisplay hearts={user.hearts} maxHearts={user.max_hearts} />
          </div>
        )}
      </div>
    </header>
  );
}
