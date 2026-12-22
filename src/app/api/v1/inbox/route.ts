import { NextResponse } from "next/server";
import { extractOtp } from "@/lib/mail-utils";
import { authenticateApiRequest } from "@/lib/server-supabase";
import { parseSender } from "@/lib/supabase";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const email = url.searchParams.get("email")?.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      {
        status: "error",
        error: "Parameter query 'email' wajib diisi (contoh: ?email=bot1@zankstore.my.id).",
      },
      { status: 400 }
    );
  }

  const limitParam = Number(url.searchParams.get("limit") || "20");
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(Math.trunc(limitParam), 1), 100)
    : 20;

  const { data, error } = await auth.supabase
    .from("emails")
    .select("id, recipient, sender, subject, body_text, body_html, created_at")
    .ilike("recipient", email)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json(
      { status: "error", error: error.message },
      { status: 500 }
    );
  }

  const messages = (data ?? []).map((row) => {
    const sender = parseSender(row.sender ?? "");
    const subject = row.subject?.trim() || "(Tanpa Subjek)";
    const text = row.body_text ?? "";
    const otp = extractOtp(`${subject}\n${text}`);

    return {
      id: row.id,
      recipient: row.recipient,
      from: row.sender,
      from_name: sender.name,
      from_address: sender.address,
      subject,
      otp,
      body_text: text,
      body_html: row.body_html ?? "",
      received_at: row.created_at ?? null,
    };
  });

  return NextResponse.json({
    status: "ok",
    email,
    count: messages.length,
    messages,
  });
}
