import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { EmailMessage } from "./mail-utils";

export interface SupabaseEmailRow {
  id: string | number;
  recipient: string;
  sender: string;
  subject: string | null;
  body_text: string | null;
  body_html: string | null;
  created_at?: string | null;
}

const rawSupabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/rest\/v1$/i, "");
const supabaseUrl = rawSupabaseUrl || undefined;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const supabase: SupabaseClient | null =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export function parseSender(rawSender: string): {
  name: string;
  address: string;
} {
  const cleaned = (rawSender || "").trim();
  const angleMatch = cleaned.match(/^(.*?)\s*<([^>]+)>$/);
  if (angleMatch) {
    const name = angleMatch[1].replace(/^["']|["']$/g, "").trim();
    const address = angleMatch[2].trim();
    return {
      name: name || address.split("@")[0] || "Pengirim",
      address,
    };
  }
  if (cleaned.includes("@")) {
    return {
      name: cleaned.split("@")[0] || cleaned,
      address: cleaned,
    };
  }
  return {
    name: cleaned || "Pengirim",
    address: cleaned,
  };
}

export function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return "Baru saja";
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return "Baru saja";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return "Baru saja";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}j lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}h lalu`;

  return new Date(isoDate).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function mapSupabaseEmailToMessage(
  row: SupabaseEmailRow,
  unread = false
): EmailMessage {
  const { name, address } = parseSender(row.sender);
  const plainBody =
    row.body_text?.trim() ||
    (row.body_html ? stripHtml(row.body_html) : "") ||
    "(Isi email kosong)";

  return {
    id: String(row.id),
    fromName: name,
    fromAddress: address,
    subject: row.subject?.trim() || "(Tanpa Subjek)",
    preview: plainBody.replace(/\s+/g, " ").slice(0, 120),
    receivedAt: formatRelativeTime(row.created_at),
    unread,
    body: plainBody,
    bodyHtml: row.body_html?.trim() || undefined,
  };
}
