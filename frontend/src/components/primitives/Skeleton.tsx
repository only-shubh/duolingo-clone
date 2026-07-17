export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[var(--color-border)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function PathSkeleton() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-8 px-4 py-8">
      <Skeleton className="h-20 w-full rounded-2xl" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-20 rounded-full" />
      ))}
    </div>
  );
}

export function LessonSkeleton() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-8">
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-8 w-2/3" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
