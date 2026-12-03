import { redisPipeline } from "./redis";

export interface RateLimitRule {
  key: string;
  limit: number;
  windowSec: number;
}

export interface RateLimitResult {
  ok: boolean;
  retryAfterSec: number;
}

// Fallback when Redis is not configured: per-instance memory. Weaker (each
// serverless instance counts separately) but still stops a single scripted loop.
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_MEMORY_KEYS = 10_000;

function hitMemoryBucket(bucketKey: string, resetAt: number, now: number) {
  if (memoryBuckets.size > MAX_MEMORY_KEYS) {
    for (const [key, entry] of memoryBuckets) {
      if (entry.resetAt <= now) memoryBuckets.delete(key);
    }
    if (memoryBuckets.size > MAX_MEMORY_KEYS) memoryBuckets.clear();
  }

  const entry = memoryBuckets.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    memoryBuckets.set(bucketKey, { count: 1, resetAt });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

/**
 * Fixed-window limiter. Every rule is counted in a single Redis round trip;
 * the request is rejected if any rule is over its limit.
 */
export async function checkRateLimits(
  rules: RateLimitRule[]
): Promise<RateLimitResult> {
  const now = Date.now();
  const buckets = rules.map((rule) => {
    const windowMs = rule.windowSec * 1000;
    const windowStart = Math.floor(now / windowMs) * windowMs;
    return {
      rule,
      bucketKey: `rl:${rule.key}:${windowStart}`,
      resetAt: windowStart + windowMs,
    };
  });

  const redisResults = await redisPipeline(
    buckets.flatMap((b) => [
      ["INCR", b.bucketKey],
      ["EXPIRE", b.bucketKey, b.rule.windowSec + 60],
    ])
  );

  let retryAfterSec = 0;
  buckets.forEach((b, i) => {
    const count = redisResults
      ? Number(redisResults[i * 2])
      : hitMemoryBucket(b.bucketKey, b.resetAt, now);
    if (count > b.rule.limit) {
      retryAfterSec = Math.max(
        retryAfterSec,
        Math.ceil((b.resetAt - now) / 1000)
      );
    }
  });

  return { ok: retryAfterSec === 0, retryAfterSec };
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  return forwarded || "unknown";
}
