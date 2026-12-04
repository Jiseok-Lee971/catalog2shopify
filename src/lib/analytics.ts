import { track as vercelTrack } from "@vercel/analytics";
import { sendGAEvent } from "@next/third-parties/google";

/** GA4 measurement ID (G-XXXXXXX). GA is off when it is not set. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type EventProps = Record<string, string | number | boolean>;

/**
 * Record a funnel event in GA4 (when configured) and Vercel Analytics.
 * Vercel custom events are not stored on the Hobby plan, so GA4 is the
 * source of truth; the Vercel call is kept so nothing changes if the plan does.
 */
export function track(name: string, props?: EventProps): void {
  if (GA_ID) {
    try {
      sendGAEvent("event", name, props ?? {});
    } catch {
      // Analytics must never break the converter.
    }
  }
  vercelTrack(name, props);
}
