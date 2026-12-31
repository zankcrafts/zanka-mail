"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Code2, Globe, Lock, LogOut } from "lucide-react";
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
          notify("Gagal memuat inbox", "info");
        }
        return;
      }

      const rows = (data ?? []) as SupabaseEmailRow[];
      setMessages(rows.map((row) => mapSupabaseEmailToMessage(row, false)));
      if (options?.showToast) {
        notify("Inbox diperbarui", "info");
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
              .filter((d): d is string => typeof d === "string" && d.trim().length > 0)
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
          notify("New packet received");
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
      notify("Copied to clipboard");
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
      }, 1500);
    }
  }, [email, notify]);

  const handleCopyOtp = useCallback(
    async (otp: string) => {
      const ok = await copyText(otp);
      if (ok) notify(`OTP ${otp} copied`);
    },
    [notify]
  );

  const handleRandomize = useCallback(() => {
    const generated = generateRandomEmail(domain, domains);
    activateEmail(generated.username, generated.domain, "Generated new inbox");
  }, [activateEmail, domain, domains]);

  const handleChangeDomain = useCallback(
    (nextDomain: string) => {
      if (nextDomain === domain) return;
      activateEmail(username, nextDomain, `@${nextDomain}`);
    },
    [activateEmail, domain, username]
  );

  const handleApplyCustom = useCallback(
    (nextUsername: string, nextDomain: string) => {
      activateEmail(nextUsername, nextDomain, "Inbox updated");
    },
    [activateEmail]
  );

  const handleSelectHistory = useCallback(
    (address: string) => {
      const [u, d] = address.split("@");
      if (!u || !d || address === email) return;
      activateEmail(u, d, `Switched to ${u}`);
    },
    [activateEmail, email]
  );

  const handleClearHistory = useCallback(() => {
    const currentOnly = [email];
    setHistory(currentOnly);
    saveEmailAndHistory(email, currentOnly);
    notify("History cleared", "info");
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
          notify("Delete failed", "info");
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
      notify("Message deleted", "info");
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
        notify("Clear failed", "info");
        return;
      }
    }
    setMessages([]);
    setSelectedId(null);
    setMobileModalOpen(false);
    setReaderExpanded(false);
    notify("Inbox cleared", "info");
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
          ? "Web sekarang PUBLIC (terbuka)"
          : "Web sekarang PRIVATE (terkunci)"
      );
    } catch {
      notify("Gagal menghubungi server", "info");
    } finally {
      setTogglingMode(false);
    }
  }, [accessMode, isAuthenticated, notify, router, togglingMode]);

  return (
    <div className="liquid-bg relative flex min-h-[100dvh] w-full flex-col text-ide-fg lg:h-screen lg:overflow-hidden">
      {/* Ambient Liquid Aurora Orbs */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="aurora-orb-cyan absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-cyan-400/12 blur-[140px]" />
        <div className="aurora-orb-purple absolute -right-32 top-1/4 h-[30rem] w-[30rem] rounded-full bg-purple-500/14 blur-[150px]" />
        <div className="aurora-orb-cyan absolute -bottom-32 left-1/3 h-[24rem] w-[24rem] rounded-full bg-pink-500/10 blur-[140px]" />
      </div>

      {/* Liquid Glass Header Bar */}
      <header className="glass-bar sticky top-0 z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 sm:px-5">
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          {/* macOS Window Control Dots */}
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-ide-pink" />
            <span className="h-2.5 w-2.5 rounded-full bg-ide-amber" />
            <span className="h-2.5 w-2.5 rounded-full bg-ide-green" />
          </div>

          <span className="hidden h-4 w-px bg-white/12 sm:block" aria-hidden="true" />

          {/* Custom Zanka SVG Logo + ZANKA.MAIL Wordmark */}
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap transition-opacity hover:opacity-90"
          >
            <ZankaLogo className="h-7 w-7 shrink-0" />
            <span className="inline-flex items-center font-mono text-[13.5px] font-bold tracking-[0.07em] text-ide-fg sm:text-[15px]">
              <span>ZANKA</span>
              <span className="mx-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
              <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                MAIL
              </span>
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {authEnabled && (isAuthenticated || accessMode === "public") && (
            <button
              type="button"
              onClick={() => void handleToggleAccessMode()}
              disabled={togglingMode}
              title={
                isAuthenticated
                  ? accessMode === "private"
                    ? "Klik untuk membuka web jadi PUBLIC"
                    : "Klik untuk mengunci web jadi PRIVATE"
                  : "Login untuk mengubah mode akses"
              }
              className={`ide-btn-glow inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2 font-mono text-[10.5px] font-semibold transition-all disabled:opacity-60 sm:px-2.5 ${
                accessMode === "private"
                  ? "border-ide-amber/40 bg-ide-amber/12 text-ide-amber hover:bg-ide-amber/20"
                  : "border-ide-cyan/40 bg-ide-cyan/12 text-ide-cyan hover:bg-ide-cyan/20"
              }`}
            >
              {accessMode === "private" ? (
                <>
                  <Lock className="h-3 w-3" />
                  <span className="hidden sm:inline">PRIVATE</span>
                </>
              ) : (
                <>
                  <Globe className="h-3 w-3" />
                  <span className="hidden sm:inline">PUBLIC</span>
                </>
              )}
            </button>
          )}

          <Link
            href="/api-docs"
            title="API Docs"
            className="ide-btn-glow inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-white/12 bg-white/[0.04] px-2 font-mono text-[11px] font-medium text-ide-purple transition-all hover:border-ide-purple/50 hover:bg-white/[0.08] sm:px-2.5"
          >
            <Code2 className="h-3 w-3" />
            <span className="hidden sm:inline">api-docs.md</span>
          </Link>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Kunci / Logout"
              aria-label="Kunci / Logout"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/12 bg-white/[0.04] text-ide-comment transition-all hover:border-ide-pink/50 hover:bg-ide-pink/15 hover:text-ide-pink"
            >
              <LogOut className="h-3 w-3" />
            </button>
          )}

          <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-ide-green/35 bg-ide-green/12 px-2 font-mono text-[10px] font-semibold text-ide-green sm:px-2.5 sm:text-[10.5px]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ide-green opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ide-green shadow-[0_0_8px_#34d399]" />
            </span>
            <span>LIVE</span>
          </span>
        </div>
      </header>

      {/* Main Workspace (Scrollable on mobile, split 2-panel on desktop) */}
      <div className="relative z-10 flex flex-1 flex-col lg:min-h-0 lg:flex-row lg:overflow-hidden">
        {!readerExpanded && (
          <div className="flex flex-1 flex-col pb-2 lg:min-h-0 lg:flex-none lg:overflow-hidden lg:pb-0">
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
          </div>
        )}

        {/* Desktop Right Panel: Email Reader */}
        <div className="hidden min-h-0 min-w-0 flex-1 overflow-hidden lg:flex">
          <TeduhReader
            message={selectedMessage}
            expanded={readerExpanded}
            onToggleExpand={() => setReaderExpanded((prev) => !prev)}
            onDelete={(id) => void handleDeleteMessage(id)}
            onCopyOtp={handleCopyOtp}
          />
        </div>
      </div>

      {/* Liquid Glass Responsive Status Bar */}
      <footer className="glass-bar relative z-20 flex h-8 shrink-0 items-center justify-between gap-2 whitespace-nowrap border-t border-white/10 px-3 font-mono text-[10.5px] text-ide-comment sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="neon-text-green inline-flex shrink-0 items-center gap-1.5 font-semibold text-ide-green">
            <span className="h-1.5 w-1.5 rounded-full bg-ide-green shadow-[0_0_8px_#34d399]" />
            <span>LISTENING</span>
          </span>
          <span className="hidden truncate sm:inline">
            supabase: <span className="text-ide-cyan">public.emails</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <span className="text-ide-purple">rows:</span>
            <span className="text-ide-amber">{messages.length}</span>
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate text-ide-cyan">@{domain}</span>
          <span className="hidden shrink-0 sm:inline">UTF-8</span>
        </div>
      </footer>

      {/* Mobile Slide-up Reader Modal */}
      {mobileModalOpen && selectedMessage && (
        <div
          className="fixed inset-0 z-40 flex flex-col bg-black/50 backdrop-blur-[2px] lg:hidden"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileModalOpen(false)}
        >
          <div
            className="animate-slide-up mt-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-2xl border-t border-ide-border bg-ide-main shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <TeduhReader
              message={selectedMessage}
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
