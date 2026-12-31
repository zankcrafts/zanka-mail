"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  FileText,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { extractOtp, type EmailMessage } from "@/lib/mail-utils";
import { getInitials } from "./TeduhInbox";
import { ZankaLogo } from "./ZankaLogo";

interface TeduhReaderProps {
  message: EmailMessage | null;
  activeEmail?: string;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  onCopyOtp: (otp: string) => void;
  onCloseMobile?: () => void;
}

export function TeduhReader({
  message,
  activeEmail,
  expanded,
  onToggleExpand,
  onDelete,
  onCopyOtp,
  onCloseMobile,
}: TeduhReaderProps) {
  const [copiedOtp, setCopiedOtp] = useState(false);
  const [viewMode, setViewMode] = useState<"html" | "text">("html");
  const otpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (otpTimerRef.current) window.clearTimeout(otpTimerRef.current);
    };
  }, []);

  if (!message) {
    return (
      <main
        aria-label="Baca email"
        className="glacier-dark-glass flex h-full flex-1 flex-col items-center justify-center rounded-3xl px-8 py-12 text-center"
      >
        <div className="animate-gentle-bob overflow-visible">
          <ZankaLogo size={92} showText={false} />
        </div>

        <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-50">
          Siap menerima pesan
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400/80">
          Pilih email di sebelah kiri untuk membaca isi pesan dan menyalin kode
          OTP.
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span>Aktif &amp; Realtime</span>
        </span>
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
    if (otpTimerRef.current) window.clearTimeout(otpTimerRef.current);
    otpTimerRef.current = window.setTimeout(() => setCopiedOtp(false), 1500);
  };

  return (
    <main
      aria-label="Baca email"
      className="glacier-dark-glass flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl"
    >
      {/* Reader Header */}
      <div className="shrink-0 border-b border-white/[0.06] bg-white/[0.02] px-5 py-4 sm:px-7 sm:py-5">
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08] lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Kotak Masuk</span>
          </button>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-sm font-semibold text-slate-100 ring-1 ring-white/[0.1]">
              {getInitials(message.fromName)}
            </span>

            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-semibold leading-snug tracking-tight text-slate-50 sm:text-xl">
                {message.subject}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400/80">
                <span className="font-semibold text-slate-200">
                  {message.fromName}
                </span>
                <span className="text-slate-400/80">{message.fromAddress}</span>
                <span>·</span>
                <span className="tabular-nums">{message.receivedAt}</span>
              </div>
              {activeEmail && (
                <p className="mt-0.5 truncate text-[11.5px] text-slate-400/80">
                  Ke:{" "}
                  <span className="font-medium text-slate-200">
                    {activeEmail}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {hasHtml && (
              <div className="mr-1 inline-flex rounded-xl border border-white/[0.08] bg-white/[0.03] p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setViewMode("html")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[10px] px-2.5 py-1 transition-colors ${
                    showHtml
                      ? "bg-white/[0.10] text-slate-50"
                      : "text-slate-400/80 hover:text-slate-200"
                  }`}
                >
                  <Code2 className="h-3 w-3" />
                  <span>HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("text")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-[10px] px-2.5 py-1 transition-colors ${
                    !showHtml
                      ? "bg-white/[0.10] text-slate-50"
                      : "text-slate-400/80 hover:text-slate-200"
                  }`}
                >
                  <FileText className="h-3 w-3" />
                  <span>Teks</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onDelete(message.id)}
              title="Hapus pesan"
              aria-label="Hapus pesan"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 transition-colors hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                title={expanded ? "Perkecil tampilan" : "Perluas tampilan"}
                aria-label={
                  expanded ? "Perkecil tampilan" : "Perluas tampilan"
                }
                className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 transition-colors hover:bg-white/[0.08] lg:inline-flex"
              >
                {expanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
        <div className="mx-auto max-w-3xl">
          {/* One-Click OTP Banner Capsule */}
          {otp && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-5 py-3.5">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-400/80">
                    Kode OTP terdeteksi
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums tracking-[0.2em] text-sky-200 sm:text-2xl">
                    {otp}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOtp}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.08] px-4 text-xs font-semibold text-slate-50 transition-colors hover:bg-white/[0.14] active:scale-[0.98]"
              >
                {copiedOtp ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-300" />
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Email Content: White card for HTML, clean subtle dark card for plain text */}
          {showHtml && message.bodyHtml ? (
            <div className="overflow-hidden rounded-2xl bg-white/95 text-slate-900 shadow-inner">
              <iframe
                title={message.subject}
                srcDoc={message.bodyHtml}
                sandbox=""
                className="min-h-[420px] w-full border-0 bg-white"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 text-slate-200 md:p-6">
              <div className="whitespace-pre-line text-[15px] leading-[1.85] text-slate-200">
                {message.body}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
