import { computeChunkManifestDigest } from "./unlockBinding";

const POLAR_PROD_BASE = "https://api.polar.sh/v1";
const POLAR_SANDBOX_BASE = "https://sandbox-api.polar.sh/v1";

function getPolarApiBase(): string {
  return process.env.POLAR_ENV === "sandbox"
    ? POLAR_SANDBOX_BASE
    : POLAR_PROD_BASE;
}

export function isPolarConfigured(): boolean {
  return Boolean(process.env.POLAR_ACCESS_TOKEN && process.env.POLAR_PRODUCT_ID);
}

export interface CreatePolarCheckoutResult {
  checkoutId: string;
  checkoutUrl: string;
}

/**
 * Creates a Polar embedded checkout session bound to the exact upload chunks
 * of one PDF (see unlockBinding.ts).
 */
export async function createPolarCheckout(params: {
  fileName?: string;
  fileHash?: string;
  chunkHashes: string[];
  embedOrigin?: string;
}): Promise<CreatePolarCheckoutResult> {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  const productId = process.env.POLAR_PRODUCT_ID;

  if (!accessToken || !productId) {
    throw new Error("Polar environment variables are not configured.");
  }

  const metadata: Record<string, string | number> = {
    file_name: (params.fileName || "catalog.pdf").slice(0, 120),
    chunk_manifest: await computeChunkManifestDigest(params.chunkHashes),
    chunk_count: params.chunkHashes.length,
  };
  // Original file hash is kept for support lookups only; it is not used for verification.
  if (params.fileHash && /^[a-f0-9]{64}$/i.test(params.fileHash)) {
    metadata.file_hash = params.fileHash.toLowerCase();
  }

  const body: Record<string, unknown> = {
    products: [productId],
    metadata,
  };

  if (params.embedOrigin) {
    body.embed_origin = params.embedOrigin;
  }

  const response = await fetch(`${getPolarApiBase()}/checkouts/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("[polar] Checkout creation failed:", response.status, errText);
    throw new Error(
      `Polar API error (${response.status}): ${errText.slice(0, 300)}`
    );
  }

  const json = await response.json();
  const checkoutId: string | undefined = json?.id;
  const checkoutUrl: string | undefined = json?.url;

  if (!checkoutId || !checkoutUrl) {
    throw new Error("Polar did not return a valid checkout session.");
  }

  return { checkoutId, checkoutUrl };
}

export interface VerifyCheckoutResult {
  valid: boolean;
  reason?: string;
}

export interface UnlockBinding {
  /** SHA-256 of the chunk bytes the server actually received. */
  chunkSha256: string;
  /** Client-declared chunk hash list; must match the digest stored at checkout. */
  chunkManifest: string[] | null;
  /** Only consulted for checkouts created before chunk manifests existed. */
  legacy: { wasClientChunked: boolean; originalFileName?: string };
}

/**
 * Verifies a Polar checkout session server-side AND ensures the receipt belongs
 * to the exact same PDF file (preventing receipt reuse across different files).
 */
export async function verifyPolarCheckout(
  checkoutId: string,
  binding: UnlockBinding
): Promise<VerifyCheckoutResult> {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  const productId = process.env.POLAR_PRODUCT_ID;

  if (!accessToken || !productId) {
    return { valid: false, reason: "Polar is not configured on the server." };
  }

  const sanitizedId = checkoutId.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(sanitizedId)) {
    return { valid: false, reason: "Invalid checkout ID format." };
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(
      `${getPolarApiBase()}/checkouts/${sanitizedId}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return {
        valid: false,
        reason: "Checkout session not found or could not be verified.",
      };
    }

    const checkout = await response.json();
    const status: string | undefined = checkout?.status;

    if (status === "confirmed" && attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      continue;
    }

    if (status !== "succeeded" && status !== "confirmed") {
      return {
        valid: false,
        reason: `Checkout status is '${status || "unknown"}', payment not completed.`,
      };
    }

    const checkoutProductId: string | undefined = checkout?.product_id;
    const productIds: string[] = Array.isArray(checkout?.products)
      ? checkout.products
          .map((p: { id?: string }) => p?.id)
          .filter((id: unknown): id is string => typeof id === "string")
      : [];

    if (
      checkoutProductId &&
      checkoutProductId !== productId &&
      !productIds.includes(productId)
    ) {
      return {
        valid: false,
        reason: "Checkout does not match this product.",
      };
    }

    if (checkout?.created_at) {
      const createdMs = Date.parse(checkout.created_at);
      const maxAgeMs = 24 * 60 * 60 * 1000;
      if (Number.isFinite(createdMs) && Date.now() - createdMs > maxAgeMs) {
        return {
          valid: false,
          reason: "This checkout receipt has expired (older than 24 hours).",
        };
      }
    }

    // Verify file binding so a receipt for File A cannot unlock File B
    const recordedManifest: unknown = checkout?.metadata?.chunk_manifest;
    const recordedHash: string | undefined = checkout?.metadata?.file_hash;
    const recordedName: string | undefined = checkout?.metadata?.file_name;
    const wrongFile: VerifyCheckoutResult = {
      valid: false,
      reason: `This payment belongs to '${
        recordedName || "another file"
      }' and cannot unlock a different PDF. Please re-upload the exact same file you paid for.`,
    };

    if (typeof recordedManifest === "string") {
      if (!binding.chunkManifest) return wrongFile;
      const digest = await computeChunkManifestDigest(binding.chunkManifest);
      if (
        digest !== recordedManifest.toLowerCase() ||
        !binding.chunkManifest.includes(binding.chunkSha256.toLowerCase())
      ) {
        return wrongFile;
      }
      return { valid: true };
    }

    // Legacy checkouts (created before chunk manifests) — all expire within
    // 24h of this deploy, after which this branch is unreachable.
    if (
      !binding.legacy.wasClientChunked &&
      recordedHash &&
      recordedHash.toLowerCase() !== binding.chunkSha256.toLowerCase()
    ) {
      return wrongFile;
    }
    if (
      binding.legacy.wasClientChunked &&
      recordedName &&
      binding.legacy.originalFileName &&
      recordedName.trim().toLowerCase() !==
        binding.legacy.originalFileName.slice(0, 120).trim().toLowerCase()
    ) {
      return wrongFile;
    }

    return { valid: true };
  }

  return { valid: false, reason: "Payment verification timed out." };
}
