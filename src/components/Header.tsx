"use client";

import Link from "next/link";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar/90 backdrop-blur-md">
      <div className="mx-auto flex h-13 max-w-3xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-accent transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-foreground">
              Zanka
            </span>
            <span className="rounded border border-accent/25 bg-accent-soft px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-accent">
              Mail
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "light" ? "Dark Mode" : "Light Mode"}
          aria-label={theme === "light" ? "Dark Mode" : "Light Mode"}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-sidebar-border bg-reader text-accent transition-colors hover:bg-accent-soft"
        >
          {theme === "light" ? (
            <Moon className="h-3.5 w-3.5" />
          ) : (
            <Sun className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
}
