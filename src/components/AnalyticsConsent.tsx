"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import { GA_ID } from "@/lib/analytics";
import {
  analyticsStatus,
  clearAnalyticsCookies,
  saveChoice,
  subscribeConsent,
} from "@/lib/consent";

// The server cannot know the visitor's choice, so it renders neither GA nor
// the banner; the browser decides after hydration.
function useAnalyticsStatus() {
  return useSyncExternalStore(
    subscribeConsent,
    () => analyticsStatus(),
    () => null
  );
}

const BUTTON =
  "h-10 flex-1 rounded-full border border-[#17483A] px-5 text-[14px] font-semibold sm:flex-none";

/** Loads Google Analytics when allowed, and asks first where that is required. */
export default function AnalyticsConsent() {
  const status = useAnalyticsStatus();
  if (!GA_ID || status === null || status === "blocked") return null;
  if (status === "allowed") return <GoogleAnalytics gaId={GA_ID} />;

  return (
    <section
      aria-label="Analytics cookies"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-[760px] rounded-2xl border border-[#DCDCD5] bg-white p-4 shadow-[0_12px_40px_-12px_rgba(16,24,20,0.35)] sm:flex sm:items-center sm:gap-5 sm:p-5"
    >
      <p className="text-[14px] leading-[1.6] text-[#3D4246]">
        May we use Google Analytics cookies to see how the site is used? It
        stays off unless you accept.{" "}
        <Link href="/privacy#analytics" className="text-[#17483A] underline">
          Privacy Policy
        </Link>
      </p>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <button
          type="button"
          onClick={() => saveChoice("denied")}
          className={`${BUTTON} text-[#17483A]`}
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => saveChoice("granted")}
          className={`${BUTTON} bg-[#17483A] text-white`}
        >
          Accept
        </button>
      </div>
    </section>
  );
}

/** Lets a visitor see and change the analytics choice at any time. */
export function AnalyticsChoice() {
  const status = useAnalyticsStatus();
  if (status === null) return null;
  const on = status === "allowed";

  const toggle = () => {
    if (!on) {
      saveChoice("granted");
      return;
    }
    saveChoice("denied");
    clearAnalyticsCookies();
    // A reload is the reliable way to unload an already running GA script.
    window.location.reload();
  };

  return (
    <p className="flex flex-wrap items-center gap-3">
      <span>
        Google Analytics in this browser: <strong>{on ? "on" : "off"}</strong>
      </span>
      <button
        type="button"
        onClick={toggle}
        className="rounded-full border border-[#17483A] px-4 py-1.5 text-[13.5px] font-semibold text-[#17483A]"
      >
        {on ? "Turn analytics off" : "Turn analytics on"}
      </button>
    </p>
  );
}
