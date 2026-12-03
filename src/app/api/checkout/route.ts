import { NextResponse, after } from "next/server";
import { createPolarCheckout, isPolarConfigured } from "@/lib/polar";
import { checkRateLimits, getClientIp } from "@/lib/rateLimit";
import { countEvent } from "@/lib/metrics";
import { parseChunkManifest } from "@/lib/unlockBinding";

export async function POST(request: Request) {
  try {
    if (!isPolarConfigured()) {
      return NextResponse.json({
        mockMode: true,
        checkoutId: null,
        checkoutUrl: null,
      });
    }

    const limit = await checkRateLimits([
      { key: `checkout:ip:${getClientIp(request)}`, limit: 20, windowSec: 600 },
    ]);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Please wait a few minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSec) },
        }
      );
    }

    let fileName = "catalog.pdf";
    let fileHash: string | undefined;
    let chunkHashes: string[] | null = null;
    try {
      const body = await request.json();
      if (typeof body?.fileName === "string" && body.fileName.trim()) {
        fileName = body.fileName.trim();
      }
      if (typeof body?.fileHash === "string" && body.fileHash.trim()) {
        fileHash = body.fileHash.trim();
      }
      chunkHashes = parseChunkManifest(body?.chunkHashes);
    } catch {
      // Invalid JSON body: handled by the chunkHashes check below
    }

    if (!chunkHashes) {
      return NextResponse.json(
        {
          error:
            "Could not prepare this PDF for checkout. Please refresh the page and try again.",
        },
        { status: 400 }
      );
    }

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://www.catalogtocsv.com";

    const { checkoutId, checkoutUrl } = await createPolarCheckout({
      fileName,
      fileHash,
      chunkHashes,
      embedOrigin: origin,
    });

    after(() => countEvent("checkout_created"));

    return NextResponse.json({
      mockMode: false,
      checkoutId,
      checkoutUrl,
    });
  } catch (error: unknown) {
    console.error("[api/checkout] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not initialize checkout.",
      },
      { status: 500 }
    );
  }
}
