import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const eventType: string = payload?.type || "unknown";
    const id: string = payload?.data?.id || "unknown";
    const status: string = payload?.data?.status || "unknown";

    console.log(
      `[polar-webhook] type=${eventType} id=${id} status=${status}`
    );

    return NextResponse.json({ received: true, type: eventType });
  } catch (error: unknown) {
    console.error("[polar-webhook] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 400 }
    );
  }
}
