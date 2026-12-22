import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ApiDocsContent } from "@/components/ApiDocsContent";

export const metadata: Metadata = {
  title: "API Docs — Zanka Mail",
  description:
    "Dokumentasi REST API sederhana untuk mengambil daftar domain, kotak masuk, dan isi pesan email sementara.",
};

export default function ApiDocsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <ApiDocsContent />
      </main>

      <footer className="border-t border-border-subtle bg-surface/60">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-text-muted sm:flex-row sm:px-6">
          <p>TeduhMail API Docs — Spesifikasi awal untuk integrasi backend.</p>
          <p className="font-mono">v1.0 (dummy)</p>
        </div>
      </footer>
    </div>
  );
}
