"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UnifiedSidebarInbox } from "./UnifiedSidebarInbox";
import { type InboxFilter } from "./TeduhInbox";
import { TeduhReader } from "./TeduhReader";
import { Toast, type ToastState } from "./Toast";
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
  const [ready, setReady] = useState(false);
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

  // Initialize active email & history from localStorage
  useEffect(() => {
    let initialUsername = "";
    let initialDomain: string = AVAILABLE_DOMAINS[0];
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
        if (
          u &&
          d &&
          (AVAILABLE_DOMAINS as readonly string[]).includes(d)
        ) {
          initialUsername = u;
          initialDomain = d;
        }
      }
    } catch {
      // Ignore storage errors
    }

    if (!initialUsername) {
      const generated = generateRandomEmail(AVAILABLE_DOMAINS[0]);
      initialUsername = generated.username;
      initialDomain = generated.domain;
    }

    const activeAddress = `${initialUsername}@${initialDomain}`;
    const mergedHistory = pushHistory(activeAddress, savedHistory);
    saveEmailAndHistory(activeAddress, mergedHistory);

    const frameId = window.requestAnimationFrame(() => {
      setUsername(initialUsername);
      setDomain(initialDomain);
      setHistory(mergedHistory);
      setReady(true);
    });

    return () => window.cancelAnimationFrame(frameId);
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
      notify("Email disalin");
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
      }, 1500);
    }
  }, [email, notify]);

  const handleCopyOtp = useCallback(
    async (otp: string) => {
      const ok = await copyText(otp);
      if (ok) notify(`OTP ${otp} disalin`);
    },
    [notify]
  );

  const handleRandomize = useCallback(() => {
    const generated = generateRandomEmail(domain);
    activateEmail(generated.username, generated.domain, "Email baru dibuat");
  }, [activateEmail, domain]);

  const handleChangeDomain = useCallback(
    (nextDomain: string) => {
      if (nextDomain === domain) return;
      activateEmail(username, nextDomain, `@${nextDomain}`);
    },
    [activateEmail, domain, username]
  );

  const handleApplyCustom = useCallback(
    (nextUsername: string, nextDomain: string) => {
      activateEmail(nextUsername, nextDomain, "Email diperbarui");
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
        notify("Gagal mengosongkan inbox", "info");
        return;
      }
    }
    setMessages([]);
    setSelectedId(null);
    setMobileModalOpen(false);
    setReaderExpanded(false);
    notify("Inbox dikosongkan", "info");
  }, [email, notify]);

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    await fetchEmails(email, { showToast: true });
    setRefreshing(false);
  }, [email, fetchEmails, refreshing]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-reader text-foreground lg:h-screen">
      {/* Unified Panel: Email + Inbox in one single place */}
      {!readerExpanded && (
        <div className="flex min-h-0 flex-1 overflow-hidden lg:flex-none">
          <UnifiedSidebarInbox
            username={username}
            domain={domain}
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

      {/* Mobile Slide-up Reader Modal */}
      {mobileModalOpen && selectedMessage && (
        <div
          className="fixed inset-0 z-40 flex flex-col bg-black/30 backdrop-blur-[2px] lg:hidden"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileModalOpen(false)}
        >
          <div
            className="animate-slide-up mt-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-3xl border-t border-inbox-border bg-reader shadow-2xl"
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
