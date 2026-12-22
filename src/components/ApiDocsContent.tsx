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
  "domains": ["zankstore.my.id"]
}`,
  },
  {
    id: "inbox",
    method: "GET",
    path: "/api/v1/inbox?email={address}",
    curl: `curl "http://localhost:3000/api/v1/inbox?email=nama@zankstore.my.id"`,
    response: `{
  "count": 0,
  "messages": []
}`,
  },
  {
    id: "message",
    method: "GET",
    path: "/api/v1/messages/{id}",
    curl: `curl "http://localhost:3000/api/v1/messages/{id}"`,
    response: `{
  "id": "...",
  "recipient": "nama@zankstore.my.id",
  "sender": "sender@example.com",
  "subject": "...",
  "body_text": "...",
  "body_html": "..."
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
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-ide-comment transition-colors hover:bg-ide-elevated hover:text-ide-green"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-ide-green" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function ApiDocsContent() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ide-border pb-4">
        <h1 className="font-mono text-base font-bold text-ide-purple">
          <span className="text-ide-comment">#</span> API Reference
        </h1>
        <div className="flex items-center gap-1.5 rounded-lg border border-ide-border bg-ide-panel px-3 py-1">
          <code className="font-mono text-xs text-ide-cyan">
            http://localhost:3000/api/v1
          </code>
          <CopyIconButton text="http://localhost:3000/api/v1" />
        </div>
      </div>

      <div className="divide-y divide-ide-border">
        {ENDPOINTS.map((ep) => (
          <section key={ep.id} className="space-y-3 py-6">
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="rounded border border-ide-green/35 bg-ide-green/12 px-2 py-0.5 font-semibold text-ide-green">
                {ep.method}
              </span>
              <span className="text-ide-cyan">{ep.path}</span>
            </div>

            <div className="flex items-start justify-between gap-2 rounded-xl border border-ide-border bg-ide-panel px-4 py-3">
              <pre className="overflow-x-auto font-mono text-xs text-ide-amber">
                <code>{ep.curl}</code>
              </pre>
              <CopyIconButton text={ep.curl} />
            </div>

            <div className="flex items-start justify-between gap-2 rounded-xl border border-ide-border bg-ide-main px-4 py-3">
              <pre className="overflow-x-auto font-mono text-xs text-ide-fg">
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
