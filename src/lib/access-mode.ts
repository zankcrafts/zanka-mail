export type AccessMode = "public" | "private";

const ACCESS_MODE_KEY = "access_mode";
const CACHE_TTL_MS = 5000;

let cachedMode: { value: AccessMode; expiresAt: number } | null = null;

function getSupabaseRestConfig(): { url: string; serviceKey: string } | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export async function getAccessMode(): Promise<AccessMode> {
  const now = Date.now();
  if (cachedMode && cachedMode.expiresAt > now) {
    return cachedMode.value;
  }

  const config = getSupabaseRestConfig();
  if (!config) {
    return "private";
  }

  try {
    const res = await fetch(
      `${config.url}/rest/v1/app_settings?key=eq.${ACCESS_MODE_KEY}&select=value&limit=1`,
      {
        headers: {
          apikey: config.serviceKey,
          Authorization: `Bearer ${config.serviceKey}`,
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return cachedMode?.value ?? "private";
    }

    const rows = (await res.json()) as { value?: string }[];
    const mode: AccessMode =
      rows[0]?.value === "public" ? "public" : "private";

    cachedMode = { value: mode, expiresAt: now + CACHE_TTL_MS };
    return mode;
  } catch {
    return cachedMode?.value ?? "private";
  }
}

export async function setAccessMode(
  mode: AccessMode
): Promise<{ ok: true; mode: AccessMode } | { ok: false; error: string }> {
  const config = getSupabaseRestConfig();
  if (!config) {
    return {
      ok: false,
      error: "Konfigurasi Supabase server belum lengkap.",
    };
  }

  try {
    const res = await fetch(
      `${config.url}/rest/v1/app_settings?on_conflict=key`,
      {
        method: "POST",
        headers: {
          apikey: config.serviceKey,
          Authorization: `Bearer ${config.serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          key: ACCESS_MODE_KEY,
          value: mode,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        error: `Gagal menyimpan mode (${res.status}): ${text}`,
      };
    }

    cachedMode = { value: mode, expiresAt: Date.now() + CACHE_TTL_MS };
    return { ok: true, mode };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan mode.",
    };
  }
}
