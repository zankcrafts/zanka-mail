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
      className="animate-toast-in pointer-events-none fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-sky-200/20 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-100 shadow-[0_14px_34px_-10px_rgba(2,132,199,0.35)] backdrop-blur-xl"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      ) : (
        <Info className="h-4 w-4 shrink-0 text-sky-400" />
      )}
      <span className="truncate">{toast.message}</span>
    </div>
  );
}
