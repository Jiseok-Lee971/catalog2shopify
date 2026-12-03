import { redisPipeline } from "./redis";

const RETENTION_SEC = 90 * 24 * 60 * 60;

/**
 * Server-side funnel counter: increments field `event` of the Redis hash
 * `stats:YYYY-MM-DD` (UTC), readable in the Upstash data browser. Works on any
 * Vercel plan (unlike Web Analytics custom events, which need Pro). No-op
 * without Redis; never throws.
 */
export async function countEvent(event: string): Promise<void> {
  const key = `stats:${new Date().toISOString().slice(0, 10)}`;
  await redisPipeline([
    ["HINCRBY", key, event, 1],
    ["EXPIRE", key, RETENTION_SEC],
  ]);
}
