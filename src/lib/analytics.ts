import { track as vercelTrack } from "@vercel/analytics";
import { sendGAEvent } from "@next/third-parties/google";
import { analyticsStatus } from "@/lib/consent";

/** GA4 measurement ID (G-XXXXXXX). GA is off when it is not set. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type EventProps = Record<string, string | number | boolean>;

/**
 * Record a funnel event in GA4 (when configured and allowed, see consent.ts)
 * and in cookie-free Vercel Analytics. Vercel keeps only two properties per
 * event on the Pro plan, so GA4 has the full detail.
 */
export function track(name: string, props?: EventProps): void {
  if (GA_ID && analyticsStatus() === "allowed") {
    try {
      sendGAEvent("event", name, props ?? {});
      // GA4's standard purchase event is a key event by default and feeds
      // the monetization reports, so mirror the paid checkout into it.
      if (name === "checkout_paid") {
        sendGAEvent("event", "purchase", {
          value: props?.value ?? 0,
          currency: props?.currency ?? "USD",
          transaction_id: props?.transaction_id ?? "",
        });
      }
    } catch {
      // Analytics must never break the converter.
    }
  }
  vercelTrack(name, props);
}
