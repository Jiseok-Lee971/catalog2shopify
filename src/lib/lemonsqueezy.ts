import crypto from "node:crypto";

const LEMON_API_BASE = "https://api.lemonsqueezy.com/v1";

export function isLemonSqueezyConfigured(): boolean {
  return Boolean(
    process.env.LEMONSQUEEZY_API_KEY &&
      process.env.LEMONSQUEEZY_STORE_ID &&
      process.env.LEMONSQUEEZY_VARIANT_ID
  );
}

export interface CreateCheckoutResult {
  checkoutUrl: string;
}

/**
 * Creates a Lemon Squeezy hosted/overlay checkout URL for a single $5.99 conversion.
 */
export async function createLemonCheckout(params: {
  fileName?: string;
}): Promise<CreateCheckoutResult> {
  const apiKey = process.env.LEMONSQUEEZY_API_KEY;
  const storeId = process.env.LEMONSQUEEZY_STORE_ID;
  const variantId = process.env.LEMONSQUEEZY_VARIANT_ID;

  if (!apiKey || !storeId || !variantId) {
    throw new Error("Lemon Squeezy environment variables are not configured.");
  }

  const response = await fetch(`${LEMON_API_BASE}/checkouts`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      data: {
        type: "checkouts",
        attributes: {
          checkout_options: {
            embed: true,
            media: false,
            logo: true,
            desc: true,
            discount: true,
            button_color: "#1E4D3B",
          },
          checkout_data: {
            custom: {
              file_name: (params.fileName || "catalog.pdf").slice(0, 120),
            },
          },
        },
        relationships: {
          store: {
            data: {
              type: "stores",
              id: String(storeId),
            },
          },
          variant: {
            data: {
              type: "variants",
              id: String(variantId),
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    console.error("[lemonsqueezy] Checkout creation failed:", response.status, errBody);
    throw new Error("Failed to create Lemon Squeezy checkout session.");
  }

  const json = await response.json();
  const checkoutUrl: string | undefined = json?.data?.attributes?.url;

  if (!checkoutUrl) {
    throw new Error("Lemon Squeezy did not return a checkout URL.");
  }

  return { checkoutUrl };
}

export interface VerifyOrderResult {
  valid: boolean;
  reason?: string;
}

/**
 * Verifies a Lemon Squeezy order ID server-side to confirm payment succeeded
 * for this store and product variant before running full PDF extraction.
 */
export async function verifyLemonOrder(
  orderId: string
): Promise<VerifyOrderResult> {
  const apiKey = process.env.LEMONSQUEEZY_API_KEY;
  const storeId = process.env.LEMONSQUEEZY_STORE_ID;
  const variantId = process.env.LEMONSQUEEZY_VARIANT_ID;

  if (!apiKey || !storeId || !variantId) {
    return { valid: false, reason: "Lemon Squeezy is not configured on server." };
  }

  const sanitizedId = orderId.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(sanitizedId)) {
    return { valid: false, reason: "Invalid order ID format." };
  }

  const response = await fetch(`${LEMON_API_BASE}/orders/${sanitizedId}`, {
    method: "GET",
    headers: {
      Accept: "application/vnd.api+json",
      Authorization: `Bearer ${apiKey}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return { valid: false, reason: "Order not found or could not be verified." };
  }

  const json = await response.json();
  const attrs = json?.data?.attributes;

  if (!attrs) {
    return { valid: false, reason: "Malformed order response." };
  }

  if (attrs.status !== "paid") {
    return { valid: false, reason: `Order status is '${attrs.status}', not 'paid'.` };
  }

  if (attrs.refunded) {
    return { valid: false, reason: "This order has been refunded." };
  }

  if (String(attrs.store_id) !== String(storeId)) {
    return { valid: false, reason: "Order does not belong to this store." };
  }

  const orderVariantId = attrs.first_order_item?.variant_id;
  if (orderVariantId && String(orderVariantId) !== String(variantId)) {
    return { valid: false, reason: "Order is for a different product variant." };
  }

  // Ensure order is recent (within 24 hours) so stale receipts cannot be reused indefinitely
  if (attrs.created_at) {
    const createdMs = Date.parse(attrs.created_at);
    const maxAgeMs = 24 * 60 * 60 * 1000;
    if (Number.isFinite(createdMs) && Date.now() - createdMs > maxAgeMs) {
      return {
        valid: false,
        reason: "This order link has expired (older than 24 hours).",
      };
    }
  }

  return { valid: true };
}

/**
 * Verifies the HMAC-SHA256 X-Signature header from Lemon Squeezy webhooks.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const hmac = crypto.createHmac("sha256", secret);
  const digest = Buffer.from(hmac.update(rawBody).digest("hex"), "utf8");
  const signature = Buffer.from(signatureHeader, "utf8");

  if (digest.length !== signature.length) return false;
  return crypto.timingSafeEqual(digest, signature);
}
