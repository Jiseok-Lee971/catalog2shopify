/**
 * Minimal Upstash Redis REST client (no SDK).
 *
 * Accepts both Upstash's own env names and the names injected by the Vercel
 * Marketplace Upstash integration (KV_REST_API_*). Returns null when Redis is
 * not configured or the call fails, so callers can degrade gracefully instead
 * of blocking users.
 */
function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export async function redisPipeline(
  commands: (string | number)[][]
): Promise<unknown[] | null> {
  const config = getRedisConfig();
  if (!config || commands.length === 0) return null;

  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) {
      console.error("[redis] pipeline HTTP error:", response.status);
      return null;
    }

    const results = (await response.json()) as {
      result?: unknown;
      error?: string;
    }[];
    if (!Array.isArray(results) || results.some((r) => r?.error)) {
      console.error("[redis] pipeline command error:", results);
      return null;
    }
    return results.map((r) => r.result);
  } catch (error) {
    console.error("[redis] pipeline failed:", error);
    return null;
  }
}
