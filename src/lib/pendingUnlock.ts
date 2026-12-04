/**
 * Checkouts that were paid but whose CSV has not been delivered yet.
 *
 * A record is written to localStorage the moment payment succeeds and removed
 * once the full extraction finishes. If the extraction fails or the tab closes
 * in between, uploading the same PDF again retries with the saved receipt
 * instead of opening a second checkout. Files are matched by their upload chunk
 * hashes, the same thing the server binds a receipt to.
 */

export interface PendingUnlock {
  checkoutId: string;
  fileName: string;
  /** Upload chunk hashes joined with commas. */
  manifest: string;
  paidAt: number;
}

type Store = Pick<Storage, "getItem" | "setItem">;

const KEY = "catalogtocsv_pending_unlock_v1";
// The server rejects receipts older than 24 hours.
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

// Storage can be unavailable (private mode, blocked site data); never throw.
function defaultStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function listPendingUnlocks(
  store: Store | null = defaultStore(),
  now: number = Date.now()
): PendingUnlock[] {
  try {
    const parsed: unknown = JSON.parse(store?.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is PendingUnlock =>
        typeof p?.checkoutId === "string" &&
        typeof p.manifest === "string" &&
        typeof p.paidAt === "number" &&
        now - p.paidAt < MAX_AGE_MS
    );
  } catch {
    return [];
  }
}

function write(store: Store | null, records: PendingUnlock[]): void {
  try {
    store?.setItem(KEY, JSON.stringify(records));
  } catch {
    // Quota or blocked storage: the on-screen recovery ID still works.
  }
}

export function savePendingUnlock(
  record: PendingUnlock,
  store: Store | null = defaultStore()
): void {
  write(store, [
    ...listPendingUnlocks(store, record.paidAt).filter(
      (p) => p.manifest !== record.manifest
    ),
    record,
  ]);
}

export function findPendingUnlock(
  chunkHashes: string[],
  store: Store | null = defaultStore(),
  now: number = Date.now()
): PendingUnlock | null {
  const manifest = chunkHashes.join(",");
  return listPendingUnlocks(store, now).find((p) => p.manifest === manifest) ?? null;
}

export function removePendingUnlock(
  checkoutId: string,
  store: Store | null = defaultStore()
): void {
  write(
    store,
    listPendingUnlocks(store).filter((p) => p.checkoutId !== checkoutId)
  );
}
