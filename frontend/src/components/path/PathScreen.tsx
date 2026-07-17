"use client";

import { useEffect, useState } from "react";
import { UnitBanner } from "./UnitBanner";
import { SkillNode } from "./SkillNode";
import { SkillStartModal } from "./SkillStartModal";
import { PathSkeleton } from "@/components/primitives/Skeleton";
import { useToast } from "@/components/primitives/Toast";
import { api, ApiError } from "@/lib/api";
import type { PathResponse, SkillNode as SkillNodeType } from "@/lib/types";

// Repeating zig-zag offsets, in px, applied to successive skill nodes down the path.
const OFFSET_PATTERN = [0, 60, 96, 60, 0, -60, -96, -60];

export function PathScreen() {
  const [path, setPath] = useState<PathResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<{ skill: SkillNodeType; colorTheme: string } | null>(
    null
  );
  const { showToast } = useToast();

  const load = () => {
    setError(null);
    api
      .getPath()
      .then(setPath)
      .catch((e) => {
        const message = e instanceof ApiError ? e.message : "Failed to load your learning path";
        setError(message);
        showToast(message, "error", load);
      });
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !path) {
    return (
      <div className="p-8 text-center text-[var(--color-text-muted)]">
        Couldn&apos;t load your path. Check the toast above to retry.
      </div>
    );
  }

  if (!path) return <PathSkeleton />;

  const allSkills = path.units.flatMap((u) => u.skills.map((s) => ({ ...s, colorTheme: u.color_theme })));
  const currentSkill = allSkills.find((s) => s.status === "available" && s.crowns < s.lesson_count);
  const offsetBySkillId = new Map(
    allSkills.map((s, i) => [s.id, OFFSET_PATTERN[i % OFFSET_PATTERN.length]])
  );

  return (
    <div className="mx-auto flex max-w-md flex-col gap-10 py-6">
      {path.units.length === 0 && (
        <p className="px-4 text-center text-[var(--color-text-muted)]">
          No units yet — check back soon.
        </p>
      )}
      {path.units.map((unit) => (
        <div key={unit.id} className="flex flex-col items-center gap-8">
          <UnitBanner title={unit.title} description={unit.description} colorTheme={unit.color_theme} />
          {unit.skills.length === 0 && (
            <p className="text-sm text-[var(--color-text-muted)]">No skills in this unit yet.</p>
          )}
          {unit.skills.map((skill) => {
            const offset = offsetBySkillId.get(skill.id) ?? 0;
            return (
              <SkillNode
                key={skill.id}
                skill={skill}
                colorTheme={unit.color_theme}
                offset={offset}
                isCurrent={currentSkill?.id === skill.id}
                onSelect={(s) => setSelectedSkill({ skill: s, colorTheme: unit.color_theme })}
              />
            );
          })}
        </div>
      ))}

      <SkillStartModal
        skill={selectedSkill?.skill ?? null}
        colorTheme={selectedSkill?.colorTheme ?? "green"}
        onClose={() => setSelectedSkill(null)}
      />
    </div>
  );
}
