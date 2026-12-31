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
      className="animate-toast-in pointer-events-none fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.1] bg-slate-900/85 px-4 py-2 text-xs font-semibold text-slate-100 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12),0_14px_34px_-10px_rgba(2,8,23,0.6)] backdrop-blur-xl motion-reduce:animate-none"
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
