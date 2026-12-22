import { NextResponse } from "next/server";
import { AVAILABLE_DOMAINS } from "@/lib/mail-utils";
import { authenticateApiRequest } from "@/lib/server-supabase";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    status: "ok",
    domains: [...AVAILABLE_DOMAINS],
  });
}
