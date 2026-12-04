import assert from "node:assert/strict";
import {
  analyticsStatus,
  readChoice,
  requiresConsent,
  saveChoice,
} from "./consent.ts";

function memoryStore(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set("catalogtocsv_analytics_consent_v1", initial);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

// Europe, including territories outside the "Europe/" zones, is asked first
for (const zone of ["Europe/Berlin", "Europe/London", "Atlantic/Canary", "Asia/Nicosia"]) {
  assert.equal(requiresConsent(zone), true, zone);
}
for (const zone of ["America/New_York", "Asia/Seoul", "America/Sao_Paulo"]) {
  assert.equal(requiresConsent(zone), false, zone);
}
assert.equal(requiresConsent(undefined), true);

// No choice yet: ask in Europe, allow elsewhere
assert.equal(analyticsStatus(null, "Europe/Paris"), "ask");
assert.equal(analyticsStatus(null, "Asia/Seoul"), "allowed");

// A saved choice wins everywhere
assert.equal(analyticsStatus("granted", "Europe/Paris"), "allowed");
assert.equal(analyticsStatus("denied", "Asia/Seoul"), "blocked");

// Unrecognised stored values are ignored
assert.equal(readChoice(memoryStore("yes")), null);

const store = memoryStore();
saveChoice("denied", store);
assert.equal(readChoice(store), "denied");

// Blocked storage still honours the choice for this page
saveChoice("granted", null);
assert.equal(readChoice(null), "granted");

console.log("consent tests passed");
