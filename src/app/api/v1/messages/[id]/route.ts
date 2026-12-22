import { NextResponse } from "next/server";
import { extractOtp } from "@/lib/mail-utils";
import { authenticateApiRequest } from "@/lib/server-supabase";
import { parseSender } from "@/lib/supabase";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateApiRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { status: "error", error: "ID pesan tidak valid." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("emails")
    .select("id, recipient, sender, subject, body_text, body_html, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { status: "error", error: error.message },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { status: "error", error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  const sender = parseSender(data.sender ?? "");
  const subject = data.subject?.trim() || "(Tanpa Subjek)";
  const text = data.body_text ?? "";

  return NextResponse.json({
    status: "ok",
    id: data.id,
    recipient: data.recipient,
    from: data.sender,
    from_name: sender.name,
    from_address: sender.address,
    subject,
    otp: extractOtp(`${subject}\n${text}`),
    body_text: text,
    body_html: data.body_html ?? "",
    received_at: data.created_at ?? null,
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateApiRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { status: "error", error: "ID pesan tidak valid." },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase.from("emails").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { status: "error", error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    status: "ok",
    deleted: true,
    id,
  });
}
