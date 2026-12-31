import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getActiveEmailDomains } from "@/lib/cloudflare-domains";
import {
  generatePersonLocalPart,
  isValidEmailAddress,
  normalizeEmailAddress,
} from "@/lib/random-name";
import { getServerSupabase } from "@/lib/server-supabase";

const MAX_ATTEMPTS = 25;
const MAX_EXCLUDE = 200;

interface GenerateRequestBody {
  domain?: unknown;
  exclude?: unknown;
}

function getAnonSupabase() {
  const rawUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "");

  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

  if (!rawUrl || !anonKey) {
    return null;
  }

  return createClient(rawUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isMissingRelationOrFunctionError(
  code?: string,
  message?: string
): boolean {
  const normalizedCode = (code || "").toUpperCase();
  const normalizedMsg = (message || "").toLowerCase();

  return (
    normalizedCode === "42P01" || // undefined_table
    normalizedCode === "42883" || // undefined_function
    normalizedCode === "PGRST205" || // PostgREST table not found in schema cache
    normalizedCode === "PGRST202" || // PostgREST function not found in schema cache
    normalizedMsg.includes("does not exist") ||
    normalizedMsg.includes("could not find the table") ||
    normalizedMsg.includes("could not find the function")
  );
}

export async function POST(request: Request) {
  let body: GenerateRequestBody = {};
  try {
    const parsed = (await request.json()) as unknown;
    if (parsed && typeof parsed === "object") {
      body = parsed as GenerateRequestBody;
    }
  } catch {
    // Allow empty body — fallback to first active domain
  }

  const allowedDomains = await getActiveEmailDomains();
  const requestedDomain =
    typeof body.domain === "string" ? body.domain.trim().toLowerCase() : "";

  const validDomain = allowedDomains.includes(requestedDomain)
    ? requestedDomain
    : allowedDomains[0];

  const excludeSet = new Set<string>();
  if (Array.isArray(body.exclude)) {
    for (const item of body.exclude.slice(-MAX_EXCLUDE)) {
      if (typeof item === "string") {
        const cleaned = normalizeEmailAddress(item);
        if (cleaned) excludeSet.add(cleaned);
      }
    }
  }

  const serviceClient = getServerSupabase();
  const anonClient = getAnonSupabase();
  let useServiceRole = Boolean(serviceClient);
  let useLocalOnly = !serviceClient && !anonClient;
  let lastCandidate = "";

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const localPart = generatePersonLocalPart(attempt);
    const candidate = normalizeEmailAddress(`${localPart}@${validDomain}`);

    if (!isValidEmailAddress(candidate)) {
      continue;
    }
    if (excludeSet.has(candidate)) {
      continue;
    }

    lastCandidate = candidate;

    if (useLocalOnly) {
      return NextResponse.json(
        { address: candidate, dedupMode: "local-only" as const },
        {
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }

    if (useServiceRole && serviceClient) {
      const { error } = await serviceClient
        .from("used_addresses")
        .insert({ address: candidate });

      if (!error) {
        return NextResponse.json(
          { address: candidate, dedupMode: "global" as const },
          {
            headers: { "Cache-Control": "private, no-store" },
          }
        );
      }

      if (error.code === "23505") {
        // Unique violation: already claimed globally, retry next candidate
        continue;
      }

      if (error.code === "42501" && anonClient) {
        // service_role lacks direct table grant; fall back to security-definer RPC
        useServiceRole = false;
      } else if (isMissingRelationOrFunctionError(error.code, error.message)) {
        useLocalOnly = true;
        return NextResponse.json(
          { address: candidate, dedupMode: "local-only" as const },
          {
            headers: { "Cache-Control": "private, no-store" },
          }
        );
      } else {
        console.warn(
          "[address/generate] Gagal mengklaim alamat via service role, fallback lokal:",
          error.message
        );
        useLocalOnly = true;
        return NextResponse.json(
          { address: candidate, dedupMode: "local-only" as const },
          {
            headers: { "Cache-Control": "private, no-store" },
          }
        );
      }
    }

    if (anonClient) {
      const { data, error } = await anonClient.rpc("claim_email_address", {
        target_address: candidate,
      });

      if (!error && data === true) {
        return NextResponse.json(
          { address: candidate, dedupMode: "global" as const },
          {
            headers: { "Cache-Control": "private, no-store" },
          }
        );
      }

      if (!error && data === false) {
        // Already claimed globally or invalid, retry next candidate
        continue;
      }

      if (
        error &&
        isMissingRelationOrFunctionError(error.code, error.message)
      ) {
        useLocalOnly = true;
        return NextResponse.json(
          { address: candidate, dedupMode: "local-only" as const },
          {
            headers: { "Cache-Control": "private, no-store" },
          }
        );
      }

      console.warn(
        "[address/generate] Gagal mengklaim alamat via RPC anon, fallback lokal:",
        error?.message
      );
      useLocalOnly = true;
      return NextResponse.json(
        { address: candidate, dedupMode: "local-only" as const },
        {
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }
  }

  // Final guaranteed unique fallback with base36 suffix
  const fallbackAddress =
    lastCandidate ||
    normalizeEmailAddress(`${generatePersonLocalPart(MAX_ATTEMPTS)}@${validDomain}`);

  return NextResponse.json(
    { address: fallbackAddress, dedupMode: "local-only" as const },
    {
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}
