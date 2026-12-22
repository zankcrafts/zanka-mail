"use client";

import { CheckCircle2, Info } from "lucide-react";

export interface ToastState {
  message: string;
  tone?: "success" | "info";
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;

  const isSuccess = toast.tone !== "info";

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in pointer-events-none fixed bottom-18 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-inbox-border bg-surface-elevated px-4 py-2 text-xs font-semibold text-foreground shadow-[0_12px_28px_-10px_rgba(43,91,132,0.28)] lg:bottom-5"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
      ) : (
        <Info className="h-3.5 w-3.5 shrink-0 text-accent" />
      )}
      <span className="truncate">{toast.message}</span>
    </div>
  );
}
