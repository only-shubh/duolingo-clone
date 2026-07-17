"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { Skeleton } from "@/components/primitives/Skeleton";
import { useToast } from "@/components/primitives/Toast";
import { api, ApiError } from "@/lib/api";
import type { LeaderboardEntry } from "@/lib/types";

const RANK_COLORS: Record<number, string> = {
  1: "var(--color-duo-gold)",
  2: "#c0c0c0",
  3: "#cd7f32",
};

export function LeaderboardScreen() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const { showToast } = useToast();

  const load = () => {
    api
      .getLeaderboard("weekly")
      .then((r) => setEntries(r.entries))
      .catch((e) => showToast(e instanceof ApiError ? e.message : "Failed to load leaderboard", "error", load));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-4 flex items-center gap-2">
        <Trophy className="h-7 w-7 text-[var(--color-duo-gold)]" aria-hidden="true" />
        <h1 className="text-2xl font-extrabold">Weekly Leaderboard</h1>
      </div>

      {!entries && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      )}

      {entries && entries.length === 0 && (
        <p className="text-center text-[var(--color-text-muted)]">
          No activity yet this week — be the first to earn XP!
        </p>
      )}

      {entries && entries.length > 0 && (
        <ol className="flex flex-col gap-2">
          {entries.map((e) => (
            <li
              key={e.user_id}
              className={`flex items-center gap-4 rounded-2xl px-4 py-3 ${
                e.is_current_user
                  ? "border-2 border-[var(--color-duo-blue)] bg-[var(--color-duo-blue)]/10"
                  : "bg-[var(--color-surface)]"
              }`}
            >
              <span
                className="w-6 text-center text-lg font-extrabold"
                style={{ color: RANK_COLORS[e.rank] ?? "var(--color-text-muted)" }}
              >
                {e.rank}
              </span>
              <span className="flex-1 font-bold">
                {e.display_name}
                {e.is_current_user && <span className="ml-2 text-xs text-[var(--color-duo-blue)]">(you)</span>}
              </span>
              <span className="font-extrabold text-[var(--color-duo-gold)]">{e.xp} XP</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
