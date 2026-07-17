"use client";

import { useEffect, useState } from "react";
import { Sun, Moon, Monitor } from "lucide-react";

type ThemeChoice = "light" | "dark" | "system";

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeChoice>("system");

  useEffect(() => {
    // localStorage is only available client-side; reading it post-hydration
    // (rather than in a lazy useState initializer) avoids an SSR/client mismatch.
    const stored = localStorage.getItem("theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored === "dark" || stored === "light") setTheme(stored);
  }, []);

  const applyTheme = (choice: ThemeChoice) => {
    setTheme(choice);
    if (choice === "system") {
      localStorage.removeItem("theme");
      document.documentElement.removeAttribute("data-theme");
    } else {
      localStorage.setItem("theme", choice);
      document.documentElement.setAttribute("data-theme", choice);
    }
  };

  return (
    <div role="radiogroup" aria-label="Theme" className="flex gap-2">
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            role="radio"
            aria-checked={active}
            onClick={() => applyTheme(value)}
            className={`focus-ring flex flex-1 flex-col items-center gap-1 rounded-xl border-2 px-3 py-3 font-bold transition-colors ${
              active
                ? "border-[var(--color-duo-blue)] bg-[var(--color-duo-blue)]/10 text-[var(--color-duo-blue)]"
                : "border-[var(--color-border)] text-[var(--color-text-muted)]"
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
