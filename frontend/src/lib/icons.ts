import {
  Hand,
  Utensils,
  PawPrint,
  Users,
  Plane,
  Palette,
  Zap,
  HelpCircle,
  BookOpen,
  Lock,
  Footprints,
  Flame,
  Star,
  Award,
  Trophy,
  type LucideIcon,
} from "lucide-react";

// Maps Skill.icon_slug (seeded server-side) to a lucide-react component.
export const SKILL_ICONS: Record<string, LucideIcon> = {
  hand: Hand,
  utensils: Utensils,
  "paw-print": PawPrint,
  users: Users,
  plane: Plane,
  palette: Palette,
  zap: Zap,
  "help-circle": HelpCircle,
};

// Maps Achievement.icon_slug (seeded server-side) to a lucide-react component.
export const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  flame: Flame,
  star: Star,
  award: Award,
  trophy: Trophy,
};

export function getSkillIcon(slug: string): LucideIcon {
  return SKILL_ICONS[slug] ?? BookOpen;
}

export function getAchievementIcon(slug: string): LucideIcon {
  return ACHIEVEMENT_ICONS[slug] ?? Award;
}

export { Lock };
