"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ZankaLogo } from "./ZankaLogo";

export function Header() {
  return (
    <header className="glacier-dark-header sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center transition-opacity hover:opacity-90"
        >
          <ZankaLogo size={34} />
        </Link>

        <Link
          href="/"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.08]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-300" />
          <span>Kembali</span>
        </Link>
      </div>
    </header>
  );
}
