"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Trophy, User, Settings } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import type { ReactNode } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Learn", icon: BookOpen },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function NavShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <div className="mx-auto flex w-full max-w-5xl flex-1 gap-6 px-0 sm:px-4">
        <nav
          aria-label="Primary"
          className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-56 shrink-0 flex-col gap-1 py-6 sm:flex"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`focus-ring flex items-center gap-3 rounded-xl px-4 py-3 font-bold transition-colors ${
                  active
                    ? "bg-[var(--color-duo-blue)]/10 text-[var(--color-duo-blue)]"
                    : "text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)]"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 pb-20 sm:pb-6">{children}</main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t-2 border-[var(--color-border)] bg-[var(--color-surface)] sm:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`focus-ring flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${
                active ? "text-[var(--color-duo-blue)]" : "text-[var(--color-text-muted)]"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
