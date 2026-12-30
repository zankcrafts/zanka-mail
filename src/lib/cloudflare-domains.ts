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
          const routingRes = await fetch(
            `https://api.cloudflare.com/client/v4/zones/${zone.id}/email/routing`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              next: { revalidate: 300 },
            }
          );

          if (!routingRes.ok) {
            return null;
          }

          const routingData =
            (await routingRes.json()) as CloudflareEmailRoutingResponse;

          if (routingData.success && routingData.result?.enabled === true) {
            return zone.name.trim().toLowerCase();
          }

          return null;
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
