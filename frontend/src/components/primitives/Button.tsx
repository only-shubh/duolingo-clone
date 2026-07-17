"use client";

import { type ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-[var(--color-duo-green)] text-white shadow-[0_4px_0_0_var(--color-duo-green-dark)] active:shadow-none disabled:bg-[var(--color-locked)] disabled:text-[var(--color-locked-icon)] disabled:shadow-none",
  secondary:
    "bg-[var(--color-surface)] text-[var(--color-duo-blue)] border-2 border-[var(--color-border)] shadow-[0_4px_0_0_var(--color-border)] active:shadow-none",
  danger:
    "bg-[var(--color-duo-red)] text-white shadow-[0_4px_0_0_var(--color-duo-red-dark)] active:shadow-none",
  ghost: "bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", fullWidth, className = "", disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled}
      className={`focus-ring select-none rounded-2xl px-6 py-3.5 text-base font-extrabold uppercase tracking-wide transition-transform active:translate-y-1 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    />
  );
});
