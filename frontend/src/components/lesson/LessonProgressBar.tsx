interface LessonProgressBarProps {
  total: number;
  completed: number;
}

export function LessonProgressBar({ total, completed }: LessonProgressBarProps) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Lesson progress"
      className="flex gap-1.5"
    >
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-3 flex-1 rounded-full transition-colors duration-300"
          style={{
            backgroundColor: i < completed ? "var(--color-duo-green)" : "var(--color-locked)",
          }}
        />
      ))}
    </div>
  );
}
