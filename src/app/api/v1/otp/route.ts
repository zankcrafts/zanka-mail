import { NextResponse } from "next/server";
import { extractOtp } from "@/lib/mail-utils";
import { authenticateApiRequest } from "@/lib/server-supabase";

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

  const { data, error } = await auth.supabase
    .from("emails")
    .select("id, recipient, sender, subject, body_text, created_at")
    .ilike("recipient", email)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    return NextResponse.json(
      { status: "error", error: error.message },
      { status: 500 }
    );
  }

  for (const row of data ?? []) {
    const subject = row.subject?.trim() || "";
    const text = row.body_text ?? "";
    const otp = extractOtp(`${subject}\n${text}`);
    if (otp) {
      return NextResponse.json({
        status: "ok",
        email,
        found: true,
        otp,
        subject,
        from: row.sender,
        message_id: row.id,
        received_at: row.created_at ?? null,
      });
    }
  }

  return NextResponse.json({
    status: "ok",
    email,
    found: false,
    otp: null,
  });
}
