"use client";

import Link from "next/link";
import { ArrowLeft, FileCode2 } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-11 items-center justify-between border-b border-ide-border bg-ide-bg px-4">
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-ide-pink" />
          <span className="h-3 w-3 rounded-full bg-ide-amber" />
          <span className="h-3 w-3 rounded-full bg-ide-green" />
        </div>

        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 border-x border-ide-border border-t-2 border-t-ide-cyan bg-ide-panel px-3 font-mono text-xs font-semibold text-ide-fg transition-colors hover:text-ide-cyan"
        >
          <FileCode2 className="h-3.5 w-3.5 text-ide-purple" />
          <span>api-docs.md</span>
        </Link>
      </div>

      <Link
        href="/"
        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-ide-border bg-ide-panel px-2.5 font-mono text-[11px] font-medium text-ide-cyan transition-colors hover:border-ide-cyan/50 hover:bg-ide-elevated"
      >
        <ArrowLeft className="h-3 w-3" />
        <span>zanka-mail.tsx</span>
      </Link>
    </header>
  );
}
