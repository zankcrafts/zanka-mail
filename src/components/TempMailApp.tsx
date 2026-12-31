"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Globe, Lock, LogOut } from "lucide-react";
import { UnifiedSidebarInbox } from "./UnifiedSidebarInbox";
import { type InboxFilter } from "./TeduhInbox";
import { TeduhReader } from "./TeduhReader";
import { Toast, type ToastState } from "./Toast";
import { ZankaLogo } from "./ZankaLogo";
import {
  AVAILABLE_DOMAINS,
  extractOtp,
  generateRandomEmail,
  type EmailMessage,
} from "@/lib/mail-utils";
import {
  mapSupabaseEmailToMessage,
  supabase,
  type SupabaseEmailRow,
} from "@/lib/supabase";

const STORAGE_EMAIL_KEY = "teduhmail-active-email";
const STORAGE_HISTORY_KEY = "teduhmail-session-history";
const MAX_HISTORY = 10;

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function TempMailApp() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [domains, setDomains] = useState<string[]>([...AVAILABLE_DOMAINS]);
  const [loadingDomains, setLoadingDomains] = useState(true);
  const [username, setUsername] = useState("zanka");
  const [domain, setDomain] = useState<string>(AVAILABLE_DOMAINS[0]);
  const [history, setHistory] = useState<string[]>([]);
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [readerExpanded, setReaderExpanded] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [accessMode, setAccessMode] = useState<"public" | "private">("private");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [togglingMode, setTogglingMode] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const email = `${username}@${domain}`;

  const notify = useCallback(
    (message: string, tone: "success" | "info" = "success") => {
      setToast({ message, tone });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2200);
    },
    []
  );

  const saveEmailAndHistory = useCallback(
    (nextEmail: string, nextHistory: string[]) => {
      try {
        window.localStorage.setItem(STORAGE_EMAIL_KEY, nextEmail);
        window.localStorage.setItem(
          STORAGE_HISTORY_KEY,
          JSON.stringify(nextHistory)
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const pushHistory = useCallback(
    (nextEmail: string, prev: string[]): string[] => {
      const deduped = [nextEmail, ...prev.filter((item) => item !== nextEmail)];
      return deduped.slice(0, MAX_HISTORY);
    },
    []
  );

  const fetchEmails = useCallback(
    async (targetEmail: string, options?: { showToast?: boolean }) => {
      if (!supabase) {
        setMessages([]);
        setLoadingInbox(false);
        return;
      }

      const { data, error } = await supabase
        .from("emails")
        .select("id, recipient, sender, subject, body_text, body_html, created_at")
        .ilike("recipient", targetEmail)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Gagal mengambil email dari Supabase:", error.message);
        if (options?.showToast) {
          notify("Gagal memuat kotak masuk", "info");
        }
        return;
      }

      const rows = (data ?? []) as SupabaseEmailRow[];
      setMessages(rows.map((row) => mapSupabaseEmailToMessage(row, false)));
      if (options?.showToast) {
        notify("Kotak masuk diperbarui", "info");
      }
    },
    [notify]
  );

  // Initialize active email & history from localStorage + fetch dynamic domains from /api/domains
  useEffect(() => {
    let active = true;

    const init = async () => {
      let availableDomains: string[] = [...AVAILABLE_DOMAINS];

      try {
        const res = await fetch("/api/domains");
        if (res.ok) {
          const json = (await res.json()) as { domains?: unknown };
          if (Array.isArray(json.domains)) {
            const parsed = json.domains
              .filter(
                (d): d is string =>
                  typeof d === "string" && d.trim().length > 0
              )
              .map((d) => d.trim().toLowerCase());
            if (parsed.length > 0) {
              availableDomains = parsed;
            }
          }
        }
      } catch {
        // Keep fallback domains silently if fetch fails
      }

      if (!active) return;

      let initialUsername = "";
      let initialDomain: string = availableDomains[0];
      let savedHistory: string[] = [];

      try {
        const storedEmail = window.localStorage.getItem(STORAGE_EMAIL_KEY);
        const rawHistory = window.localStorage.getItem(STORAGE_HISTORY_KEY);

        if (rawHistory) {
          const parsed = JSON.parse(rawHistory);
          if (Array.isArray(parsed)) {
            savedHistory = parsed.filter(
              (item): item is string =>
                typeof item === "string" && item.includes("@")
            );
          }
        }

        if (storedEmail && storedEmail.includes("@")) {
          const [u, d] = storedEmail.split("@");
          const lowerDomain = d?.toLowerCase();
          if (u && lowerDomain && availableDomains.includes(lowerDomain)) {
            initialUsername = u;
            initialDomain = lowerDomain;
          }
        }
      } catch {
        // Ignore storage errors
      }

      if (!initialUsername) {
        const generated = generateRandomEmail(
          availableDomains[0],
          availableDomains
        );
        initialUsername = generated.username;
        initialDomain = generated.domain;
      }

      const activeAddress = `${initialUsername}@${initialDomain}`;
      const mergedHistory = pushHistory(activeAddress, savedHistory);
      saveEmailAndHistory(activeAddress, mergedHistory);

      setDomains(availableDomains);
      setLoadingDomains(false);
      setUsername(initialUsername);
      setDomain(initialDomain);
      setHistory(mergedHistory);
      setReady(true);
    };

    void init();

    return () => {
      active = false;
    };
  }, [pushHistory, saveEmailAndHistory]);

  // Fetch emails from Supabase & subscribe to Realtime INSERT for active email
  useEffect(() => {
    if (!ready || !supabase) return;

    const client = supabase;
    let active = true;

    const loadInitial = async () => {
      setLoadingInbox(true);
      const { data, error } = await client
        .from("emails")
        .select("id, recipient, sender, subject, body_text, body_html, created_at")
        .ilike("recipient", email)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("Gagal mengambil email dari Supabase:", error.message);
        setMessages([]);
      } else {
        const rows = (data ?? []) as SupabaseEmailRow[];
        setMessages(rows.map((row) => mapSupabaseEmailToMessage(row, false)));
      }
      setLoadingInbox(false);
    };

    void loadInitial();

    const channel = client
      .channel(`emails:${email.toLowerCase()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "emails",
        },
        (payload) => {
          const row = payload.new as SupabaseEmailRow;
          if (!row?.recipient) return;
          if (row.recipient.toLowerCase() !== email.toLowerCase()) return;

          const incoming = mapSupabaseEmailToMessage(row, true);
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          notify("Email baru masuk");
        }
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [ready, email, notify]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const filteredMessages = useMemo(() => {
    if (filter === "otp") {
      return messages.filter((m) =>
        Boolean(extractOtp(`${m.subject}\n${m.body}`))
      );
    }
    if (filter === "recent") {
      return [...messages].slice(0, 1);
    }
    return messages;
  }, [messages, filter]);

  const selectedMessage = messages.find((m) => m.id === selectedId) ?? null;

  const activateEmail = useCallback(
    (nextUsername: string, nextDomain: string, toastMessage?: string) => {
      const nextEmail = `${nextUsername}@${nextDomain}`;
      setUsername(nextUsername);
      setDomain(nextDomain);
      setSelectedId(null);
      setMobileModalOpen(false);
      setReaderExpanded(false);
      setMessages([]);
      setHistory((prev) => {
        const nextHistory = pushHistory(nextEmail, prev);
        saveEmailAndHistory(nextEmail, nextHistory);
        return nextHistory;
      });
      if (toastMessage) notify(toastMessage);
    },
    [notify, pushHistory, saveEmailAndHistory]
  );

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyText(email);
    if (ok) {
      setCopiedEmail(true);
      notify("Alamat email berhasil disalin");
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
      }, 1500);
    }
  }, [email, notify]);

  const handleCopyOtp = useCallback(
    async (otp: string) => {
      const ok = await copyText(otp);
      if (ok) notify(`Kode OTP ${otp} disalin`);
    },
    [notify]
  );

  const handleRandomize = useCallback(() => {
    const generated = generateRandomEmail(domain, domains);
    activateEmail(generated.username, generated.domain, "Alamat baru dibuat");
  }, [activateEmail, domain, domains]);

  const handleChangeDomain = useCallback(
    (nextDomain: string) => {
      if (nextDomain === domain) return;
      activateEmail(username, nextDomain, `Domain diubah ke @${nextDomain}`);
    },
    [activateEmail, domain, username]
  );

  const handleApplyCustom = useCallback(
    (nextUsername: string, nextDomain: string) => {
      activateEmail(nextUsername, nextDomain, "Alamat berhasil diperbarui");
    },
    [activateEmail]
  );

  const handleSelectHistory = useCallback(
    (address: string) => {
      const [u, d] = address.split("@");
      if (!u || !d || address === email) return;
      activateEmail(u, d, `Beralih ke ${u}`);
    },
    [activateEmail, email]
  );

  const handleClearHistory = useCallback(() => {
    const currentOnly = [email];
    setHistory(currentOnly);
    saveEmailAndHistory(email, currentOnly);
    notify("Riwayat dibersihkan", "info");
  }, [email, notify, saveEmailAndHistory]);

  const handleSelectMessage = useCallback((id: string) => {
    setSelectedId(id);
    setMobileModalOpen(true);
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  }, []);

  const handleDeleteMessage = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error } = await supabase.from("emails").delete().eq("id", id);
        if (error) {
          console.error("Gagal menghapus email:", error.message);
          notify("Gagal menghapus pesan", "info");
          return;
        }
      }
      setMessages((prev) => {
        const remaining = prev.filter((m) => m.id !== id);
        if (selectedId === id) {
          setSelectedId(remaining[0]?.id ?? null);
          setMobileModalOpen(false);
          setReaderExpanded(false);
        }
        return remaining;
      });
      notify("Pesan dihapus", "info");
    },
    [notify, selectedId]
  );

  const handleClearInbox = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase
        .from("emails")
        .delete()
        .ilike("recipient", email);
      if (error) {
        console.error("Gagal mengosongkan inbox:", error.message);
        notify("Gagal mengosongkan kotak masuk", "info");
        return;
      }
    }
    setMessages([]);
    setSelectedId(null);
    setMobileModalOpen(false);
    setReaderExpanded(false);
    notify("Kotak masuk dikosongkan", "info");
  }, [email, notify]);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    await fetchEmails(email, { showToast: true });
    setRefreshing(false);
  }, [email, fetchEmails, refreshing]);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    const loadAccessMode = async () => {
      try {
        const res = await fetch("/api/settings/access-mode", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          mode?: "public" | "private";
          authenticated?: boolean;
          authEnabled?: boolean;
        };
        if (json.mode === "public" || json.mode === "private") {
          setAccessMode(json.mode);
        }
        setIsAuthenticated(Boolean(json.authenticated));
        setAuthEnabled(Boolean(json.authEnabled));
      } catch {
        // Ignore transient status fetch failure
      }
    };
    void loadAccessMode();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleAccessMode = useCallback(async () => {
    if (togglingMode) return;
    if (!isAuthenticated) {
      router.push("/login?next=/");
      return;
    }

    const nextMode = accessMode === "private" ? "public" : "private";
    setTogglingMode(true);
    try {
      const res = await fetch("/api/settings/access-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: nextMode }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        mode?: "public" | "private";
        error?: string;
      };
      if (!res.ok) {
        notify(json.error || "Gagal mengubah mode", "info");
        return;
      }
      setAccessMode(json.mode ?? nextMode);
      notify(
        nextMode === "public"
          ? "Web sekarang terbuka untuk publik"
          : "Web sekarang dikunci privat"
      );
    } catch {
      notify("Gagal menghubungi server", "info");
    } finally {
      setTogglingMode(false);
    }
  }, [accessMode, isAuthenticated, notify, router, togglingMode]);

  return (
    <div className="glacier-dark-bg relative flex min-h-[100dvh] w-full flex-col text-slate-100">
      {/* Soft floating dark glacier orbs & translucent glass bubbles */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -left-24 -top-20 h-96 w-96 animate-[glacier-orb-float_12s_ease-in-out_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.16) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -right-28 top-16 h-[28rem] w-[28rem] animate-[glacier-orb-float_14s_ease-in-out_-3s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(125,211,252,0.12) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-[-5rem] left-1/3 h-96 w-96 animate-[glacier-orb-float_16s_ease-in-out_-6s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(14,165,233,0.14) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-16 right-1/4 h-80 w-80 animate-[glacier-orb-float_15s_ease-in-out_-2s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 70%)",
          }}
        />

        {/* Crisp translucent glass bubbles */}
        <div className="absolute left-[14%] top-[28%] h-36 w-36 animate-[glacier-orb-float_13s_ease-in-out_-1s_infinite] rounded-full border border-sky-200/20 bg-sky-300/[0.04] backdrop-blur-md motion-reduce:animate-none" />
        <div className="absolute bottom-[18%] right-[12%] h-24 w-24 animate-[glacier-orb-float_11s_ease-in-out_-4s_infinite] rounded-full border border-sky-200/20 bg-sky-300/[0.04] backdrop-blur-md motion-reduce:animate-none" />
        <div className="absolute right-[34%] top-[14%] h-14 w-14 animate-[glacier-orb-float_10s_ease-in-out_-2.5s_infinite] rounded-full border border-sky-200/20 bg-sky-300/[0.04] backdrop-blur-md motion-reduce:animate-none" />
      </div>

      {/* Dark Glass Header */}
      <header className="glacier-dark-header sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center whitespace-nowrap transition-opacity hover:opacity-90"
          >
            <ZankaLogo size={34} />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {authEnabled && (isAuthenticated || accessMode === "public") && (
              <button
                type="button"
                onClick={() => void handleToggleAccessMode()}
                disabled={togglingMode}
                title={
                  isAuthenticated
                    ? accessMode === "private"
                      ? "Klik untuk membuka mode Publik"
                      : "Klik untuk mengunci mode Privat"
                    : "Masuk untuk mengubah mode akses"
                }
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/15 bg-white/[0.06] px-2.5 text-xs font-semibold text-slate-100 transition-all hover:bg-sky-400/15 disabled:opacity-60 sm:px-3"
              >
                {accessMode === "private" ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-sky-300" />
                    <span className="hidden sm:inline">Privat</span>
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="hidden sm:inline">Publik</span>
                  </>
                )}
              </button>
            )}

            <Link
              href="/api-docs"
              title="Panduan API"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-sky-200/15 bg-white/[0.06] px-2.5 text-xs font-semibold text-slate-100 transition-all hover:bg-sky-400/15 sm:px-3"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">API</span>
            </Link>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="Keluar"
                aria-label="Keluar"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/15 bg-white/[0.06] text-slate-300 transition-all hover:border-rose-400/35 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}

            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 sm:px-3">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>Aktif</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 pb-[max(2rem,env(safe-area-inset-bottom))] md:p-6 lg:min-h-0 lg:flex-row">
        {!readerExpanded && (
          <UnifiedSidebarInbox
            username={username}
            domain={domain}
            domains={domains}
            loadingDomains={loadingDomains}
            email={email}
            history={history}
            copied={copiedEmail}
            ready={ready}
            messages={filteredMessages}
            totalCount={messages.length}
            loadingInbox={loadingInbox}
            selectedId={selectedId}
            filter={filter}
            refreshing={refreshing}
            onCopy={handleCopyEmail}
            onRandomize={handleRandomize}
            onChangeDomain={handleChangeDomain}
            onApplyCustom={handleApplyCustom}
            onSelectHistory={handleSelectHistory}
            onClearHistory={handleClearHistory}
            onFilterChange={setFilter}
            onSelectMessage={handleSelectMessage}
            onRefresh={() => void handleRefresh()}
            onClearInbox={() => void handleClearInbox()}
            onCopyOtp={handleCopyOtp}
            onNotify={notify}
          />
        )}

        {/* Desktop Reader Panel */}
        <div className="hidden min-h-0 min-w-0 flex-1 lg:flex">
          <TeduhReader
            message={selectedMessage}
            activeEmail={email}
            expanded={readerExpanded}
            onToggleExpand={() => setReaderExpanded((prev) => !prev)}
            onDelete={(id) => void handleDeleteMessage(id)}
            onCopyOtp={handleCopyOtp}
          />
        </div>
      </div>

      {/* Mobile Slide-up Reader Modal */}
      {mobileModalOpen && selectedMessage && (
        <div
          className="fixed inset-0 z-40 flex flex-col bg-slate-950/60 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileModalOpen(false)}
        >
          <div
            className="animate-slide-up mt-8 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-3xl border-t border-sky-200/20 bg-[#09182b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <TeduhReader
              message={selectedMessage}
              activeEmail={email}
              onDelete={(id) => void handleDeleteMessage(id)}
              onCopyOtp={handleCopyOtp}
              onCloseMobile={() => setMobileModalOpen(false)}
            />
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}
