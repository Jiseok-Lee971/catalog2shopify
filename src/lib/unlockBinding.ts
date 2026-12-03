/**
 * Binds a paid checkout to the exact PDF chunks the browser will upload.
 *
 * At checkout the browser sends the SHA-256 of every upload chunk; the server
 * stores a digest of that list in the Polar checkout metadata. On unlock, each
 * chunk request carries the same list, and the server checks that (a) the list
 * matches the stored digest and (b) the hash of the bytes it actually received
 * is in the list. The client can no longer opt out of the check with a flag.
 *
 * Chunking must therefore be byte-deterministic (see clientPdfChunker), so a
 * recovery re-upload of the same file yields the same hashes.
 *
 * Isomorphic: uses Web Crypto, available in browsers and Node 18+.
 */
export const MAX_UNLOCK_CHUNKS = 64;

const SHA256_HEX = /^[a-f0-9]{64}$/;

export function parseChunkManifest(input: unknown): string[] | null {
  let list = input;
  if (typeof input === "string") {
    try {
      list = JSON.parse(input);
    } catch {
      return null;
    }
  }

  if (
    !Array.isArray(list) ||
    list.length === 0 ||
    list.length > MAX_UNLOCK_CHUNKS
  ) {
    return null;
  }

  const hashes = list.map((h) =>
    typeof h === "string" ? h.trim().toLowerCase() : ""
  );
  return hashes.every((h) => SHA256_HEX.test(h)) ? hashes : null;
}

export async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
  const bytes =
    typeof data === "string" ? new TextEncoder().encode(data) : data;
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

export function computeChunkManifestDigest(hashes: string[]): Promise<string> {
  return sha256Hex(hashes.join(","));
}
