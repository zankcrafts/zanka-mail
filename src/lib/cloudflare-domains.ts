import { AVAILABLE_DOMAINS } from "./mail-utils";

interface CloudflareZone {
  id: string;
  name: string;
  status: string;
}

interface CloudflareListZonesResponse {
  success: boolean;
  result?: CloudflareZone[];
}

interface CloudflareEmailRoutingResponse {
  success: boolean;
  result?: {
    enabled?: boolean;
  };
}

interface CloudflareCatchAllAction {
  type?: string;
  value?: string[];
}

interface CloudflareCatchAllResponse {
  success: boolean;
  result?: {
    enabled?: boolean;
    actions?: CloudflareCatchAllAction[];
  };
}

export function getFallbackDomains(): string[] {
  const raw = process.env.FALLBACK_DOMAINS?.trim();
  if (raw) {
    const parsed = Array.from(
      new Set(
        raw
          .split(",")
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean)
      )
    );
    if (parsed.length > 0) {
      return parsed;
    }
  }

  return [...AVAILABLE_DOMAINS];
}

async function isZoneRoutedForTempMail(
  zoneId: string,
  token: string
): Promise<boolean> {
  // 1. Check catch-all rule (works with Email Routing Rules: Read permission)
  const catchAllRes = await fetch(
    `https://api.cloudflare.com/client/v4/zones/${zoneId}/email/routing/rules/catch_all`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      next: { revalidate: 300 },
    }
  );

  if (catchAllRes.ok) {
    const catchAllData =
      (await catchAllRes.json()) as CloudflareCatchAllResponse;
    if (catchAllData.success && catchAllData.result?.enabled === true) {
      const actions = catchAllData.result.actions ?? [];
      const routesToWorker = actions.some(
        (action) =>
          action.type === "worker" &&
          Array.isArray(action.value) &&
          action.value.length > 0
      );
      if (routesToWorker) {
        return true;
      }
    }
    return false;
  }

  // 2. Fallback: check Email Routing status endpoint (if token has Email Routing Settings: Read)
  const routingRes = await fetch(
    `https://api.cloudflare.com/client/v4/zones/${zoneId}/email/routing`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      next: { revalidate: 300 },
    }
  );

  if (!routingRes.ok) {
    return false;
  }

  const routingData =
    (await routingRes.json()) as CloudflareEmailRoutingResponse;

  return routingData.success && routingData.result?.enabled === true;
}

export async function getActiveEmailDomains(): Promise<string[]> {
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!token) {
    return getFallbackDomains();
  }

  try {
    const zonesRes = await fetch(
      "https://api.cloudflare.com/client/v4/zones?status=active&per_page=50",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        next: { revalidate: 300 },
      }
    );

    if (!zonesRes.ok) {
      console.warn(
        `[cloudflare-domains] Gagal mengambil zones (${zonesRes.status}), menggunakan fallback.`
      );
      return getFallbackDomains();
    }

    const zonesData = (await zonesRes.json()) as CloudflareListZonesResponse;
    if (!zonesData.success || !Array.isArray(zonesData.result)) {
      console.warn(
        "[cloudflare-domains] Respons zones tidak valid, menggunakan fallback."
      );
      return getFallbackDomains();
    }

    const routingChecks = await Promise.all(
      zonesData.result.map(async (zone) => {
        try {
          const enabled = await isZoneRoutedForTempMail(zone.id, token);
          return enabled ? zone.name.trim().toLowerCase() : null;
        } catch {
          return null;
        }
      })
    );

    const activeDomains = Array.from(
      new Set(routingChecks.filter((d): d is string => Boolean(d)))
    ).sort((a, b) => a.localeCompare(b));

    if (activeDomains.length === 0) {
      return getFallbackDomains();
    }

    return activeDomains;
  } catch (error) {
    console.warn(
      "[cloudflare-domains] Error menghubungi Cloudflare API, menggunakan fallback:",
      error
    );
    return getFallbackDomains();
  }
}
