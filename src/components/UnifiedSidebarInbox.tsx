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
  MailOpen,
  Pencil,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Shuffle,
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
  generating?: boolean;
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

const DARK_ICE_AVATARS = [
  "bg-sky-500/20 text-sky-200 ring-1 ring-sky-300/30",
  "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-300/30",
  "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-300/30",
  "bg-teal-500/20 text-teal-200 ring-1 ring-teal-300/30",
];

function getDarkIceAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return DARK_ICE_AVATARS[Math.abs(hash) % DARK_ICE_AVATARS.length];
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
  generating = false,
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
  const otpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (otpTimerRef.current) window.clearTimeout(otpTimerRef.current);
    };
  }, []);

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
      onNotify(`Domain @${parsed.domain} dipilih`, "info");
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
      onNotify("Nama pengguna minimal 3 karakter", "info");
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
    if (otpTimerRef.current) window.clearTimeout(otpTimerRef.current);
    otpTimerRef.current = window.setTimeout(() => {
      setCopiedOtpId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <section className="flex w-full flex-col gap-4 lg:h-full lg:w-[430px] lg:shrink-0">
      {/* Active Email Dark Frosted Glass Card */}
      <div ref={qrRef} className="relative shrink-0">
        <div className="glacier-dark-glass rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400/80">
              Alamat Aktif
            </span>
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              disabled={!ready}
              title="Tampilkan kode QR"
              aria-label="Tampilkan kode QR"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>

          {/* Active Email Display (Layer 3 — no backdrop-blur) */}
          <button
            type="button"
            onClick={onCopy}
            disabled={!ready}
            title="Klik untuk menyalin alamat email"
            className="mt-2.5 block w-full cursor-pointer rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-left transition-colors hover:border-white/[0.12] hover:bg-white/[0.06] active:scale-[0.995] disabled:opacity-60"
          >
            {ready ? (
              <span className="block break-all text-[16px] font-semibold leading-snug tracking-tight text-slate-50 sm:text-[17px]">
                <span>{username}</span>
                <span className="text-slate-300">@{domain}</span>
              </span>
            ) : (
              <span className="glacier-skeleton block h-6 w-52 rounded-xl" />
            )}
          </button>

          {/* Domain Selector */}
          <div className="relative mt-2.5">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400/80" />
            <select
              value={domain}
              disabled={!ready || loadingDomains}
              aria-label="Pilih domain email"
              onChange={(e) => onChangeDomain(e.target.value)}
              className="h-10 w-full cursor-pointer appearance-none rounded-xl border border-white/[0.08] bg-white/[0.04] pl-10 pr-9 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.08] focus:border-white/[0.2] focus:outline-none disabled:cursor-wait disabled:opacity-60"
            >
              {loadingDomains ? (
                <option value={domain} className="bg-slate-900 text-slate-200">
                  Memuat domain...
                </option>
              ) : (
                domains.map((d) => (
                  <option
                    key={d}
                    value={d}
                    className="bg-slate-900 text-slate-100"
                  >
                    @{d}
                  </option>
                ))
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400/80" />
          </div>

          {/* Primary Action: Salin (ONLY bright gradient CTA) & Segarkan */}
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onCopy}
              disabled={!ready}
              className={`inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-50 ${
                copied
                  ? "animate-copy-pop bg-gradient-to-r from-sky-500 to-cyan-400 text-emerald-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.4),0_8px_24px_rgba(52,211,153,0.22)]"
                  : "bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.35),0_8px_24px_rgba(56,189,248,0.22)] hover:brightness-110"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-emerald-950" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" />
                  <span>Salin</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Segarkan kotak masuk"
              aria-label="Segarkan kotak masuk"
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.08] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 text-slate-300 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>

          {/* 3 Secondary Action Buttons: Acak, Kustom, Riwayat */}
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onRandomize}
              disabled={!ready || generating}
              aria-busy={generating}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] active:scale-[0.98] disabled:cursor-wait disabled:opacity-50"
            >
              <Shuffle
                className={`h-3.5 w-3.5 text-slate-300 ${
                  generating ? "animate-spin" : ""
                }`}
              />
              <span>Acak</span>
            </button>

            <button
              type="button"
              onClick={toggleCustom}
              disabled={!ready}
              aria-expanded={showCustom}
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${
                showCustom
                  ? "border-white/[0.12] bg-white/[0.10] text-slate-50"
                  : "border-white/[0.08] bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
              }`}
            >
              <Pencil className="h-3.5 w-3.5 text-slate-300" />
              <span>Kustom</span>
            </button>

            <button
              type="button"
              onClick={toggleHistory}
              aria-expanded={showHistory}
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors ${
                showHistory
                  ? "border-white/[0.12] bg-white/[0.10] text-slate-50"
                  : "border-white/[0.08] bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-slate-300" />
              <span>Riwayat</span>
              <span className="tabular-nums rounded-full bg-white/[0.08] px-1.5 text-[10.5px] font-semibold text-slate-200">
                {history.length}
              </span>
            </button>
          </div>

          {/* Inline Custom Username Form */}
          {showCustom && (
            <form
              onSubmit={handleSubmit}
              className="mt-3 space-y-2 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  onPaste={handleSmartPaste}
                  placeholder="Nama pengguna atau tempel email..."
                  autoFocus
                  className="h-9 min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-slate-950/50 px-3 text-xs font-medium text-slate-100 placeholder:text-slate-500 focus:border-white/[0.2] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCustom(false)}
                  aria-label="Tutup form"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.08] hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  disabled={loadingDomains}
                  aria-label="Domain kustom"
                  className="h-9 min-w-0 flex-1 cursor-pointer rounded-xl border border-white/[0.08] bg-slate-950/50 px-2.5 text-xs font-medium text-slate-100 focus:border-white/[0.2] focus:outline-none disabled:opacity-60"
                >
                  {domains.map((d) => (
                    <option key={d} value={d} className="bg-slate-900">
                      @{d}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-9 cursor-pointer rounded-xl border border-white/[0.12] bg-white/[0.10] px-4 text-xs font-semibold text-slate-50 transition-colors hover:bg-white/[0.16]"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          {/* Collapsible Session History */}
          {showHistory && (
            <div className="mt-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-2.5">
              <div className="mb-2 flex items-center justify-between px-1.5">
                <span className="text-xs font-semibold text-slate-200">
                  Riwayat Sesi
                </span>
                {history.length > 1 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2 py-0.5 text-[11px] font-medium text-rose-300/90 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
              <ul className="max-h-40 space-y-1 overflow-y-auto">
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
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                          isActive
                            ? "border border-white/[0.1] bg-white/[0.08] text-slate-50"
                            : "border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isActive ? "bg-sky-400" : "bg-slate-600"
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

        {/* Floating QR Code Popover (Layer 2) */}
        {showQr && (
          <div className="glacier-dark-glass animate-modal-in absolute right-0 top-14 z-30 w-64 rounded-3xl p-4 text-slate-100">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-100">
                Kode QR Alamat
              </span>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                aria-label="Tutup kode QR"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-white/[0.08] hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex justify-center rounded-xl bg-white p-3">
              <QRCodeSVG
                value={`mailto:${email}`}
                size={156}
                level="M"
                fgColor="#0f172a"
                bgColor="#FFFFFF"
              />
            </div>
            <p className="mt-2.5 truncate text-center text-[11px] font-medium text-slate-400/80">
              {email}
            </p>
          </div>
        )}
      </div>

      {/* Inbox Card Container (Layer 2) */}
      <div className="glacier-dark-glass flex flex-1 flex-col rounded-3xl p-4 lg:min-h-0">
        {/* Inbox Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-slate-50">
              Kotak Masuk
            </h2>
            <span className="tabular-nums rounded-full border border-white/[0.08] bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold text-slate-200">
              {totalCount}
            </span>
          </div>

          {totalCount > 0 && (
            <button
              type="button"
              onClick={onClearInbox}
              title="Kosongkan kotak masuk"
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium text-slate-400/80 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>

        {/* Filter Pills + Realtime Indicator */}
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onFilterChange(item.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-white/[0.12] bg-white/[0.10] text-slate-50"
                      : "border-transparent text-slate-400/80 hover:bg-white/[0.05] hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-emerald-300/90">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>Realtime</span>
          </span>
        </div>

        {/* Message List (Layer 3 — no backdrop-blur) */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
          {loadingInbox ? (
            <div className="space-y-2" aria-label="Memuat pesan masuk">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5"
                >
                  <div className="glacier-skeleton h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2 py-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="glacier-skeleton h-3.5 w-28 rounded-lg" />
                      <div className="glacier-skeleton h-3 w-10 rounded-lg" />
                    </div>
                    <div className="glacier-skeleton h-3 w-4/5 rounded-lg" />
                    {idx === 0 && (
                      <div className="glacier-skeleton h-5 w-24 rounded-full" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : totalCount === 0 ? (
            <div className="flex min-h-[210px] flex-col items-center justify-center px-4 py-10 text-center lg:h-full">
              <MailOpen
                className="h-10 w-10 text-slate-400/50"
                strokeWidth={1.4}
              />
              <p className="mt-3.5 text-sm font-semibold text-slate-100">
                Belum ada email masuk
              </p>
              <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-400/80">
                Pesan baru akan muncul otomatis di sini.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-2.5 px-4 py-10 text-center lg:h-full">
              <p className="text-sm font-medium text-slate-400/80">
                Tidak ada pesan pada filter ini.
              </p>
              <button
                type="button"
                onClick={() => onFilterChange("all")}
                className="cursor-pointer rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                Lihat Semua
              </button>
            </div>
          ) : (
            messages.map((msg) => {
              const otp = extractOtp(`${msg.subject}\n${msg.body}`);
              const isSelected = msg.id === selectedId;
              const avatarTone = getDarkIceAvatarTone(msg.fromName);

              return (
                <div
                  key={msg.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectMessage(msg.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectMessage(msg.id);
                    }
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                    isSelected
                      ? "border-white/[0.08] border-l-2 border-l-sky-400 bg-white/[0.07]"
                      : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]"
                  }`}
                >
                  {/* Dark Ice Bubble Initial Avatar */}
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarTone}`}
                  >
                    {getInitials(msg.fromName)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {msg.unread && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                        )}
                        <span
                          className={`truncate text-sm ${
                            msg.unread
                              ? "font-semibold text-slate-50"
                              : "font-medium text-slate-200"
                          }`}
                        >
                          {msg.fromName}
                        </span>
                      </div>
                      <span className="tabular-nums shrink-0 text-[11px] font-medium text-slate-400/80">
                        {msg.receivedAt}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[13px] font-normal text-slate-400/80">
                      {msg.subject}
                    </p>

                    {otp && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={(e) => handleOtpClick(otp, msg.id, e)}
                          title="Klik untuk menyalin kode OTP"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-[11px] font-medium text-sky-200 transition-colors hover:bg-sky-400/20 active:scale-[0.98]"
                        >
                          {copiedOtpId === msg.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <ShieldCheck className="h-3 w-3 text-sky-300" />
                          )}
                          <span>OTP</span>
                          <span className="font-mono tabular-nums font-semibold tracking-wider">
                            {otp}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
