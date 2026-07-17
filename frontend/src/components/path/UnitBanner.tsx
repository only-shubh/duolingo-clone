const THEME_COLORS: Record<string, string> = {
  green: "var(--color-duo-green)",
  blue: "var(--color-duo-blue)",
  gold: "var(--color-duo-gold)",
};

export function UnitBanner({
  title,
  description,
  colorTheme,
}: {
  title: string;
  description: string;
  colorTheme: string;
}) {
  const color = THEME_COLORS[colorTheme] ?? THEME_COLORS.green;
  return (
    <div
      className="mx-4 flex items-center justify-between rounded-2xl px-5 py-4 text-white shadow-md sm:mx-0"
      style={{ backgroundColor: color }}
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-wide opacity-90">Unit</p>
        <h2 className="text-xl font-extrabold">{title}</h2>
        <p className="text-sm opacity-90">{description}</p>
      </div>
    </div>
  );
}
