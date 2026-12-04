import assert from "node:assert/strict";
import {
  findPendingUnlock,
  listPendingUnlocks,
  removePendingUnlock,
  savePendingUnlock,
} from "./pendingUnlock.ts";

function memoryStore(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set("catalogtocsv_pending_unlock_v1", initial);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

const now = Date.now();
const record = (id: string, manifest: string, paidAt = now) => ({
  checkoutId: id,
  fileName: "a.pdf",
  manifest,
  paidAt,
});

// A saved receipt is found only for the exact same chunks
const store = memoryStore();
savePendingUnlock(record("c1", "h1,h2"), store);
assert.equal(findPendingUnlock(["h1", "h2"], store)?.checkoutId, "c1");
assert.equal(findPendingUnlock(["h1"], store), null);

// Receipts for different files are kept side by side
savePendingUnlock(record("c2", "h3"), store);
assert.equal(listPendingUnlocks(store).length, 2);

// Removing one leaves the other
removePendingUnlock("c1", store);
assert.equal(findPendingUnlock(["h1", "h2"], store), null);
assert.equal(findPendingUnlock(["h3"], store)?.checkoutId, "c2");

// Expired after 24 hours, matching the server
assert.equal(findPendingUnlock(["h3"], store, now + 24 * 60 * 60 * 1000), null);

// Corrupt or unavailable storage never throws
assert.deepEqual(listPendingUnlocks(memoryStore("not json")), []);
assert.deepEqual(listPendingUnlocks(null), []);
savePendingUnlock(record("c3", "h4"), null);

console.log("pendingUnlock tests passed");
