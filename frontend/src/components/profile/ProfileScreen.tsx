"use client";

import { useEffect, useState } from "react";
import { Flame, Zap, BookOpen, Trophy } from "lucide-react";
import { Mascot } from "@/components/primitives/Mascot";
import { Skeleton } from "@/components/primitives/Skeleton";
import { useToast } from "@/components/primitives/Toast";
import { useUser } from "@/hooks/useUser";
import { api, ApiError } from "@/lib/api";
import { getAchievementIcon } from "@/lib/icons";
import type { AchievementPublic, UserStats } from "@/lib/types";

export function ProfileScreen() {
  const { user, loading: userLoading } = useUser();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [achievements, setAchievements] = useState<AchievementPublic[] | null>(null);
  const { showToast } = useToast();

  const load = () => {
    Promise.all([api.getMyStats(), api.getAchievements()])
      .then(([s, a]) => {
        setStats(s);
        setAchievements(a);
      })
      .catch((e) => {
        showToast(e instanceof ApiError ? e.message : "Failed to load profile", "error", load);
      });
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
      <div className="flex items-center gap-4 rounded-2xl bg-[var(--color-surface)] p-6 shadow-sm">
        <Mascot className="h-20 w-20 shrink-0" />
        {userLoading || !user ? (
          <Skeleton className="h-8 w-40" />
        ) : (
          <div>
            <h1 className="text-2xl font-extrabold">{user.display_name}</h1>
            <p className="text-[var(--color-text-muted)]">@{user.username}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard icon={<Zap className="h-6 w-6 text-[var(--color-duo-gold)]" aria-hidden="true" />} label="Total XP" value={stats?.total_xp} />
        <StatCard icon={<Flame className="h-6 w-6 text-[var(--color-duo-gold)]" aria-hidden="true" />} label="Streak" value={stats?.current_streak} />
        <StatCard icon={<BookOpen className="h-6 w-6 text-[var(--color-duo-blue)]" aria-hidden="true" />} label="Lessons" value={stats?.lessons_completed} />
        <StatCard icon={<Trophy className="h-6 w-6 text-[var(--color-duo-purple)]" aria-hidden="true" />} label="Skills" value={stats?.skills_completed} />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-extrabold">Achievements</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {!achievements &&
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          {achievements?.map((a) => {
            const Icon = getAchievementIcon(a.icon_slug);
            return (
              <div
                key={a.id}
                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-4 text-center ${
                  a.earned
                    ? "border-[var(--color-duo-gold)] bg-[var(--color-duo-gold)]/10"
                    : "border-[var(--color-border)] opacity-50"
                }`}
              >
                <Icon
                  className={`h-8 w-8 ${a.earned ? "text-[var(--color-duo-gold)]" : "text-[var(--color-text-muted)]"}`}
                  aria-hidden="true"
                />
                <p className="text-sm font-bold">{a.title}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{a.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value?: number }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--color-surface)] py-4 shadow-sm">
      {icon}
      {value === undefined ? <Skeleton className="h-6 w-10" /> : <span className="text-xl font-extrabold">{value}</span>}
      <span className="text-xs font-bold uppercase text-[var(--color-text-muted)]">{label}</span>
    </div>
  );
}
