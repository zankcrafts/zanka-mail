"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ZankaLogo } from "./ZankaLogo";

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-ide-border bg-ide-bg/90 px-4 backdrop-blur-md">
      <Link
        href="/"
        className="inline-flex items-center gap-2 transition-opacity hover:opacity-90"
      >
        <ZankaLogo className="h-7 w-7 shrink-0" />
        <span className="inline-flex items-center font-mono text-[14px] font-bold tracking-[0.08em] text-ide-fg">
          <span>ZANKA</span>
          <span className="mx-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
          <span className="bg-gradient-to-r from-sky-400 to-purple-400 bg-clip-text text-transparent">
            MAIL
          </span>
        </span>
      </Link>

      <Link
        href="/"
        className="ide-btn-glow inline-flex h-7 items-center gap-1.5 rounded-md border border-ide-border bg-ide-panel px-2.5 font-mono text-[11px] font-medium text-ide-cyan transition-all hover:border-ide-cyan/50 hover:bg-ide-elevated"
      >
        <ArrowLeft className="h-3 w-3" />
        <span>Inbox</span>
      </Link>
    </header>
  );
}
