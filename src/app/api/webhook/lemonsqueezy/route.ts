import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/lemonsqueezy";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-signature");

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody);
    const eventName: string = payload?.meta?.event_name || "unknown";
    const orderId: string = payload?.data?.id || "unknown";
    const status: string = payload?.data?.attributes?.status || "unknown";
    const fileName: string = payload?.meta?.custom_data?.file_name || "";

    console.log(
      `[lemonsqueezy-webhook] event=${eventName} orderId=${orderId} status=${status} file=${fileName}`
    );

    return NextResponse.json({ received: true, event: eventName });
  } catch (error: unknown) {
    console.error("[lemonsqueezy-webhook] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 400 }
    );
  }
}
