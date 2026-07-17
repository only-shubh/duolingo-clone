"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, XCircle, RotateCw, Flame, Award } from "lucide-react";

export type ToastVariant = "success" | "error" | "streak" | "achievement";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  retry?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, retry?: () => void) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const ICONS: Record<ToastVariant, ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />,
  error: <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />,
  streak: <Flame className="h-5 w-5 shrink-0" aria-hidden="true" />,
  achievement: <Award className="h-5 w-5 shrink-0" aria-hidden="true" />,
};

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  success: "bg-[var(--color-duo-green)] text-white",
  error: "bg-[var(--color-duo-red)] text-white",
  streak: "bg-[var(--color-duo-gold)] text-[#4a3300]",
  achievement: "bg-[var(--color-duo-purple)] text-white",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success", retry?: () => void) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, message, variant, retry }]);
      if (!retry) {
        setTimeout(() => dismiss(id), 4000);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`animate-pop-in pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-3 font-bold shadow-lg ${VARIANT_CLASSES[t.variant]}`}
          >
            {ICONS[t.variant]}
            <span>{t.message}</span>
            {t.retry && (
              <button
                onClick={() => {
                  t.retry?.();
                  dismiss(t.id);
                }}
                className="focus-ring ml-2 flex items-center gap-1 rounded-full bg-black/15 px-3 py-1 text-sm"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            )}
            <button
              onClick={() => dismiss(t.id)}
              className="focus-ring ml-1 text-lg leading-none opacity-80 hover:opacity-100"
              aria-label="Dismiss"
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
