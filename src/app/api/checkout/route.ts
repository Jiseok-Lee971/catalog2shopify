import { NextResponse } from "next/server";
import { createPolarCheckout, isPolarConfigured } from "@/lib/polar";

export async function POST(request: Request) {
  try {
    if (!isPolarConfigured()) {
      return NextResponse.json({
        mockMode: true,
        checkoutId: null,
        checkoutUrl: null,
      });
    }

    let fileName = "catalog.pdf";
    let fileHash: string | undefined;
    try {
      const body = await request.json();
      if (typeof body?.fileName === "string" && body.fileName.trim()) {
        fileName = body.fileName.trim();
      }
      if (typeof body?.fileHash === "string" && body.fileHash.trim()) {
        fileHash = body.fileHash.trim();
      }
    } catch {
      // Optional JSON body
    }

    const origin =
      request.headers.get("origin") ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://www.catalogtocsv.com";

    const { checkoutId, checkoutUrl } = await createPolarCheckout({
      fileName,
      fileHash,
      embedOrigin: origin,
    });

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
