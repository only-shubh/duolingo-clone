"use client";

import { Component, type ReactNode } from "react";
import { Mascot } from "@/components/primitives/Mascot";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Unhandled error in app tree:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
          <Mascot mood="sad" className="h-24 w-24" />
          <h1 className="text-2xl font-extrabold">Something went wrong</h1>
          <p className="text-[var(--color-text-muted)]">
            Give it another try — your progress up to your last completed lesson is saved.
          </p>
          <button
            onClick={() => window.location.assign("/")}
            className="focus-ring rounded-2xl bg-[var(--color-duo-green)] px-6 py-3 font-extrabold text-white shadow-[0_4px_0_0_var(--color-duo-green-dark)] active:translate-y-1 active:shadow-none"
          >
            Back to home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
