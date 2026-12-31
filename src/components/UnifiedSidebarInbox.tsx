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

const ICE_AVATAR_TONES = [
  "bg-gradient-to-br from-sky-100 to-sky-200/80 text-sky-700 ring-1 ring-white/90",
  "bg-gradient-to-br from-cyan-100 to-cyan-200/80 text-cyan-800 ring-1 ring-white/90",
  "bg-gradient-to-br from-blue-100 to-indigo-100 text-indigo-700 ring-1 ring-white/90",
  "bg-gradient-to-br from-teal-100 to-emerald-100 text-teal-700 ring-1 ring-white/90",
];

function getIceAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return ICE_AVATAR_TONES[Math.abs(hash) % ICE_AVATAR_TONES.length];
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
    window.setTimeout(() => {
      setCopiedOtpId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <section className="flex w-full flex-col gap-4 lg:h-full lg:w-[430px] lg:shrink-0">
      {/* Active Email Glass Capsule */}
      <div ref={qrRef} className="relative shrink-0">
        <div className="glacier-capsule rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-700">
              Alamat Aktif
            </span>
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              disabled={!ready}
              title="Tampilkan kode QR"
              aria-label="Tampilkan kode QR"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/75 text-sky-700 shadow-sm transition-all hover:bg-white hover:text-sky-600 disabled:opacity-50"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>

          {/* Active Email Display */}
          <button
            type="button"
            onClick={onCopy}
            disabled={!ready}
            title="Klik untuk menyalin alamat email"
            className="mt-2.5 block w-full cursor-pointer rounded-2xl border border-sky-200/80 bg-white/80 px-4 py-3 text-left transition-all hover:border-sky-300 hover:bg-white active:scale-[0.995] disabled:opacity-60"
          >
            {ready ? (
              <span className="block break-all text-[16px] font-bold leading-snug tracking-tight text-slate-900 sm:text-[17px]">
                <span>{username}</span>
                <span className="text-sky-600">@{domain}</span>
              </span>
            ) : (
              <span className="block h-6 w-52 animate-pulse rounded-lg bg-sky-100" />
            )}
          </button>

          {/* Domain Selector */}
          <div className="relative mt-3">
            <Globe className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-sky-500" />
            <select
              value={domain}
              disabled={!ready || loadingDomains}
              aria-label="Pilih domain email"
              onChange={(e) => onChangeDomain(e.target.value)}
              className="h-10 w-full cursor-pointer appearance-none rounded-2xl border border-white/90 bg-white/75 pl-10 pr-9 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-white focus:border-sky-400 focus:outline-none disabled:cursor-wait disabled:opacity-60"
            >
              {loadingDomains ? (
                <option value={domain}>Memuat domain...</option>
              ) : (
                domains.map((d) => (
                  <option key={d} value={d}>
                    @{d}
                  </option>
                ))
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>

          {/* Primary Actions: Salin, Segarkan */}
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onCopy}
              disabled={!ready}
              className={`inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-all active:scale-95 disabled:opacity-50 ${
                copied
                  ? "animate-copy-pop bg-emerald-500 text-white shadow-md shadow-emerald-200"
                  : "bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-md shadow-sky-200/80 hover:from-sky-600 hover:to-cyan-600"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0" />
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
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-white/90 bg-white/80 px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:bg-white hover:text-sky-700 active:scale-95 disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 text-sky-600 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>

          {/* 3 Rounded Action Buttons: Acak, Kustom, Riwayat */}
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onRandomize}
              disabled={!ready}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-white/85 bg-white/65 text-xs font-semibold text-slate-700 transition-all hover:bg-white hover:text-sky-700 active:scale-95 disabled:opacity-50"
            >
              <Shuffle className="h-3.5 w-3.5 text-sky-600" />
              <span>Acak</span>
            </button>

            <button
              type="button"
              onClick={toggleCustom}
              disabled={!ready}
              aria-expanded={showCustom}
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all disabled:opacity-50 ${
                showCustom
                  ? "border-sky-300 bg-sky-100 text-sky-800"
                  : "border-white/85 bg-white/65 text-slate-700 hover:bg-white hover:text-sky-700"
              }`}
            >
              <Pencil className="h-3.5 w-3.5 text-sky-600" />
              <span>Kustom</span>
            </button>

            <button
              type="button"
              onClick={toggleHistory}
              aria-expanded={showHistory}
              className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all ${
                showHistory
                  ? "border-sky-300 bg-sky-100 text-sky-800"
                  : "border-white/85 bg-white/65 text-slate-700 hover:bg-white hover:text-sky-700"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-sky-600" />
              <span>Riwayat</span>
              <span className="rounded-full bg-sky-100 px-1.5 text-[10.5px] font-bold text-sky-700">
                {history.length}
              </span>
            </button>
          </div>

          {/* Inline Custom Username Form */}
          {showCustom && (
            <form
              onSubmit={handleSubmit}
              className="mt-3 space-y-2 rounded-2xl border border-sky-200/80 bg-white/85 p-3"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  onPaste={handleSmartPaste}
                  placeholder="Nama pengguna atau tempel email..."
                  autoFocus
                  className="h-9 min-w-0 flex-1 rounded-xl border border-sky-200 bg-sky-50/50 px-3 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCustom(false)}
                  aria-label="Tutup form"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-sky-50 hover:text-slate-600"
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
                  className="h-9 min-w-0 flex-1 cursor-pointer rounded-xl border border-sky-200 bg-sky-50/50 px-2.5 text-xs font-medium text-slate-700 focus:border-sky-400 focus:bg-white focus:outline-none disabled:opacity-60"
                >
                  {domains.map((d) => (
                    <option key={d} value={d}>
                      @{d}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-9 cursor-pointer rounded-xl bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}

          {/* Collapsible Session History */}
          {showHistory && (
            <div className="mt-3 rounded-2xl border border-sky-200/80 bg-white/85 p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-slate-700">
                  Riwayat Alamat
                </span>
                {history.length > 1 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Hapus Semua</span>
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
                            ? "bg-sky-100/90 text-sky-800"
                            : "text-slate-600 hover:bg-sky-50 hover:text-slate-900"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isActive ? "bg-sky-500" : "bg-sky-200"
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

        {/* Floating QR Code Popover */}
        {showQr && (
          <div className="animate-modal-in absolute right-0 top-14 z-30 w-64 rounded-3xl border border-white/90 bg-white/95 p-4 shadow-[0_20px_48px_-16px_rgba(2,132,199,0.28)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Kode QR Alamat
              </span>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                aria-label="Tutup kode QR"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-sky-50 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex justify-center rounded-2xl border border-sky-100 bg-white p-3">
              <QRCodeSVG
                value={`mailto:${email}`}
                size={156}
                level="M"
                fgColor="#0f172a"
                bgColor="#FFFFFF"
              />
            </div>
            <p className="mt-2.5 truncate text-center text-[11px] font-medium text-slate-500">
              {email}
            </p>
          </div>
        )}
      </div>

      {/* Inbox Card Container */}
      <div className="glacier-glass flex flex-1 flex-col rounded-3xl p-4 lg:min-h-0">
        {/* Inbox Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Kotak Masuk
            </h2>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-700">
              {totalCount}
            </span>
          </div>

          {totalCount > 0 && (
            <button
              type="button"
              onClick={onClearInbox}
              title="Kosongkan kotak masuk"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Kosongkan</span>
            </button>
          )}
        </div>

        {/* Filter Pills + Realtime Indicator */}
        <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onFilterChange(item.id)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-sky-600 text-white shadow-sm shadow-sky-200"
                      : "bg-white/65 text-slate-600 hover:bg-white hover:text-sky-700"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Realtime</span>
          </span>
        </div>

        {/* Message List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
          {loadingInbox ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 px-4 py-10 text-center lg:h-full">
              <RefreshCw className="h-5 w-5 animate-spin text-sky-500" />
              <p className="text-sm font-medium text-slate-500">
                Memuat pesan masuk...
              </p>
            </div>
          ) : totalCount === 0 ? (
            <div className="flex min-h-[210px] flex-col items-center justify-center px-4 py-10 text-center lg:h-full">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/90 bg-gradient-to-br from-sky-100/90 to-white text-sky-500 shadow-md shadow-sky-200/50">
                <MailOpen className="h-6 w-6" strokeWidth={1.7} />
              </span>
              <p className="mt-4 text-sm font-bold text-slate-800">
                Belum ada email masuk
              </p>
              <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-500">
                Pesan baru akan muncul otomatis di sini.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center gap-2.5 px-4 py-10 text-center lg:h-full">
              <p className="text-sm font-medium text-slate-500">
                Tidak ada pesan pada filter ini.
              </p>
              <button
                type="button"
                onClick={() => onFilterChange("all")}
                className="cursor-pointer rounded-full border border-sky-200 bg-white px-4 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50"
              >
                Lihat Semua
              </button>
            </div>
          ) : (
            messages.map((msg) => {
              const otp = extractOtp(`${msg.subject}\n${msg.body}`);
              const isSelected = msg.id === selectedId;
              const avatarTone = getIceAvatarTone(msg.fromName);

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
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all ${
                    isSelected
                      ? "border-sky-300 bg-white/95 shadow-md shadow-sky-200/50"
                      : "border-white/80 bg-white/60 hover:border-sky-200 hover:bg-white/90"
                  }`}
                >
                  {/* Ice Bubble Initial Avatar */}
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm ${avatarTone}`}
                  >
                    {getInitials(msg.fromName)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {msg.unread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                        )}
                        <span
                          className={`truncate text-sm ${
                            msg.unread
                              ? "font-bold text-slate-900"
                              : "font-semibold text-slate-800"
                          }`}
                        >
                          {msg.fromName}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-slate-400">
                        {msg.receivedAt}
                      </span>
                    </div>

                    <p className="mt-0.5 truncate text-[13px] font-medium text-slate-600">
                      {msg.subject}
                    </p>

                    {otp && (
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={(e) => handleOtpClick(otp, msg.id, e)}
                          title="Klik untuk menyalin kode OTP"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0284c7] px-3 py-1 text-[11px] font-semibold text-white shadow-sm shadow-sky-300/60 transition-all hover:bg-sky-700 active:scale-95"
                        >
                          {copiedOtpId === msg.id ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <ShieldCheck className="h-3 w-3" />
                          )}
                          <span>OTP</span>
                          <span className="font-mono tracking-wider">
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
