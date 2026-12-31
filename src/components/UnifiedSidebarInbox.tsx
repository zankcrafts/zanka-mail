"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  Globe,
  Lock,
  Pencil,
  QrCode,
  RefreshCw,
  Shuffle,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { getInitials, type InboxFilter } from "./TeduhInbox";
import {
  extractOtp,
  parseEmailInput,
  sanitizeUsername,
  type EmailMessage,
} from "@/lib/mail-utils";

interface UnifiedSidebarInboxProps {
  username: string;
  domain: string;
  domains: string[];
  loadingDomains: boolean;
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
  { id: "all", label: "all" },
  { id: "otp", label: "otp" },
  { id: "recent", label: "latest" },
];

const IDE_AVATAR_TONES = [
  "bg-ide-purple/18 text-ide-purple ring-1 ring-ide-purple/30",
  "bg-ide-cyan/15 text-ide-cyan ring-1 ring-ide-cyan/30",
  "bg-ide-amber/15 text-ide-amber ring-1 ring-ide-amber/30",
  "bg-ide-green/15 text-ide-green ring-1 ring-ide-green/30",
];

function getIdeAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return IDE_AVATAR_TONES[Math.abs(hash) % IDE_AVATAR_TONES.length];
}

export function UnifiedSidebarInbox({
  username,
  domain,
  domains,
  loadingDomains,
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
    const parsed = parseEmailInput(pasted, customDomain, domains);
    setCustomInput(parsed.username);

    if (parsed.matchedDomain) {
      setCustomDomain(parsed.domain);
      onNotify(`@${parsed.domain}`, "info");
    }
  };

  const handleCustomChange = (value: string) => {
    if (value.includes("@")) {
      const parsed = parseEmailInput(value, customDomain, domains);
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
      onNotify("Min. 3 karakter", "info");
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
    <aside className="glass-panel flex min-h-0 flex-1 flex-col lg:h-full lg:w-[410px] lg:flex-none lg:border-r lg:border-white/10">
      {/* Active Email Block (Liquid Glass Card) */}
      <div className="shrink-0 border-b border-white/10 p-4">
        <div ref={qrRef} className="relative">
          <div className="ide-gradient-border">
            <div className="ide-email-card p-4">
            {/* Syntax Header */}
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span>
                <span className="text-ide-purple">const</span>{" "}
                <span className="text-ide-fg">inbox</span>{" "}
                <span className="text-ide-comment">=</span>
              </span>
              <span className="text-[10.5px] text-ide-comment">
                {`// active`}
              </span>
            </div>

            {/* Full-width single-line Cyan email */}
            <div className="mt-1.5 min-w-0">
              {ready ? (
                <button
                  type="button"
                  onClick={onCopy}
                  title={email}
                  className="neon-text-cyan block w-full cursor-pointer truncate text-left font-mono text-[14px] font-semibold tracking-tight text-ide-cyan transition-opacity hover:opacity-85"
                >
                  &ldquo;{username}
                  <span className="text-ide-purple">@{domain}</span>&rdquo;
                </button>
              ) : (
                <div className="h-5 w-52 animate-pulse rounded bg-ide-elevated" />
              )}
            </div>

            {/* Domain Dropdown + QR + Copy */}
            <div className="mt-3 flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Globe className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-ide-cyan" />
                <select
                  value={domain}
                  disabled={!ready || loadingDomains}
                  aria-label="Pilih domain"
                  onChange={(e) => onChangeDomain(e.target.value)}
                  className="h-8 w-full cursor-pointer appearance-none rounded-lg border border-ide-border bg-ide-bg pl-8 pr-7 font-mono text-[11.5px] font-medium text-ide-fg transition-colors hover:border-ide-cyan/50 focus:border-ide-cyan focus:outline-none disabled:cursor-wait disabled:opacity-60"
                >
                  {loadingDomains ? (
                    <option value={domain} className="bg-ide-panel text-ide-comment">
                      memuat domain...
                    </option>
                  ) : (
                    domains.map((d) => (
                      <option
                        key={d}
                        value={d}
                        className="bg-ide-panel text-ide-fg"
                      >
                        @{d}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-ide-comment" />
              </div>

              <button
                type="button"
                onClick={() => setShowQr((prev) => !prev)}
                disabled={!ready}
                title="QR Code"
                aria-label="QR Code"
                className="ide-btn-glow inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-ide-border bg-ide-bg text-ide-purple transition-all hover:border-ide-purple/60 hover:bg-ide-elevated disabled:opacity-50"
              >
                <QrCode className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onCopy}
                disabled={!ready}
                title="Salin Email"
                aria-label="Salin Email"
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-mono text-[11px] font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  copied
                    ? "animate-copy-pop bg-ide-green text-ide-bg shadow-[0_0_20px_-4px_rgba(158,206,106,0.75)]"
                    : "border border-ide-green/50 bg-ide-green/18 text-ide-green hover:bg-ide-green/28 hover:shadow-[0_0_18px_-5px_rgba(158,206,106,0.55)]"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>COPIED</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>COPY</span>
                  </>
                )}
              </button>
            </div>
          </div>
          </div>

          {/* Mini QR Code Popover */}
          {showQr && (
            <div className="animate-modal-in absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-xl border border-ide-border bg-ide-elevated p-4 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.75)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-ide-purple">
                  qr.encode(email)
                </span>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  aria-label="Tutup QR"
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-ide-comment hover:bg-ide-bg hover:text-ide-pink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex justify-center rounded-lg border border-ide-border bg-white p-3">
                <QRCodeSVG
                  value={`mailto:${email}`}
                  size={152}
                  level="M"
                  fgColor="#1a1b26"
                  bgColor="#FFFFFF"
                />
              </div>
              <p className="mt-2.5 truncate text-center font-mono text-[10.5px] text-ide-cyan">
                {email}
              </p>
            </div>
          )}
        </div>

        {/* Compact IDE Command Pills */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono">
          <button
            type="button"
            onClick={onRandomize}
            disabled={!ready}
            title="Generate random email"
            className="ide-btn-glow inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ide-border bg-ide-bg text-[11px] font-medium text-ide-purple transition-all hover:border-ide-purple/55 hover:bg-ide-elevated disabled:opacity-50"
          >
            <Shuffle className="h-3 w-3" />
            <span>random()</span>
          </button>

          <button
            type="button"
            onClick={toggleCustom}
            disabled={!ready}
            aria-expanded={showCustom}
            title="Custom username (smart paste)"
            className={`ide-btn-glow inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-[11px] font-medium transition-all disabled:opacity-50 ${
              showCustom
                ? "border-ide-cyan/60 bg-ide-cyan/18 text-ide-cyan"
                : "border-ide-border bg-ide-bg text-ide-cyan hover:border-ide-cyan/55 hover:bg-ide-elevated"
            }`}
          >
            <Pencil className="h-3 w-3" />
            <span>custom()</span>
          </button>

          <button
            type="button"
            onClick={toggleHistory}
            aria-expanded={showHistory}
            title="Riwayat sesi"
            className={`ide-btn-glow inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-[11px] font-medium transition-all ${
              showHistory
                ? "border-ide-amber/60 bg-ide-amber/18 text-ide-amber"
                : "border-ide-border bg-ide-bg text-ide-amber hover:border-ide-amber/55 hover:bg-ide-elevated"
            }`}
          >
            <Clock className="h-3 w-3" />
            <span>history</span>
            <span className="rounded bg-ide-elevated px-1 text-[10px] text-ide-fg">
              {history.length}
            </span>
          </button>
        </div>

        {/* Inline Custom Username Form */}
        {showCustom && (
          <form
            onSubmit={handleSubmit}
            className="mt-2.5 space-y-2 rounded-xl border border-ide-cyan/30 bg-ide-bg p-2.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customInput}
                onChange={(e) => handleCustomChange(e.target.value)}
                onPaste={handleSmartPaste}
                placeholder="username / paste email"
                autoFocus
                className="h-8 min-w-0 flex-1 rounded-lg border border-ide-border bg-ide-panel px-2.5 font-mono text-[11.5px] text-ide-cyan placeholder:text-ide-comment focus:border-ide-cyan focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                aria-label="Tutup"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ide-comment hover:bg-ide-elevated hover:text-ide-pink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                disabled={loadingDomains}
                aria-label="Domain custom"
                className="h-8 min-w-0 flex-1 cursor-pointer rounded-lg border border-ide-border bg-ide-panel px-2 font-mono text-[11px] text-ide-fg focus:border-ide-cyan focus:outline-none disabled:opacity-60"
              >
                {domains.map((d) => (
                  <option key={d} value={d}>
                    @{d}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-8 cursor-pointer rounded-lg bg-ide-purple px-3 font-mono text-[11px] font-semibold text-ide-bg transition-opacity hover:opacity-90"
              >
                Apply
              </button>
            </div>
          </form>
        )}

        {/* Collapsible Session History */}
        {showHistory && (
          <div className="mt-2.5 rounded-xl border border-ide-border bg-ide-bg p-2.5">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="font-mono text-[10.5px] font-semibold text-ide-amber">
                {`// session_history`}
              </span>
              {history.length > 1 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10.5px] text-ide-pink hover:bg-ide-pink/15"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                  <span>clear</span>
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
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left font-mono text-[11.5px] transition-colors ${
                        isActive
                          ? "border-l-2 border-ide-cyan bg-ide-elevated font-semibold text-ide-cyan"
                          : "text-ide-comment hover:bg-ide-panel hover:text-ide-fg"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{item}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Unified Liquid Glass Inbox Log Section */}
      <div className="flex min-h-0 flex-1 flex-col bg-white/[0.015]">
        {/* Inbox Header */}
        <div className="shrink-0 border-b border-white/10 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Terminal className="h-3.5 w-3.5 text-ide-purple" />
              <span className="font-semibold text-ide-green">GET</span>
              <span className="text-ide-fg">/emails</span>
              <span className="rounded bg-ide-elevated px-1.5 py-0.5 text-[10.5px] font-semibold text-ide-purple">
                {totalCount}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {totalCount > 0 && (
                <button
                  type="button"
                  onClick={onClearInbox}
                  title="Clear inbox"
                  aria-label="Clear inbox"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ide-pink/80 transition-colors hover:bg-ide-pink/15 hover:text-ide-pink"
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
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-ide-border bg-ide-panel text-ide-cyan transition-colors hover:border-ide-cyan/50 hover:bg-ide-elevated disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 font-mono">
              {FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onFilterChange(item.id)}
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                      active
                        ? "bg-ide-purple/20 text-ide-purple ring-1 ring-ide-purple/40"
                        : "text-ide-comment hover:bg-ide-elevated hover:text-ide-fg"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span
              className="inline-flex items-center gap-1.5 font-mono text-[10px] text-ide-green"
              title="Supabase Realtime INSERT"
            >
              <span
                className="inline-flex h-2.5 items-center gap-[2px]"
                aria-hidden="true"
              >
                <span className="animate-wave-1 h-full w-[1.5px] rounded-full bg-ide-green" />
                <span className="animate-wave-2 h-full w-[1.5px] rounded-full bg-ide-green" />
                <span className="animate-wave-3 h-full w-[1.5px] rounded-full bg-ide-green" />
                <span className="animate-wave-4 h-full w-[1.5px] rounded-full bg-ide-green" />
              </span>
              <span>realtime</span>
            </span>
          </div>
        </div>

        {/* Scrollable Log List */}
        <div className="flex-1 overflow-y-auto pb-6 lg:pb-0">
          {loadingInbox ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-10 text-center font-mono lg:h-full">
              <RefreshCw className="h-4 w-4 animate-spin text-ide-purple" />
              <p className="text-xs text-ide-comment">
                {`// Fetching packets from Supabase...`}
              </p>
            </div>
          ) : totalCount === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center px-6 py-10 text-center font-mono lg:h-full">
              <p className="max-w-[260px] text-xs leading-relaxed text-ide-comment">
                {`// 0 emails received. Waiting for incoming packets...`}
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 px-6 py-10 text-center font-mono lg:h-full">
              <p className="text-xs text-ide-comment">
                {`// 0 matches for filter "${filter}"`}
              </p>
              <button
                type="button"
                onClick={() => onFilterChange("all")}
                className="cursor-pointer rounded-md border border-ide-border bg-ide-panel px-2.5 py-1 text-[11px] text-ide-cyan hover:border-ide-cyan/50"
              >
                reset_filter()
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-ide-border/80">
              {messages.map((msg) => {
                const otp = extractOtp(`${msg.subject}\n${msg.body}`);
                const isSelected = msg.id === selectedId;
                const avatarTone = getIdeAvatarTone(msg.fromName);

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
                      className={`relative flex cursor-pointer items-start gap-3 border-l-2 px-3.5 py-3 transition-all ${
                        isSelected
                          ? "border-l-ide-cyan bg-white/[0.075] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "border-l-transparent hover:bg-white/[0.04]"
                      }`}
                    >
                      {/* Green Unread Dot */}
                      <span
                        className={`mt-3.5 h-2 w-2 shrink-0 rounded-full ${
                          msg.unread
                            ? "bg-ide-green shadow-[0_0_8px_#9ece6a]"
                            : "bg-transparent"
                        }`}
                      />

                      {/* Syntax Initial Avatar */}
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${avatarTone}`}
                      >
                        {getInitials(msg.fromName)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`truncate font-mono text-[12px] ${
                              msg.unread
                                ? "font-bold text-ide-amber"
                                : "font-medium text-ide-amber/85"
                            }`}
                          >
                            {msg.fromName}
                          </span>
                          <span className="shrink-0 font-mono text-[10.5px] text-ide-amber/70">
                            {msg.receivedAt}
                          </span>
                        </div>

                        <p
                          className={`mt-0.5 truncate text-[12.5px] ${
                            isSelected
                              ? "font-medium text-ide-fg"
                              : "text-ide-fg/85"
                          }`}
                        >
                          {msg.subject}
                        </p>

                        {otp && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={(e) => handleOtpClick(otp, msg.id, e)}
                              title="Click to copy OTP"
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ide-green/40 bg-ide-green/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-ide-green transition-colors hover:bg-ide-green/22"
                            >
                              {copiedOtpId === msg.id ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Lock className="h-3 w-3" />
                              )}
                              <span>OTP:</span>
                              <span className="tracking-wider">{otp}</span>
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
