"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const ENDPOINTS = [
  {
    id: "domains",
    method: "GET",
    path: "/api/v1/domains",
    curl: `curl "http://localhost:3000/api/v1/domains"`,
    response: `{
  "domains": ["domain1.my.id", "domain2.site", "domain3.online"]
}`,
  },
  {
    id: "inbox",
    method: "GET",
    path: "/api/v1/inbox?email={address}",
    curl: `curl "http://localhost:3000/api/v1/inbox?email=teduh.daun101@domain1.my.id"`,
    response: `{
  "count": 2,
  "messages": [
    {
      "id": "msg-otp-01",
      "from": "no-reply@ruangkerja.app",
      "subject": "Kode Verifikasi Masuk (OTP) — 482910",
      "otp": "482910"
    }
  ]
}`,
  },
  {
    id: "message",
    method: "GET",
    path: "/api/v1/messages/{id}",
    curl: `curl "http://localhost:3000/api/v1/messages/msg-otp-01"`,
    response: `{
  "id": "msg-otp-01",
  "otp": "482910",
  "body": "Silakan masukkan kode verifikasi: 482910"
}`,
  },
];

function CopyIconButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore failure
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Salin"
      aria-label="Salin"
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-accent-soft hover:text-accent"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-accent" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function ApiDocsContent() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-inbox-border pb-4">
        <h1 className="text-base font-bold tracking-tight text-foreground">
          API Docs
        </h1>
        <div className="flex items-center gap-1.5 rounded-full border border-inbox-border bg-inbox px-3 py-1">
          <code className="font-mono text-xs text-accent">
            http://localhost:3000/api/v1
          </code>
          <CopyIconButton text="http://localhost:3000/api/v1" />
        </div>
      </div>

      <div className="divide-y divide-inbox-border">
        {ENDPOINTS.map((ep) => (
          <section key={ep.id} className="space-y-3 py-6">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent">
                {ep.method}
              </span>
              <span className="text-foreground">{ep.path}</span>
            </div>

            <div className="flex items-start justify-between gap-2 rounded-2xl border border-inbox-border bg-inbox px-4 py-3">
              <pre className="overflow-x-auto font-mono text-xs text-foreground">
                <code>{ep.curl}</code>
              </pre>
              <CopyIconButton text={ep.curl} />
            </div>

            <div className="flex items-start justify-between gap-2 rounded-2xl border border-sidebar-border bg-sidebar px-4 py-3">
              <pre className="overflow-x-auto font-mono text-xs text-foreground/90">
                <code>{ep.response}</code>
              </pre>
              <CopyIconButton text={ep.response} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
