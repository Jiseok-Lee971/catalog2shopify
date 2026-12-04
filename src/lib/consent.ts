/**
 * Consent for Google Analytics, the only part of the site that sets cookies.
 *
 * Visitors whose clock is set to a European time zone are asked first and GA is
 * not loaded until they accept. Elsewhere GA loads unless they turn it off on
 * the privacy page. The time zone is read in the browser, so pages stay static
 * and nothing about the visitor is sent anywhere to decide this.
 */

export type ConsentChoice = "granted" | "denied";
export type AnalyticsStatus = "allowed" | "ask" | "blocked";

type Store = Pick<Storage, "getItem" | "setItem">;

const KEY = "catalogtocsv_analytics_consent_v1";
const CHANGE_EVENT = "catalogtocsv:consent";

// EU/EEA territories whose zone names do not start with "Europe/".
const EXTRA_ZONES = new Set([
  "Arctic/Longyearbyen",
  "Asia/Famagusta",
  "Asia/Nicosia",
  "Atlantic/Azores",
  "Atlantic/Canary",
  "Atlantic/Faeroe",
  "Atlantic/Faroe",
  "Atlantic/Madeira",
  "Atlantic/Reykjavik",
  "Africa/Ceuta",
  "America/Cayenne",
  "America/Guadeloupe",
  "America/Marigot",
  "America/Martinique",
  "Indian/Mayotte",
  "Indian/Reunion",
]);

// Used when storage is blocked, so a choice still holds until the page closes.
let sessionChoice: ConsentChoice | null = null;

function defaultStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** An unknown time zone is treated as one that needs consent. */
export function requiresConsent(timeZone: string | undefined): boolean {
  if (!timeZone) return true;
  return timeZone.startsWith("Europe/") || EXTRA_ZONES.has(timeZone);
}

export function readChoice(
  store: Store | null = defaultStore()
): ConsentChoice | null {
  try {
    const value = store?.getItem(KEY);
    if (value === "granted" || value === "denied") return value;
  } catch {
    // Blocked storage: fall through to the in-memory choice.
  }
  return sessionChoice;
}

export function saveChoice(
  choice: ConsentChoice,
  store: Store | null = defaultStore()
): void {
  sessionChoice = choice;
  try {
    store?.setItem(KEY, choice);
  } catch {
    // Kept in memory only.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function analyticsStatus(
  choice: ConsentChoice | null = readChoice(),
  timeZone: string | undefined = browserTimeZone()
): AnalyticsStatus {
  if (choice === "granted") return "allowed";
  if (choice === "denied") return "blocked";
  return requiresConsent(timeZone) ? "ask" : "allowed";
}

export function subscribeConsent(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Removes the cookies Google Analytics set on this domain. */
export function clearAnalyticsCookies(): void {
  const host = window.location.hostname;
  const parent = host.split(".").slice(-2).join(".");
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0].trim();
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of ["", `; domain=${host}`, `; domain=.${parent}`]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  }
}
