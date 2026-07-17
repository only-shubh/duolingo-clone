import { Crown } from "lucide-react";
import { ProgressRing } from "./ProgressRing";

interface CrownProgressProps {
  crowns: number;
  totalLessons: number;
  size?: number;
  ringColor?: string;
  children: React.ReactNode;
}

export function CrownProgress({ crowns, totalLessons, size, ringColor, children }: CrownProgressProps) {
  const progress = totalLessons > 0 ? crowns / totalLessons : 0;
  return (
    <ProgressRing progress={progress} size={size} color={ringColor}>
      {children}
      {crowns > 0 && (
        <Crown
          className="absolute -top-1 right-0 h-5 w-5 fill-[var(--color-duo-gold)] text-[var(--color-duo-gold)] drop-shadow"
          aria-hidden="true"
        />
      )}
    </ProgressRing>
  );
}
