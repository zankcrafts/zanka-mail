import { connection, NextResponse } from "next/server";
import { getActiveEmailDomains } from "@/lib/cloudflare-domains";

export async function GET() {
  await connection();
  const domains = await getActiveEmailDomains();

  return NextResponse.json(
    {
      status: "ok",
      domains,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
      },
    }
  );
}
