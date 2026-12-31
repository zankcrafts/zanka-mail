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
        className="glacier-glass flex h-full flex-1 flex-col items-center justify-center rounded-3xl px-8 py-12 text-center"
      >
        <div className="animate-gentle-bob">
          <ZankaLogo size={88} showText={false} className="opacity-95" />
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight text-slate-900">
          Siap menerima pesan
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
          Pilih email di sebelah kiri untuk membaca isi pesan dan menyalin kode
          OTP.
        </p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/80 px-4 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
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
      className="glacier-glass flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl"
    >
      {/* Reader Header */}
      <div className="shrink-0 border-b border-sky-100/90 bg-white/55 px-5 py-4 sm:px-7 sm:py-5">
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="mb-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-sm hover:bg-white lg:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Kotak Masuk</span>
          </button>
        )}

        <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-sky-200 text-sm font-bold text-sky-700 ring-2 ring-white">
            {getInitials(message.fromName)}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold leading-snug tracking-tight text-slate-900 sm:text-xl">
              {message.subject}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">
                {message.fromName}
              </span>
              <span className="text-sky-600">{message.fromAddress}</span>
              <span>·</span>
              <span>{message.receivedAt}</span>
            </div>
            {activeEmail && (
              <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                Ke: <span className="font-medium text-slate-700">{activeEmail}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {hasHtml && (
            <div className="mr-1 inline-flex rounded-full border border-sky-100 bg-white/80 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setViewMode("html")}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
                  showHtml
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-500 hover:text-sky-700"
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
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-slate-500 hover:text-sky-700"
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
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/80 text-slate-500 shadow-sm transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={expanded ? "Perkecil tampilan" : "Perluas tampilan"}
              aria-label={expanded ? "Perkecil tampilan" : "Perluas tampilan"}
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/80 text-sky-600 shadow-sm transition-colors hover:bg-white lg:inline-flex"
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
          {/* Ocean Blue OTP Spotlight Banner */}
          {otp && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50/95 via-white/90 to-cyan-50/90 px-5 py-4 shadow-md shadow-sky-200/40">
              <div className="flex items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0284c7] text-white shadow-sm shadow-sky-300/70">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-sky-700">
                    Kode OTP Terdeteksi
                  </p>
                  <p className="mt-0.5 font-mono text-3xl font-bold tracking-[0.2em] text-slate-900">
                    {otp}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOtp}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#0284c7] px-5 text-xs font-bold text-white shadow-md shadow-sky-300/60 transition-all hover:bg-sky-700 active:scale-95"
              >
                {copiedOtp ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Tersalin</span>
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

          {/* Email Content */}
          {showHtml && message.bodyHtml ? (
            <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
              <iframe
                title={message.subject}
                srcDoc={message.bodyHtml}
                sandbox=""
                className="min-h-[420px] w-full border-0 bg-white"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-white/90 bg-white/90 p-5 shadow-sm sm:p-7">
              <div className="whitespace-pre-line text-[15px] leading-[1.85] text-slate-700">
                {message.body}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
