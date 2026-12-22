"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  ChevronDown,
  Clock,
  Code2,
  Copy,
  Globe,
  Lock,
  MailOpen,
  Moon,
  Pencil,
  QrCode,
  RefreshCw,
  Shuffle,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { getAvatarTone, getInitials, type InboxFilter } from "./TeduhInbox";
import {
  AVAILABLE_DOMAINS,
  extractOtp,
  parseEmailInput,
  sanitizeUsername,
  type EmailMessage,
} from "@/lib/mail-utils";

interface UnifiedSidebarInboxProps {
  username: string;
  domain: string;
  email: string;
  history: string[];
  copied: boolean;
  ready: boolean;
  messages: EmailMessage[];
  totalCount: number;
  loadingInbox: boolean;
  selectedId: string | null;
  filter: InboxFilter;
  refreshing: boolean;
  onCopy: () => void;
  onRandomize: () => void;
  onChangeDomain: (domain: string) => void;
  onApplyCustom: (username: string, domain: string) => void;
  onSelectHistory: (address: string) => void;
  onClearHistory: () => void;
  onFilterChange: (filter: InboxFilter) => void;
  onSelectMessage: (id: string) => void;
  onRefresh: () => void;
  onClearInbox: () => void;
  onCopyOtp: (otp: string) => void;
  onNotify: (message: string, tone?: "success" | "info") => void;
}

const FILTERS: { id: InboxFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "otp", label: "OTP" },
  { id: "recent", label: "Terbaru" },
];

function BrandLogo() {
  return (
    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2b5b84] to-[#1a3a57] text-white shadow-[0_4px_12px_-3px_rgba(43,91,132,0.55)] ring-1 ring-white/15 dark:from-[#60a5fa] dark:to-[#2563eb] dark:text-[#081321] dark:shadow-[0_4px_14px_-3px_rgba(96,165,250,0.45)]">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4.5 w-4.5"
        aria-hidden="true"
      >
        <path
          d="M6.25 7H17.75L7.5 17H17.75"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17.75" cy="7" r="1.4" fill="currentColor" opacity="0.6" />
      </svg>
    </span>
  );
}

