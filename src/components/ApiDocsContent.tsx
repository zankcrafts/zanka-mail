"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

const ENDPOINTS = [
  {
    id: "domains",
    method: "GET",
    path: "/api/v1/domains",
    desc: "Ambil daftar domain aktif.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://YOUR_DOMAIN/api/v1/domains"`,
    response: `{
  "status": "ok",
  "domains": ["zankstore.my.id"]
}`,
  },
  {
    id: "otp",
    method: "GET",
    path: "/api/v1/otp?email={address}",
    desc: "Langsung ambil kode OTP terbaru untuk email tertentu (cocok untuk polling bot).",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://YOUR_DOMAIN/api/v1/otp?email=bot123@zankstore.my.id"`,
    response: `{
  "status": "ok",
  "email": "bot123@zankstore.my.id",
  "found": true,
  "otp": "682998",
  "subject": "682998 is your verification code",
  "from": "no-reply@account.capcut.com",
  "message_id": "...",
  "received_at": "2026-12-22T09:00:00Z"
}`,
  },
  {
    id: "inbox",
    method: "GET",
    path: "/api/v1/inbox?email={address}&limit=20",
    desc: "Ambil seluruh daftar email masuk beserta hasil ekstraksi OTP otomatis.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://YOUR_DOMAIN/api/v1/inbox?email=bot123@zankstore.my.id"`,
    response: `{
  "status": "ok",
  "email": "bot123@zankstore.my.id",
  "count": 1,
  "messages": [
    {
      "id": "...",
      "recipient": "bot123@zankstore.my.id",
      "from": "no-reply@account.capcut.com",
      "subject": "682998 is your verification code",
      "otp": "682998",
      "body_text": "...",
      "body_html": "...",
      "received_at": "2026-12-22T09:00:00Z"
    }
  ]
}`,
  },
  {
    id: "message",
    method: "GET",
    path: "/api/v1/messages/{id}",
    desc: "Detail lengkap satu pesan berdasarkan ID.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://YOUR_DOMAIN/api/v1/messages/MESSAGE_ID"`,
    response: `{
  "status": "ok",
  "id": "...",
  "subject": "...",
  "otp": "...",
  "body_text": "...",
  "body_html": "..."
}`,
  },
  {
    id: "delete",
    method: "DELETE",
    path: "/api/v1/messages/{id}",
    desc: "Hapus pesan berdasarkan ID setelah OTP selesai digunakan.",
    curl: `curl -X DELETE -H "x-api-key: YOUR_API_KEY" \\
  "https://YOUR_DOMAIN/api/v1/messages/MESSAGE_ID"`,
    response: `{
  "status": "ok",
  "deleted": true,
  "id": "..."
}`,
  },
];

const PYTHON_EXAMPLE = `import time, random, string, requests

BASE_URL = "https://YOUR_DOMAIN"
API_KEY = "YOUR_API_KEY"
HEADERS = {"x-api-key": API_KEY}

# 1. Buat email acak (Catch-All langsung aktif, tidak perlu API create)
slug = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
email = f"bot.{slug}@zankstore.my.id"
print("Email aktif:", email)

# 2. Polling OTP setiap 3 detik
for _ in range(20):
    r = requests.get(f"{BASE_URL}/api/v1/otp", params={"email": email}, headers=HEADERS)
    data = r.json()
    if data.get("found"):
        print("OTP masuk:", data["otp"])
        break
    time.sleep(3)`;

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
      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ide-comment transition-colors hover:bg-ide-elevated hover:text-ide-green"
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
      <div className="border-b border-ide-border pb-5">
        <h1 className="font-mono text-lg font-bold text-ide-purple">
          <span className="text-ide-comment">#</span> Zanka Mail API v1
        </h1>
        <p className="mt-1.5 text-xs text-ide-comment">
          Semua endpoint terhubung langsung ke Supabase dan dilindungi oleh
          tabel <code className="text-ide-cyan">public.api_keys</code>.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-ide-border bg-ide-panel px-3.5 py-2.5 font-mono text-xs">
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-ide-amber" />
          <span className="text-ide-comment">Header:</span>
          <code className="text-ide-cyan">x-api-key: YOUR_API_KEY</code>
          <span className="text-ide-comment">atau</span>
          <code className="text-ide-green">Authorization: Bearer YOUR_API_KEY</code>
        </div>
      </div>

      <div className="divide-y divide-ide-border">
        {ENDPOINTS.map((ep) => (
          <section key={ep.id} className="space-y-3 py-6">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span
                className={`rounded border px-2 py-0.5 font-semibold ${
                  ep.method === "DELETE"
                    ? "border-ide-pink/35 bg-ide-pink/12 text-ide-pink"
                    : "border-ide-green/35 bg-ide-green/12 text-ide-green"
                }`}
              >
                {ep.method}
              </span>
              <span className="text-ide-cyan">{ep.path}</span>
            </div>

            <p className="text-xs text-ide-comment">{ep.desc}</p>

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

        <section className="space-y-3 py-6">
          <h2 className="font-mono text-sm font-bold text-ide-purple">
            <span className="text-ide-comment">##</span> Contoh Otomasi Python
          </h2>
          <div className="flex items-start justify-between gap-2 rounded-xl border border-ide-border bg-ide-panel px-4 py-3">
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-ide-fg">
              <code>{PYTHON_EXAMPLE}</code>
            </pre>
            <CopyIconButton text={PYTHON_EXAMPLE} />
          </div>
        </section>
      </div>
    </div>
  );
}
