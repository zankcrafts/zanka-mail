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
      className="animate-toast-in pointer-events-none fixed bottom-10 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-lg border border-ide-border bg-ide-elevated px-3.5 py-2 font-mono text-xs font-medium text-ide-fg shadow-[0_14px_32px_-10px_rgba(0,0,0,0.75)]"
    >
      {isSuccess ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ide-green" />
      ) : (
        <Info className="h-3.5 w-3.5 shrink-0 text-ide-amber" />
      )}
      <span className="truncate">{toast.message}</span>
    </div>
  );
}