export function UnifiedSidebarInbox({
  username,
  domain,
  email,
  history,
  copied,
  ready,
  messages,
  totalCount,
  loadingInbox,
  selectedId,
  filter,
  refreshing,
  onCopy,
  onRandomize,
  onChangeDomain,
  onApplyCustom,
  onSelectHistory,
  onClearHistory,
  onFilterChange,
  onSelectMessage,
  onRefresh,
  onClearInbox,
  onCopyOtp,
  onNotify,
}: UnifiedSidebarInboxProps) {
  const { theme, toggleTheme } = useTheme();
  const [showCustom, setShowCustom] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [customDomain, setCustomDomain] = useState(domain);
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showQr) return;
    const handleOutside = (event: MouseEvent) => {
      if (qrRef.current && !qrRef.current.contains(event.target as Node)) {
        setShowQr(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowQr(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showQr]);

  const toggleCustom = () => {
    if (showCustom) {
      setShowCustom(false);
      return;
    }
    setCustomInput(username);
    setCustomDomain(domain);
    setShowHistory(false);
    setShowCustom(true);
  };

  const toggleHistory = () => {
    setShowCustom(false);
    setShowHistory((prev) => !prev);
  };

  const handleSmartPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!pasted.includes("@")) return;

    event.preventDefault();
    const parsed = parseEmailInput(pasted, customDomain);
    setCustomInput(parsed.username);

    if (parsed.matchedDomain) {
      setCustomDomain(parsed.domain);
      onNotify(`@${parsed.domain}`, "info");
    }
  };

  const handleCustomChange = (value: string) => {
    if (value.includes("@")) {
      const parsed = parseEmailInput(value, customDomain);
      setCustomInput(parsed.username);
      if (parsed.matchedDomain) {
        setCustomDomain(parsed.domain);
      }
      return;
    }
    setCustomInput(value);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = sanitizeUsername(customInput);
    if (cleaned.length < 3) {
      onNotify("Minimal 3 karakter", "info");
      return;
    }
    onApplyCustom(cleaned, customDomain);
    setShowCustom(false);
  };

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
    <aside className="flex h-full w-full flex-col bg-sidebar lg:w-[400px] lg:shrink-0 lg:border-r lg:border-sidebar-border">
      {/* Top Bar: ZANKA MAIL + Live + API Docs + Theme */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
        >
          <BrandLogo />
          <span className="flex items-center gap-1.5">
            <span className="text-[17px] font-extrabold uppercase tracking-[0.06em] text-foreground">
              Zanka
            </span>
            <span className="rounded-md border border-accent/25 bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
              Mail
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-400">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75 dark:bg-red-400" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.85)] dark:bg-red-400" />
            </span>
            <span>Live</span>
          </span>

          <Link
            href="/api-docs"
            title="API Docs"
            aria-label="API Docs"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sidebar-border bg-reader/80 text-accent transition-colors hover:bg-reader"
          >
            <Code2 className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "light" ? "Dark Mode" : "Light Mode"}
            aria-label={theme === "light" ? "Dark Mode" : "Light Mode"}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-sidebar-border bg-reader/80 text-accent transition-colors hover:bg-reader"
          >
            {theme === "light" ? (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.9} />
            ) : (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.9} />
            )}
          </button>
        </div>
      </div>

      {/* Email Generator Section (Always visible right above Inbox) */}
      <div className="shrink-0 px-3.5 pb-3.5">
        <div ref={qrRef} className="relative">
          <div className="teduh-email-card rounded-2xl p-3.5 text-white">
            {/* Full-width single-line email */}
            <div className="min-w-0">
              {ready ? (
                <p
                  title={email}
                  className="truncate font-mono text-[14px] font-medium leading-snug tracking-tight text-white"
                >
                  {username}
                  <span className="text-sky-200/95">@{domain}</span>
                </p>
              ) : (
                <div className="h-5 w-52 animate-pulse rounded bg-white/20" />
              )}
            </div>

            {/* Domain Dropdown + QR + Copy */}
            <div className="mt-3 flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Globe className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-sky-200/95" />
                <select
                  value={domain}
                  disabled={!ready}
                  aria-label="Pilih domain"
                  onChange={(e) => onChangeDomain(e.target.value)}
                  className="h-8 w-full cursor-pointer appearance-none rounded-full border border-white/18 bg-white/12 pl-8 pr-7 font-mono text-[11.5px] font-medium text-white transition-colors hover:bg-white/18 focus:border-white/35 focus:outline-none disabled:opacity-50"
                >
                  {AVAILABLE_DOMAINS.map((d) => (
                    <option
                      key={d}
                      value={d}
                      className="bg-[#1f4464] text-white"
                    >
                      @{d}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-sky-200/95" />
              </div>

              <button
                type="button"
                onClick={() => setShowQr((prev) => !prev)}
                disabled={!ready}
                title="QR Code"
                aria-label="QR Code"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-white/12 text-white/95 transition-colors hover:bg-white/22 disabled:opacity-50"
              >
                <QrCode className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onCopy}
                disabled={!ready}
                title="Salin Email"
                aria-label="Salin Email"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/18 bg-white/18 text-white transition-colors hover:bg-white/28 disabled:opacity-50"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-sky-200" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Mini QR Code Popover */}
          {showQr && (
            <div className="animate-modal-in absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-2xl border border-sidebar-border bg-reader p-4 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.28)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  QR Email
                </span>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  aria-label="Tutup QR"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex justify-center rounded-xl border border-[#DCE4EC] bg-white p-3">
                <QRCodeSVG
                  value={`mailto:${email}`}
                  size={152}
                  level="M"
                  fgColor="#2B5B84"
                  bgColor="#FFFFFF"
                />
              </div>
              <p className="mt-2.5 truncate text-center font-mono text-[10.5px] text-text-muted">
                {email}
              </p>
            </div>
          )}
        </div>

        {/* Compact Action Row */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            disabled={!ready}
            title="Acak"
            className="inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-sidebar-border bg-reader text-xs font-medium text-accent transition-colors hover:bg-accent-soft disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Acak</span>
          </button>

          <button
            type="button"
            onClick={toggleCustom}
            disabled={!ready}
            aria-expanded={showCustom}
            title="Custom username"
            className={`inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-medium transition-colors disabled:opacity-50 ${
              showCustom
                ? "border-accent/40 bg-accent text-accent-fg"
                : "border-sidebar-border bg-reader text-accent hover:bg-accent-soft"
            }`}
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Custom</span>
          </button>

          <button
            type="button"
            onClick={toggleHistory}
            aria-expanded={showHistory}
            title="Riwayat sesi"
            className={`inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-medium transition-colors ${
              showHistory
                ? "border-accent/40 bg-accent text-accent-fg"
                : "border-sidebar-border bg-reader text-accent hover:bg-accent-soft"
            }`}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Riwayat</span>
            <span
              className={`rounded-full px-1.5 font-mono text-[10px] font-semibold leading-4 ${
                showHistory
                  ? "bg-white/20 text-accent-fg"
                  : "bg-accent-soft text-accent"
              }`}
            >
              {history.length}
            </span>
          </button>
        </div>

        {/* Inline Custom Username Form */}
        {showCustom && (
          <form
            onSubmit={handleSubmit}
            className="mt-2.5 space-y-2 rounded-2xl border border-sidebar-border bg-reader p-2.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                onPaste={handleSmartPaste}
                placeholder="username / paste email"
                autoFocus
                className="h-8 min-w-0 flex-1 rounded-xl border border-sidebar-border bg-inbox px-2.5 font-mono text-[11.5px] text-foreground placeholder:font-sans placeholder:text-text-muted/75 focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                aria-label="Tutup"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-muted hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                aria-label="Domain custom"
                className="h-8 min-w-0 flex-1 cursor-pointer rounded-xl border border-sidebar-border bg-inbox px-2 font-mono text-[11px] text-foreground focus:border-accent focus:outline-none"
              >
                {AVAILABLE_DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    @{d}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-8 cursor-pointer rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg transition-opacity hover:opacity-90"
              >
                Pakai
              </button>
            </div>
          </form>
        )}

        {/* Collapsible Session History */}
        {showHistory && (
          <div className="mt-2.5 rounded-2xl border border-sidebar-border bg-reader p-2.5">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-text-muted">
                Riwayat Sesi
              </span>
              {history.length > 1 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium text-text-muted hover:bg-surface-muted hover:text-foreground"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            <ul className="max-h-36 space-y-1 overflow-y-auto">
              {history.map((item) => {
                const isActive = item === email;
                return (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectHistory(item);
                        setShowHistory(false);
                      }}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-mono text-[11.5px] transition-colors ${
                        isActive
                          ? "bg-accent-soft font-semibold text-accent"
                          : "text-text-muted hover:bg-surface-muted hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          isActive ? "bg-accent" : "bg-text-muted/35"
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate">{item}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Unified Inbox Section */}
      <div className="flex min-h-0 flex-1 flex-col border-t border-sidebar-border bg-inbox">
        {/* Inbox Header + Filters */}
        <div className="shrink-0 border-b border-inbox-border px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[14px] font-bold tracking-tight text-foreground">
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
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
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
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-inbox-border bg-reader text-accent transition-colors hover:bg-accent-soft disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                  strokeWidth={2}
                />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onFilterChange(item.id)}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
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

            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-medium text-text-muted"
              title="Sinkronisasi Realtime"
            >
              <span
                className="inline-flex h-2.5 items-center gap-[2px]"
                aria-hidden="true"
              >
                <span className="animate-wave-1 h-full w-[1.5px] rounded-full bg-accent" />
                <span className="animate-wave-2 h-full w-[1.5px] rounded-full bg-accent" />
                <span className="animate-wave-3 h-full w-[1.5px] rounded-full bg-accent" />
                <span className="animate-wave-4 h-full w-[1.5px] rounded-full bg-accent" />
              </span>
              <span>Realtime</span>
            </span>
          </div>
        </div>

        {/* Scrollable Inbox List */}
        <div className="flex-1 overflow-y-auto">
          {loadingInbox ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
              <RefreshCw className="h-5 w-5 animate-spin text-accent/70" />
              <p className="text-xs font-medium text-text-muted">
                Memuat kotak masuk...
              </p>
            </div>
          ) : totalCount === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent/75">
                <MailOpen className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <p className="text-sm font-semibold text-foreground">
                Belum ada email masuk
              </p>
              <p className="max-w-[220px] text-xs leading-relaxed text-text-muted">
                Email baru yang dikirim ke alamat ini akan tampil otomatis.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 py-10 text-center">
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
                        className={`mt-3.5 h-2 w-2 shrink-0 rounded-full transition-opacity ${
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
      </div>
    </aside>
  );
}
