"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Lock, LogOut } from "lucide-react";
import { UnifiedSidebarInbox } from "./UnifiedSidebarInbox";
import { type InboxFilter } from "./TeduhInbox";
import { TeduhReader } from "./TeduhReader";
import { Toast, type ToastState } from "./Toast";
import { ZankaLogo } from "./ZankaLogo";
import {
  AVAILABLE_DOMAINS,
  extractOtp,
  type EmailMessage,
} from "@/lib/mail-utils";
import {
  generatePersonLocalPart,
  isValidEmailAddress,
  normalizeEmailAddress,
} from "@/lib/random-name";
import {
  mapSupabaseEmailToMessage,
  supabase,
  type SupabaseEmailRow,
} from "@/lib/supabase";

const STORAGE_EMAIL_KEY = "teduhmail-active-email";
const STORAGE_HISTORY_KEY = "teduhmail-session-history";
const STORAGE_USED_KEY = "zanka-used-addresses";
const MAX_HISTORY = 10;
const MAX_USED_STORAGE = 500;
const MAX_USED_EXCLUDE = 200;

function loadUsedAddresses(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_USED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && item.includes("@"))
      .map(normalizeEmailAddress);
  } catch {
    return [];
  }
}

function recordUsedAddress(address: string, extraSeed: string[] = []): string[] {
  const normalized = normalizeEmailAddress(address);
  const existing = loadUsedAddresses();
  const merged = Array.from(
    new Set([normalized, ...existing, ...extraSeed.map(normalizeEmailAddress)])
  )
    .filter((item) => item.includes("@"))
    .slice(0, MAX_USED_STORAGE);

  try {
    window.localStorage.setItem(STORAGE_USED_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }

  return merged;
}

function generateLocalUniqueEmail(
  targetDomain: string,
  excludeSet: Set<string>
): { username: string; domain: string; address: string } {
  const cleanDomain = targetDomain.trim().toLowerCase();
  for (let attempt = 0; attempt < 30; attempt++) {
    const username = generatePersonLocalPart(attempt);
    const address = normalizeEmailAddress(`${username}@${cleanDomain}`);
    if (isValidEmailAddress(address) && !excludeSet.has(address)) {
      return { username, domain: cleanDomain, address };
    }
  }
  const username = generatePersonLocalPart(30);
  const address = normalizeEmailAddress(`${username}@${cleanDomain}`);
  return { username, domain: cleanDomain, address };
}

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
  const [generating, setGenerating] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accessMode, setAccessMode] = useState<"public" | "private">("private");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [togglingMode, setTogglingMode] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const generatingRef = useRef(false);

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

  const requestUniqueAddress = useCallback(
    async (
      targetDomain: string,
      extraExclude: string[] = []
    ): Promise<{ username: string; domain: string; address: string }> => {
      const localUsed = loadUsedAddresses();
      const excludeList = Array.from(
        new Set(
          [...localUsed, ...extraExclude]
            .map(normalizeEmailAddress)
            .filter((item) => item.includes("@"))
        )
      ).slice(0, MAX_USED_EXCLUDE);

      const excludeSet = new Set(excludeList);

      try {
        const res = await fetch("/api/address/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            domain: targetDomain,
            exclude: excludeList,
          }),
        });

        if (res.ok) {
          const json = (await res.json()) as { address?: unknown };
          if (typeof json.address === "string") {
            const cleaned = normalizeEmailAddress(json.address);
            if (isValidEmailAddress(cleaned) && !excludeSet.has(cleaned)) {
              const [u, d] = cleaned.split("@");
              if (u && d) {
                return { username: u, domain: d, address: cleaned };
              }
            }
          }
        }
      } catch {
        // Network error — fallback to client-side natural name generator
      }

      return generateLocalUniqueEmail(targetDomain, excludeSet);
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
        const generated = await requestUniqueAddress(
          availableDomains[0],
          savedHistory
        );
        if (!active) return;
        initialUsername = generated.username;
        initialDomain = generated.domain;
      }

      const activeAddress = normalizeEmailAddress(
        `${initialUsername}@${initialDomain}`
      );
      recordUsedAddress(activeAddress, savedHistory);
      const mergedHistory = [
        activeAddress,
        ...savedHistory.filter((item) => item !== activeAddress),
      ].slice(0, MAX_HISTORY);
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
  }, [requestUniqueAddress, saveEmailAndHistory]);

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
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      const cleanUsername = nextUsername.trim().toLowerCase();
      const cleanDomain = nextDomain.trim().toLowerCase();
      const nextEmail = `${cleanUsername}@${cleanDomain}`;
      setUsername(cleanUsername);
      setDomain(cleanDomain);
      setSelectedId(null);
      setMobileModalOpen(false);
      setReaderExpanded(false);
      setMessages([]);
      setHistory((prev) => {
        recordUsedAddress(nextEmail, prev);
        const deduped = [nextEmail, ...prev.filter((item) => item !== nextEmail)];
        const nextHistory = deduped.slice(0, MAX_HISTORY);
        saveEmailAndHistory(nextEmail, nextHistory);
        return nextHistory;
      });
      if (toastMessage) notify(toastMessage);
    },
    [notify, saveEmailAndHistory]
  );

  const handleCopyEmail = useCallback(async () => {
    const ok = await copyText(email);
    if (ok) {
      setCopiedEmail(true);
      notify("Alamat tersalin");
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
      }, 1500);
    }
  }, [email, notify]);

  const handleCopyOtp = useCallback(
    async (otp: string) => {
      const ok = await copyText(otp);
      if (ok) notify("Kode OTP tersalin");
    },
    [notify]
  );

  const handleRandomize = useCallback(async () => {
    if (generatingRef.current) return;
    generatingRef.current = true;
    setGenerating(true);

    try {
      const generated = await requestUniqueAddress(domain, [email, ...history]);
      activateEmail(generated.username, generated.domain, "Alamat baru dibuat");
    } finally {
      generatingRef.current = false;
      setGenerating(false);
    }
  }, [activateEmail, domain, email, history, requestUniqueAddress]);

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
      {/* Layer 1: Calm dark glacier background with 3 subtle corner orbs */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -left-32 -top-28 h-[30rem] w-[30rem] animate-[glacier-orb-float_16s_ease-in-out_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.13) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-32 -right-28 h-[32rem] w-[32rem] animate-[glacier-orb-float_18s_ease-in-out_-5s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(14,165,233,0.11) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -right-20 -top-20 h-[22rem] w-[22rem] animate-[glacier-orb-float_15s_ease-in-out_-2s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Subtle anti-banding noise overlay */}
      <div
        aria-hidden="true"
        className="glacier-noise pointer-events-none fixed inset-0 z-0 opacity-[0.025]"
      />

      {/* Sticky Dark Glass Header */}
      <header
        className={`sticky top-0 z-30 transition-colors duration-200 ${
          scrolled ? "glacier-dark-header" : "glacier-dark-header-top"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center overflow-visible whitespace-nowrap transition-opacity hover:opacity-90"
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
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-60 sm:px-3"
              >
                {accessMode === "private" ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-slate-300" />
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

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="Keluar"
                aria-label="Keluar"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 transition-colors hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}

            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-300 sm:px-3">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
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
            generating={generating}
            onCopy={handleCopyEmail}
            onRandomize={() => void handleRandomize()}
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
            className="animate-slide-up mt-8 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.1] bg-[#09182b] shadow-2xl"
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
