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
    <div className="glacier-dark-bg relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Calm dark glacier corner orbs */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -left-28 -top-24 h-[28rem] w-[28rem] animate-[glacier-orb-float_16s_ease-in-out_infinite] rounded-full blur-3xl motion-reduce:animate-none"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.13) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-28 -right-24 h-[28rem] w-[28rem] animate-[glacier-orb-float_18s_ease-in-out_-4s_infinite] rounded-full blur-3xl motion-reduce:animate-none"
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

      <div className="glacier-dark-glass relative z-10 w-full max-w-sm rounded-3xl p-7 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="animate-gentle-bob">
            <ZankaLogo size={76} showText={false} />
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-50">
            Zanka <span className="text-sky-400">Mail</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Masukkan kata sandi untuk membuka kotak masuk pribadi.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-sky-300"
            >
              <Lock className="h-3.5 w-3.5" />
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
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] pl-4 pr-11 text-sm font-medium text-slate-50 placeholder:text-slate-500 focus:border-white/[0.2] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }
                className="absolute right-2.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-sky-200"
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
              className="rounded-2xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password.trim()}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 text-sm font-semibold text-slate-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.35),0_8px_24px_rgba(56,189,248,0.22)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? "Memeriksa..." : "Masuk"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
