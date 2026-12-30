import { NextResponse } from "next/server";
import { getActiveEmailDomains } from "@/lib/cloudflare-domains";
import { authenticateApiRequest } from "@/lib/server-supabase";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth.ok) return auth.response;

  const domains = await getActiveEmailDomains();

  return NextResponse.json({
    status: "ok",
    domains,
  });
}
