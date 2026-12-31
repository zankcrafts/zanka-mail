"use client";

import { useState } from "react";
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

  if (!message) {
    return (
      <main
        aria-label="Baca email"
        className="glacier-dark-glass flex h-full flex-1 flex-col items-center justify-center rounded-3xl px-8 py-12 text-center"
      >
        <div className="animate-gentle-bob">
          <ZankaLogo size={92} showText={false} />
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-100">
          Siap menerima pesan
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">
          Pilih email di sebelah kiri untuk membaca isi pesan dan menyalin kode
          OTP.
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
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
    window.setTimeout(() => setCopiedOtp(false), 1600);
  };

  return (
    <main
      aria-label="Baca email"
      className="glacier-dark-glass flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl"
    >
      {/* Reader Header */}
      <div className="shrink-0 border-b border-sky-200/15 bg-slate-900/45 px-5 py-4 sm:px-7 sm:py-5">
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/15 lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Kotak Masuk</span>
          </button>
        )}

        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sm font-bold text-sky-200 ring-1 ring-sky-300/35">
              {getInitials(message.fromName)}
            </span>

            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold leading-snug tracking-tight text-slate-50 sm:text-xl">
                {message.subject}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  {message.fromName}
                </span>
                <span className="text-sky-300">{message.fromAddress}</span>
                <span>·</span>
                <span>{message.receivedAt}</span>
              </div>
              {activeEmail && (
                <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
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
              <div className="mr-1 inline-flex rounded-full border border-sky-200/15 bg-slate-950/50 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setViewMode("html")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                    showHtml
                      ? "bg-sky-500/25 text-sky-200"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  <Code2 className="h-3 w-3" />
                  <span>HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("text")}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                    !showHtml
                      ? "bg-sky-500/25 text-sky-200"
                      : "text-slate-400 hover:text-slate-100"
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
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-sky-200/15 bg-white/[0.06] text-slate-300 transition-colors hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-300"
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
                className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-sky-200/15 bg-white/[0.06] text-sky-300 transition-colors hover:bg-sky-400/15 lg:inline-flex"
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
          {/* OTP Spotlight Banner */}
          {otp && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-300/35 bg-sky-500/15 px-5 py-4 shadow-[0_0_28px_-10px_rgba(56,189,248,0.35)]">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/35">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-sky-300">
                    Kode OTP Terdeteksi
                  </p>
                  <p className="mt-0.5 font-mono text-3xl font-bold tracking-[0.2em] text-slate-50">
                    {otp}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOtp}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 px-5 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.28)] transition-all hover:brightness-110 active:scale-95"
              >
                {copiedOtp ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Email Content: White card for HTML, dark frosted card for plain text */}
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
            <div className="rounded-2xl border border-sky-200/10 bg-slate-950/40 p-4 text-slate-100 md:p-6">
              <div className="whitespace-pre-line text-[15px] leading-[1.85] text-slate-100">
                {message.body}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
