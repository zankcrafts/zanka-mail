"use client";

import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  FileText,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { extractOtp, type EmailMessage } from "@/lib/mail-utils";
import { getInitials } from "./TeduhInbox";
import { ZankaLogo } from "./ZankaLogo";

interface TeduhReaderProps {
  message: EmailMessage | null;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  onCopyOtp: (otp: string) => void;
  onCloseMobile?: () => void;
}

export function TeduhReader({
  message,
  expanded,
  onToggleExpand,
  onDelete,
  onCopyOtp,
  onCloseMobile,
}: TeduhReaderProps) {
  const [copiedOtp, setCopiedOtp] = useState(false);
  const [viewMode, setViewMode] = useState<"html" | "text">("html");

  if (!message) {
    return (
      <main
        aria-label="Email Reader"
        className="ide-reader-atmosphere flex h-full flex-1 flex-col items-center justify-center px-6 text-center"
      >
        <div className="glass-surface flex flex-col items-center rounded-3xl border border-white/10 px-10 py-9">
          <div className="animate-soft-float relative">
            <div className="pointer-events-none absolute -inset-7 rounded-full bg-gradient-to-tr from-cyan-400/28 via-purple-500/22 to-pink-500/18 blur-2xl" />
            <ZankaLogo className="relative h-20 w-20 drop-shadow-[0_0_24px_rgba(56,189,248,0.4)]" />
          </div>

          <p className="mt-5 text-sm font-semibold tracking-wide text-ide-fg">
            Ready to receive packets
          </p>
          <p className="mt-1.5 font-mono text-xs text-ide-comment">
            {`// Select an email on the left to inspect its payload`}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1 font-mono text-[11px] text-ide-comment backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-ide-green shadow-[0_0_10px_#34d399]" />
            <span>
              stream: <span className="text-ide-cyan">public.emails</span>
            </span>
          </div>
        </div>
      </main>
    );
  }

  const otp = extractOtp(`${message.subject}\n${message.body}`);
  const hasHtml = Boolean(message.bodyHtml);
  const showHtml = hasHtml && viewMode === "html";

  const handleCopyOtp = () => {
    if (!otp) return;
    onCopyOtp(otp);
    setCopiedOtp(true);
    window.setTimeout(() => setCopiedOtp(false), 1600);
  };

  return (
    <main
      aria-label="Email Reader"
      className="ide-reader-atmosphere flex h-full min-w-0 flex-1 flex-col"
    >
      {/* Reader Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-white/[0.02] px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ide-purple/18 font-mono text-xs font-bold text-ide-purple ring-1 ring-ide-purple/30">
            {getInitials(message.fromName)}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold leading-snug tracking-tight text-ide-fg sm:text-lg">
              {message.subject}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11.5px]">
              <span className="font-semibold text-ide-amber">
                {message.fromName}
              </span>
              <span className="text-ide-cyan">&lt;{message.fromAddress}&gt;</span>
              <span className="text-ide-comment">·</span>
              <span className="text-ide-amber/80">{message.receivedAt}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasHtml && (
            <div className="mr-1 inline-flex rounded-lg border border-ide-border bg-ide-bg p-0.5 font-mono text-[10.5px]">
              <button
                type="button"
                onClick={() => setViewMode("html")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                  showHtml
                    ? "bg-ide-purple/20 text-ide-purple"
                    : "text-ide-comment hover:text-ide-fg"
                }`}
              >
                <Code2 className="h-3 w-3" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("text")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                  !showHtml
                    ? "bg-ide-purple/20 text-ide-purple"
                    : "text-ide-comment hover:text-ide-fg"
                }`}
              >
                <FileText className="h-3 w-3" />
                <span>TEXT</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onDelete(message.id)}
            title="Hapus"
            aria-label="Hapus"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ide-border bg-ide-bg text-ide-pink/85 transition-colors hover:border-ide-pink/50 hover:bg-ide-pink/15 hover:text-ide-pink"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={expanded ? "Keluar layar penuh" : "Penuh"}
              aria-label={expanded ? "Keluar layar penuh" : "Penuh"}
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ide-border bg-ide-bg text-ide-purple transition-colors hover:border-ide-purple/50 hover:bg-ide-elevated lg:inline-flex"
            >
              {expanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              title="Tutup"
              aria-label="Tutup"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-ide-border bg-ide-bg text-ide-comment transition-colors hover:text-ide-pink lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
        <div className="mx-auto max-w-3xl">
          {/* OTP Spotlight Banner */}
          {otp && (
            <div className="ide-otp-banner mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-ide-green/35 px-5 py-4">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ide-green/15 text-ide-green ring-1 ring-ide-green/30">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ide-green">
                    OTP_DETECTED
                  </p>
                  <p className="mt-0.5 font-mono text-3xl font-bold tracking-[0.22em] text-ide-cyan">
                    {otp}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOtp}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-ide-green px-4 font-mono text-xs font-bold text-ide-bg transition-opacity hover:opacity-90 active:scale-95"
              >
                {copiedOtp ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>COPY_OTP</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* HTML (sandboxed) or Plain Text Body */}
          {showHtml && message.bodyHtml ? (
            <div className="overflow-hidden rounded-xl border border-ide-border bg-white">
              <iframe
                title={message.subject}
                srcDoc={message.bodyHtml}
                sandbox=""
                className="min-h-[420px] w-full border-0 bg-white"
              />
            </div>
          ) : (
            <div className="glass-surface rounded-2xl border border-white/10 p-5 sm:p-6">
              <div className="whitespace-pre-line font-sans text-[14.5px] leading-[1.85] text-ide-fg">
                {message.body}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
