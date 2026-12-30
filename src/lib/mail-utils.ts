export const AVAILABLE_DOMAINS = [
  "zankstore.my.id",
] as const;

export type DomainOption = (typeof AVAILABLE_DOMAINS)[number];

export interface EmailMessage {
  id: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  preview: string;
  receivedAt: string;
  body: string;
  bodyHtml?: string;
  unread: boolean;
}

const ADJECTIVES = [
  "teduh",
  "tenang",
  "sejuk",
  "sunyi",
  "embun",
  "senja",
  "pagi",
  "awan",
  "rimba",
  "bening",
  "damai",
  "angin",
];

const NOUNS = [
  "daun",
  "telaga",
  "bukit",
  "cemara",
  "lembah",
  "kaca",
  "mentari",
  "bintang",
  "langit",
  "ombak",
  "fajar",
  "kertas",
];

export function generateRandomUsername(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}.${noun}${num}`;
}

export function generateRandomEmail(
  domain?: string,
  allowedDomains: readonly string[] = AVAILABLE_DOMAINS
): {
  username: string;
  domain: string;
  address: string;
} {
  const pool = allowedDomains.length > 0 ? allowedDomains : AVAILABLE_DOMAINS;
  const chosenDomain =
    domain && pool.includes(domain)
      ? domain
      : pool[Math.floor(Math.random() * pool.length)];
  const username = generateRandomUsername();
  return {
    username,
    domain: chosenDomain,
    address: `${username}@${chosenDomain}`,
  };
}

export function sanitizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "");
}

/**
 * Smart paste helper: if user pastes a full email address (e.g. "budi@domain2.site"),
 * split username and domain so the UI can select the matching domain automatically.
 */
export function parseEmailInput(
  raw: string,
  currentDomain: string,
  allowedDomains: readonly string[] = AVAILABLE_DOMAINS
): {
  username: string;
  domain: string;
  matchedDomain: boolean;
  wasFullEmail: boolean;
  pastedDomain?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed.includes("@")) {
    return {
      username: sanitizeUsername(trimmed),
      domain: currentDomain,
      matchedDomain: false,
      wasFullEmail: false,
    };
  }

  const [localPart, ...rest] = trimmed.split("@");
  const domainPart = rest.join("@").trim().toLowerCase();
  const username = sanitizeUsername(localPart);

  const exactMatch = allowedDomains.find(
    (d) => d.toLowerCase() === domainPart
  );

  return {
    username,
    domain: exactMatch ?? currentDomain,
    matchedDomain: Boolean(exactMatch),
    wasFullEmail: true,
    pastedDomain: domainPart || undefined,
  };
}

/**
 * Detects a 4 to 8 digit OTP code inside email subject or body.
 */
export function extractOtp(text: string): string | null {
  // Prioritize codes that appear near OTP/verification keywords
  const keywordMatch = text.match(
    /(?:otp|kode|code|verifikasi|verification|pin|token)[^\d]{0,30}\b(\d{4,8})\b/i
  );
  if (keywordMatch?.[1]) {
    return keywordMatch[1];
  }

  // Fallback: standalone 6-digit number (ignore common years)
  const sixDigitMatch = text.match(/\b(\d{6})\b/);
  if (sixDigitMatch?.[1]) {
    return sixDigitMatch[1];
  }

  return null;
}
