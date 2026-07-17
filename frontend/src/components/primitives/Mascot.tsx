/**
 * Original, hand-built geometric mascot ("Lingo" the spark) — not a reproduction
 * of any third-party character. See README "Assets" section.
 */
export function Mascot({ className = "", mood = "happy" }: { className?: string; mood?: "happy" | "sad" }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Lingo the mascot">
      <ellipse cx="60" cy="108" rx="30" ry="6" fill="currentColor" opacity="0.08" />
      <circle cx="60" cy="60" r="46" fill="var(--color-duo-green)" />
      <path d="M30 40 L18 20 L40 32 Z" fill="var(--color-duo-green)" />
      <path d="M90 40 L102 20 L80 32 Z" fill="var(--color-duo-green)" />
      <circle cx="44" cy="58" r="9" fill="white" />
      <circle cx="76" cy="58" r="9" fill="white" />
      <circle cx="45" cy="59" r="4.5" fill="#3c3c3c" />
      <circle cx="77" cy="59" r="4.5" fill="#3c3c3c" />
      {mood === "happy" ? (
        <path
          d="M42 76 Q60 92 78 76"
          stroke="#3c3c3c"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d="M42 84 Q60 72 78 84"
          stroke="#3c3c3c"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      )}
      <circle cx="30" cy="70" r="6" fill="var(--color-duo-red)" opacity="0.5" />
      <circle cx="90" cy="70" r="6" fill="var(--color-duo-red)" opacity="0.5" />
    </svg>
  );
}
