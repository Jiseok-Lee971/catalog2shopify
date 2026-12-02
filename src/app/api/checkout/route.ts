import { NextResponse } from "next/server";
import {
  createLemonCheckout,
  isLemonSqueezyConfigured,
} from "@/lib/lemonsqueezy";

export async function POST(request: Request) {
  try {
    if (!isLemonSqueezyConfigured()) {
      return NextResponse.json({
        mockMode: true,
        checkoutUrl: null,
      });
    }

    let fileName = "catalog.pdf";
    try {
      const body = await request.json();
      if (typeof body?.fileName === "string" && body.fileName.trim()) {
        fileName = body.fileName.trim();
      }
    } catch {
      // Optional JSON body
    }

    const { checkoutUrl } = await createLemonCheckout({ fileName });

    return NextResponse.json({
      mockMode: false,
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
