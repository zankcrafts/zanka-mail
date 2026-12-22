import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export function getServerSupabase(): SupabaseClient | null {
  const rawUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "");

  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!rawUrl || !serviceRoleKey) {
    return null;
  }

  return createClient(rawUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function extractApiKey(request: Request): string | null {
  const headerKey = request.headers.get("x-api-key")?.trim();
  if (headerKey) return headerKey;

  const authHeader = request.headers.get("authorization")?.trim();
  if (authHeader && /^bearer\s+/i.test(authHeader)) {
    const token = authHeader.replace(/^bearer\s+/i, "").trim();
    if (token) return token;
  }

  const url = new URL(request.url);
  const queryKey = url.searchParams.get("api_key")?.trim();
  if (queryKey) return queryKey;

  return null;
}

export async function authenticateApiRequest(request: Request): Promise<
  | { ok: true; supabase: SupabaseClient; keyName: string }
  | { ok: false; response: NextResponse }
> {
  const supabase = getServerSupabase();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          status: "error",
          error:
            "Server Supabase belum dikonfigurasi (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY kosong).",
        },
        { status: 500 }
      ),
    };
  }

  const apiKey = extractApiKey(request);
  if (!apiKey) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          status: "error",
          error:
            "API key diperlukan. Kirim melalui header 'x-api-key' atau 'Authorization: Bearer <API_KEY>'.",
        },
        { status: 401 }
      ),
    };
  }

  const { data, error } = await supabase
    .from("api_keys")
    .select("id, name, is_active")
    .eq("key", apiKey)
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          status: "error",
          error: "Gagal memverifikasi API key di server.",
        },
        { status: 500 }
      ),
    };
  }

  if (!data || !data.is_active) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          status: "error",
          error: "API key tidak valid atau sudah dinonaktifkan.",
        },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    supabase,
    keyName: data.name,
  };
}
