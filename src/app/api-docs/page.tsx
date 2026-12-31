import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ApiDocsContent } from "@/components/ApiDocsContent";

export const metadata: Metadata = {
  title: "Panduan API — Zanka Mail",
  description:
    "Dokumentasi REST API untuk mengambil daftar domain aktif, kotak masuk, dan kode OTP secara otomatis.",
};

export default function ApiDocsPage() {
  return (
    <div className="glacier-dark-bg relative flex min-h-[100dvh] flex-col">
      <Header />
      <main className="relative z-10 flex-1 pb-10">
        <ApiDocsContent />
      </main>
    </div>
  );
}
