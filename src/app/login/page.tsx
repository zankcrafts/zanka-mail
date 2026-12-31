"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from "lucide-react";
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
        setError(data.error || "Password salah.");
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
    <div className="liquid-bg flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="aurora-orb-cyan absolute -left-24 -top-24 h-80 w-80 rounded-full bg-cyan-400/20 blur-[110px]" />
        <div className="aurora-orb-purple absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-purple-500/22 blur-[125px]" />
        <div className="aurora-orb-cyan absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 rounded-full bg-pink-500/14 blur-[115px]" />
      </div>
      <div className="relative z-10 w-full max-w-sm">
        <div className="ide-gradient-border">
          <div className="ide-email-card p-6 sm:p-7">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="pointer-events-none absolute -inset-4 rounded-full bg-gradient-to-tr from-sky-400/20 via-purple-500/15 to-transparent blur-xl" />
                <ZankaLogo className="relative h-14 w-14" />
              </div>

              <h1 className="mt-4 inline-flex items-center font-mono text-lg font-bold tracking-[0.08em] text-ide-fg">
                <span>ZANKA</span>
                <span className="mx-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#4ade80]" />
                <span className="bg-gradient-to-r from-sky-400 to-purple-400 bg-clip-text text-transparent">
                  MAIL
                </span>
              </h1>

              <p className="mt-1.5 font-mono text-[11.5px] text-ide-comment">
                {`// Private workspace — enter password`}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-medium text-ide-purple"
                >
                  <Lock className="h-3 w-3" />
                  <span>APP_PASSWORD</span>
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
                    placeholder="Masukkan password..."
                    autoFocus
                    autoComplete="current-password"
                    className="h-11 w-full rounded-xl border border-ide-border bg-ide-bg pl-3.5 pr-10 font-mono text-sm text-ide-cyan placeholder:font-sans placeholder:text-ide-comment/70 focus:border-ide-cyan focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                    className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-ide-comment transition-colors hover:bg-ide-elevated hover:text-ide-fg"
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
                  className="rounded-lg border border-ide-pink/35 bg-ide-pink/12 px-3 py-2 font-mono text-xs text-ide-pink"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !password.trim()}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-purple-500 font-mono text-xs font-bold tracking-wider text-white shadow-[0_10px_24px_-10px_rgba(124,124,248,0.65)] transition-all hover:opacity-92 active:scale-[0.99] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                <span>{loading ? "VERIFYING..." : "UNLOCK"}</span>
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 font-mono text-[10.5px] text-ide-comment">
              <ShieldCheck className="h-3.5 w-3.5 text-ide-green" />
              <span>API /api/v1/* tetap aktif via x-api-key</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
