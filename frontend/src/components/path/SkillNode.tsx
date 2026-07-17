"use client";

import { CrownProgress } from "@/components/primitives/CrownProgress";
import { getSkillIcon, Lock } from "@/lib/icons";
import type { SkillNode as SkillNodeType } from "@/lib/types";

const THEME_COLORS: Record<string, string> = {
  green: "var(--color-duo-green)",
  blue: "var(--color-duo-blue)",
  gold: "var(--color-duo-gold)",
};

interface SkillNodeProps {
  skill: SkillNodeType;
  colorTheme: string;
  offset: number;
  isCurrent: boolean;
  onSelect: (skill: SkillNodeType) => void;
}

export function SkillNode({ skill, colorTheme, offset, isCurrent, onSelect }: SkillNodeProps) {
  const Icon = getSkillIcon(skill.icon_slug);
  const locked = skill.status === "locked";
  const activeColor = THEME_COLORS[colorTheme] ?? THEME_COLORS.green;

  return (
    <div
      className="flex flex-col items-center"
      style={{ transform: `translateX(${offset}px)` }}
    >
      {isCurrent && (
        <div className="animate-pulse-scale mb-1 rounded-full bg-[var(--color-duo-gold)] px-3 py-1 text-xs font-extrabold uppercase text-[#4a3300] shadow">
          Start
        </div>
      )}
      <button
        onClick={() => onSelect(skill)}
        disabled={locked}
        aria-label={`${skill.title} — ${skill.status}, ${skill.crowns} of ${skill.lesson_count} crowns`}
        className="focus-ring group relative disabled:cursor-not-allowed"
      >
        <CrownProgress crowns={skill.crowns} totalLessons={skill.lesson_count} size={84} ringColor={activeColor}>
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full shadow-[0_5px_0_0_rgba(0,0,0,0.15)] transition-transform group-active:translate-y-1 group-active:shadow-none"
            style={{
              backgroundColor: locked ? "var(--color-locked)" : activeColor,
            }}
          >
            {locked ? (
              <Lock className="h-7 w-7 text-[var(--color-locked-icon)]" aria-hidden="true" />
            ) : (
              // getSkillIcon resolves from a static, module-level map — always the same
              // component reference for a given slug, so this lookup is render-safe.
              // eslint-disable-next-line react-hooks/static-components
              <Icon className="h-8 w-8 text-white" aria-hidden="true" />
            )}
          </div>
        </CrownProgress>
      </button>
      <p className="mt-1 max-w-[90px] text-center text-sm font-bold text-[var(--color-text)]">
        {skill.title}
      </p>
    </div>
  );
}
