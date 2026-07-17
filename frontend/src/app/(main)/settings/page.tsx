import { ThemeToggle } from "@/components/settings/ThemeToggle";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-extrabold">Settings</h1>

      <section className="mb-6 rounded-2xl bg-[var(--color-surface)] p-5">
        <h2 className="mb-3 font-bold">Appearance</h2>
        <ThemeToggle />
      </section>

      <section className="rounded-2xl bg-[var(--color-surface)] p-5 text-[var(--color-text-muted)]">
        <h2 className="mb-2 font-bold text-[var(--color-text)]">Account</h2>
        <p className="text-sm">
          This demo uses a single learner account with no login flow — account settings,
          notifications, and course switching are not implemented. See the README
          &quot;Assumptions&quot; section for details.
        </p>
      </section>
    </div>
  );
}
