"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, LogIn } from "lucide-react";
import { ZankaLogo } from "@/components/ZankaLogo";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setError(data.error || "Kata sandi salah.");
        setLoading(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next");
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/";

      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Gagal menghubungi server.");
      setLoading(false);
    }
  };

  return (
    <div className="glacier-bg relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Soft floating glacier bubbles */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="animate-bubble-1 absolute -left-20 -top-16 h-80 w-80 rounded-full bg-[#bae6fd]/50 blur-3xl" />
        <div className="animate-bubble-2 absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#7dd3fc]/40 blur-3xl" />
        <div className="animate-bubble-3 absolute left-1/3 top-1/3 h-40 w-40 rounded-full border border-white/70 bg-white/30" />
      </div>

      <div className="glacier-glass relative z-10 w-full max-w-sm rounded-3xl p-7 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="animate-gentle-bob">
            <ZankaLogo className="h-16 w-16 drop-shadow-md" />
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Zanka Mail
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Masukkan kata sandi untuk membuka kotak masuk pribadi.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Lock className="h-3.5 w-3.5 text-sky-600" />
              <span>Kata Sandi</span>
            </label>

            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan kata sandi..."
                autoFocus
                autoComplete="current-password"
                className="h-11 w-full rounded-2xl border border-sky-200 bg-white/85 pl-4 pr-11 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }
                className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-sky-50 hover:text-sky-700"
              >
                {showPassword ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sky-600 text-sm font-semibold text-white shadow-md shadow-sky-200/80 transition-all hover:bg-sky-700 active:scale-[0.99] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "Memeriksa..." : "Masuk"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
