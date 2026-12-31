"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ZankaLogo } from "./ZankaLogo";

export function Header() {
  return (
    <header className="glacier-header sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-90"
        >
          <ZankaLogo className="h-9 w-9 shrink-0 drop-shadow-sm" />
          <span className="text-[18px] font-extrabold tracking-tight text-[#0f172a]">
            Zanka Mail
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-4 text-xs font-semibold text-sky-700 shadow-sm transition-all hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali</span>
        </Link>
      </div>
    </header>
  );
}
