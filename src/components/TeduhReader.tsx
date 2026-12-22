"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { extractOtp, type EmailMessage } from "@/lib/mail-utils";
import { getAvatarTone, getInitials } from "./TeduhInbox";

interface TeduhReaderProps {
  message: EmailMessage | null;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  onCopyOtp: (otp: string) => void;
  onCloseMobile?: () => void;
}

function DoveOnBranchIllustration() {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      className="h-36 w-52 text-accent/45"
      aria-hidden="true"
    >
      {/* Gentle shaded branch */}
      <path
        d="M22 104C62 96 112 94 198 102"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M66 96C58 84 48 80 38 78"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Soft leaves */}
      <path
        d="M38 78C40 68 50 66 56 72C50 78 44 80 38 78Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M156 97C162 85 174 82 182 86C175 94 166 98 156 97Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M140 96C136 88 128 84 122 86"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Minimalist dove silhouette */}
      <path
        d="M96 94C90 88 86 78 90 66C93 58 99 54 106 54C112 54 115 58 117 62L126 60L119 67C121 75 117 85 108 91L128 96L104 94"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M94 74C100 68 108 68 113 73"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="109" cy="60" r="1.3" fill="currentColor" />
      {/* Tiny letter envelope */}
      <path
        d="M126 61H140V71H126V61Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M126 61L133 66.5L140 61"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle floating sparkle */}
      <circle cx="72" cy="52" r="1.5" fill="currentColor" opacity="0.5" />
      <circle cx="154" cy="54" r="1.2" fill="currentColor" opacity="0.45" />
    </svg>
  );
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

  if (!message) {
    return (
      <main
        aria-label="Baca Email"
        className="flex h-full flex-1 flex-col items-center justify-center bg-reader px-6 text-center"
      >
        <DoveOnBranchIllustration />
        <p className="mt-2 text-sm font-medium text-text-muted">
          Pilih email untuk membaca
        </p>
      </main>
    );
  }

  const otp = extractOtp(`${message.subject}\n${message.body}`);
  const avatarTone = getAvatarTone(message.fromName);

  const handleCopyOtp = () => {
    if (!otp) return;
    onCopyOtp(otp);
    setCopiedOtp(true);
    window.setTimeout(() => setCopiedOtp(false), 1600);
  };

  return (
    <main
      aria-label="Baca Email"
      className="flex h-full min-w-0 flex-1 flex-col bg-reader"
    >
      {/* Reader Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-inbox-border px-5 py-5 sm:px-8">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${avatarTone}`}
          >
            {getInitials(message.fromName)}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">
              {message.subject}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-muted">
              <span className="font-semibold text-foreground/90">
                {message.fromName}
              </span>
              <span className="font-mono text-[11.5px]">
                {message.fromAddress}
              </span>
              <span>·</span>
              <span>{message.receivedAt}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onDelete(message.id)}
            title="Hapus"
            aria-label="Hapus"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-inbox-border bg-inbox/60 text-text-muted transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {onToggleExpand && (
            <button
              type="button"
              onClick={onToggleExpand}
              title={expanded ? "Keluar layar penuh" : "Penuh"}
              aria-label={expanded ? "Keluar layar penuh" : "Penuh"}
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-inbox-border bg-inbox/60 text-text-muted transition-colors hover:bg-accent-soft hover:text-accent lg:inline-flex"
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
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-inbox-border bg-inbox/60 text-text-muted transition-colors hover:bg-accent-soft hover:text-accent lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Reading Area */}
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-9 sm:py-8">
        <div className="mx-auto max-w-2xl">
          {/* OTP Spotlight Banner */}
          {otp && (
            <div className="teduh-otp-banner mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-border/80 px-5 py-4 shadow-[0_8px_24px_-16px_rgba(217,119,6,0.28)]">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber-accent ring-1 ring-amber-border/60">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-amber-accent">
                    Kode Verifikasi Anda
                  </p>
                  <p className="mt-0.5 font-mono text-3xl font-semibold tracking-[0.22em] text-foreground">
                    {otp}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyOtp}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-accent px-5 text-xs font-semibold text-accent-fg shadow-sm transition-transform hover:opacity-92 active:scale-95"
              >
                {copiedOtp ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Salin OTP</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Message Body */}
          <div className="whitespace-pre-line text-[15px] leading-[1.85] text-foreground/90">
            {message.body}
          </div>
        </div>
      </div>
    </main>
  );
}
