"use client";

import { useState } from "react";
import { Check, Lock, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { extractOtp, type EmailMessage } from "@/lib/mail-utils";

export type InboxFilter = "all" | "otp" | "recent";

interface TeduhInboxProps {
  messages: EmailMessage[];
  totalCount: number;
  selectedId: string | null;
  filter: InboxFilter;
  refreshing: boolean;
  onFilterChange: (filter: InboxFilter) => void;
  onSelectMessage: (id: string) => void;
  onRefresh: () => void;
  onClearInbox: () => void;
  onRestoreDummy: () => void;
  onCopyOtp: (otp: string) => void;
}

const AVATAR_TONES = [
  "bg-[#DCE8F4] text-[#2B5B84] dark:bg-[#1A314A] dark:text-[#93C5FD]",
  "bg-[#E0EEF0] text-[#246670] dark:bg-[#18343B] dark:text-[#7DD3E8]",
  "bg-[#F9EFD7] text-[#B45E06] dark:bg-[#362B14] dark:text-[#FCD34D]",
  "bg-[#E6E8F6] text-[#454D8E] dark:bg-[#232642] dark:text-[#B4BCF5]",
];

export function getAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const FILTERS: { id: InboxFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "otp", label: "OTP" },
  { id: "recent", label: "Terbaru" },
];

export function TeduhInbox({
  messages,
  totalCount,
  selectedId,
  filter,
  refreshing,
  onFilterChange,
  onSelectMessage,
  onRefresh,
  onClearInbox,
  onRestoreDummy,
  onCopyOtp,
}: TeduhInboxProps) {
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);

  const handleOtpClick = (
    otp: string,
    id: string,
    event: React.MouseEvent
  ) => {
    event.stopPropagation();
    onCopyOtp(otp);
    setCopiedOtpId(id);
    window.setTimeout(() => {
      setCopiedOtpId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <section
      aria-label="Kotak Masuk"
      className="flex h-full w-full flex-col bg-inbox lg:w-[350px] lg:shrink-0 lg:border-r lg:border-inbox-border"
    >
      {/* Header */}
      <div className="shrink-0 border-b border-inbox-border px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-bold tracking-tight text-foreground">
              Kotak Masuk
            </h2>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
              {totalCount}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {totalCount > 0 && (
              <button
                type="button"
                onClick={onClearInbox}
                title="Kosongkan"
                aria-label="Kosongkan"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh"
              aria-label="Refresh"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-inbox-border bg-reader text-accent transition-colors hover:bg-accent-soft disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                strokeWidth={2}
              />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-3 flex items-center gap-1.5">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onFilterChange(item.id)}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
                  active
                    ? "bg-accent text-accent-fg shadow-sm"
                    : "bg-reader/80 text-text-muted hover:bg-accent-soft hover:text-accent"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {totalCount === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm font-medium text-text-muted">Inbox kosong</p>
            <button
              type="button"
              onClick={onRestoreDummy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-fg transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Muat Contoh</span>
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-xs font-medium text-text-muted">
              Tidak ada pesan di filter ini
            </p>
            <button
              type="button"
              onClick={() => onFilterChange("all")}
              className="cursor-pointer rounded-full border border-inbox-border bg-reader px-3 py-1 text-xs font-medium text-accent hover:bg-accent-soft"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-inbox-border">
            {messages.map((msg) => {
              const otp = extractOtp(`${msg.subject}\n${msg.body}`);
              const isSelected = msg.id === selectedId;
              const avatarTone = getAvatarTone(msg.fromName);

              return (
                <li key={msg.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectMessage(msg.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectMessage(msg.id);
                      }
                    }}
                    className={`relative flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors ${
                      isSelected
                        ? "bg-accent-soft/75"
                        : "hover:bg-accent-soft/35"
                    }`}
                  >
                    {/* Unread Glow Dot */}
                    <span
                      className={`mt-4 h-2 w-2 shrink-0 rounded-full transition-opacity ${
                        msg.unread
                          ? "bg-accent shadow-[0_0_8px_currentColor]"
                          : "bg-transparent"
                      }`}
                    />

                    {/* Pastel Initial Avatar */}
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone}`}
                    >
                      {getInitials(msg.fromName)}
                    </span>

                    {/* Message Meta */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`truncate text-[13px] ${
                            msg.unread
                              ? "font-bold text-foreground"
                              : "font-semibold text-foreground/90"
                          }`}
                        >
                          {msg.fromName}
                        </span>
                        <span className="shrink-0 text-[11px] font-medium text-text-muted">
                          {msg.receivedAt}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-[12.5px] text-text-muted">
                        {msg.subject}
                      </p>

                      {otp && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={(e) => handleOtpClick(otp, msg.id, e)}
                            title="Salin OTP"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-border bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-accent transition-transform hover:scale-[1.02] active:scale-95"
                          >
                            {copiedOtpId === msg.id ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Lock className="h-3 w-3" />
                            )}
                            <span>OTP:</span>
                            <span className="font-mono tracking-wider">
                              {otp}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
