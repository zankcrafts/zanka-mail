"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

const ENDPOINTS = [
  {
    id: "domains",
    method: "GET",
    path: "/api/v1/domains",
    desc: "Ambil daftar domain aktif yang terhubung ke Email Routing Cloudflare.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://zanka-mail.vercel.app/api/v1/domains"`,
    response: `{
  "status": "ok",
  "domains": ["store-id.cv", "store-id.tech", "zankstore.my.id"]
}`,
  },
  {
    id: "otp",
    method: "GET",
    path: "/api/v1/otp?email={alamat}",
    desc: "Langsung ambil kode OTP terbaru untuk email tertentu.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://zanka-mail.vercel.app/api/v1/otp?email=tes@zankstore.my.id"`,
    response: `{
  "status": "ok",
  "email": "tes@zankstore.my.id",
  "found": true,
  "otp": "682998",
  "subject": "682998 is your verification code",
  "from": "no-reply@account.capcut.com"
}`,
  },
  {
    id: "inbox",
    method: "GET",
    path: "/api/v1/inbox?email={alamat}&limit=20",
    desc: "Ambil seluruh daftar pesan masuk beserta kode OTP yang terdeteksi.",
    curl: `curl -H "x-api-key: YOUR_API_KEY" \\
  "https://zanka-mail.vercel.app/api/v1/inbox?email=tes@zankstore.my.id"`,
    response: `{
  "status": "ok",
  "email": "tes@zankstore.my.id",
  "count": 1,
  "messages": [...]
}`,
  },
  {
    id: "delete",
    method: "DELETE",
    path: "/api/v1/messages/{id}",
    desc: "Hapus pesan berdasarkan ID setelah kode OTP selesai digunakan.",
    curl: `curl -X DELETE -H "x-api-key: YOUR_API_KEY" \\
  "https://zanka-mail.vercel.app/api/v1/messages/MESSAGE_ID"`,
    response: `{
  "status": "ok",
  "deleted": true,
  "id": "MESSAGE_ID"
}`,
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore copy failure
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Salin"
      aria-label="Salin"
      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/15 bg-white/[0.06] text-slate-300 transition-colors hover:bg-sky-400/15 hover:text-sky-200"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-400" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function ApiDocsContent() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="glacier-dark-glass rounded-3xl p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-50">
          Panduan API
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Gunakan endpoint berikut untuk mengintegrasikan Zanka Mail dengan bot
          atau aplikasi otomatis Anda.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-sky-300/25 bg-sky-500/10 px-4 py-3 text-xs font-medium text-slate-200">
          <KeyRound className="h-4 w-4 shrink-0 text-sky-300" />
          <span>Header wajib:</span>
          <span className="rounded-full bg-sky-400/20 px-2.5 py-0.5 font-mono text-sky-200">
            x-api-key: YOUR_API_KEY
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {ENDPOINTS.map((ep) => (
          <section
            key={ep.id}
            className="glacier-dark-glass rounded-3xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                  ep.method === "DELETE"
                    ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35"
                    : "bg-sky-400/20 text-sky-200 ring-1 ring-sky-300/35"
                }`}
              >
                {ep.method}
              </span>
              <span className="font-semibold text-slate-100">{ep.path}</span>
            </div>

            <p className="mt-2 text-sm text-slate-400">{ep.desc}</p>

            <div className="mt-4 space-y-3">
              <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-200/10 bg-slate-950/55 p-3.5">
                <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-sky-200">
                  <code>{ep.curl}</code>
                </pre>
                <CopyButton text={ep.curl} />
              </div>

              <div className="flex items-start justify-between gap-2 rounded-2xl border border-sky-200/10 bg-slate-950/40 p-3.5">
                <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
                  <code>{ep.response}</code>
                </pre>
                <CopyButton text={ep.response} />
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
