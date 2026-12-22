"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UnifiedSidebarInbox } from "./UnifiedSidebarInbox";
import { type InboxFilter } from "./TeduhInbox";
import { TeduhReader } from "./TeduhReader";
import { Toast, type ToastState } from "./Toast";
import { createDummyInbox } from "@/lib/dummy-data";
import {
  AVAILABLE_DOMAINS,
  extractOtp,
  generateRandomEmail,
  type EmailMessage,
} from "@/lib/mail-utils";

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
  const [username, setUsername] = useState("teduh.daun101");
  const [domain, setDomain] = useState<string>(AVAILABLE_DOMAINS[0]);
  const [history, setHistory] = useState<string[]>([]);
  const [messages, setMessages] = useState<EmailMessage[]>(() =>
    createDummyInbox()
  );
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
    (id: string) => {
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

  const handleClearInbox = useCallback(() => {
    setMessages([]);
    setSelectedId(null);
    setMobileModalOpen(false);
    setReaderExpanded(false);
    notify("Inbox dikosongkan", "info");
  }, [notify]);

  const handleRestoreDummy = useCallback(() => {
    setMessages(createDummyInbox());
    setFilter("all");
    notify("Contoh email dimuat");
  }, [notify]);

  const handleRefresh = useCallback(() => {
    if (refreshing) return;
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      notify("Inbox diperbarui", "info");
    }, 600);
  }, [notify, refreshing]);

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
            onRefresh={handleRefresh}
            onClearInbox={handleClearInbox}
            onRestoreDummy={handleRestoreDummy}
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
          onDelete={handleDeleteMessage}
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
              onDelete={handleDeleteMessage}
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
