import { NextResponse } from "next/server";
import { settleFromMercadoPagoPaymentId } from "@/lib/checkoutService";
import { verifyWebhookSignature } from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mercado Pago IPN / Webhooks for Checkout Pro (`payment` topic).
 * Always acknowledge 200 quickly after validating; settlement is idempotent.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const queryType = url.searchParams.get("type") ?? url.searchParams.get("topic");
  const queryId =
    url.searchParams.get("data.id") ??
    url.searchParams.get("id") ??
    url.searchParams.get("data_id");

  let body: { type?: string; action?: string; data?: { id?: string } } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // Some IPN variants are query-only.
  }

  const type = body.type ?? queryType;
  const paymentId = body.data?.id ?? queryId;

  if (type && type !== "payment") {
    return new NextResponse(null, { status: 200 });
  }
  if (!paymentId) {
    return new NextResponse(null, { status: 200 });
  }

  const dataIdForSig = url.searchParams.get("data.id") ?? String(paymentId);
  const valid = verifyWebhookSignature({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId: dataIdForSig,
  });
  if (!valid) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }

  const result = await settleFromMercadoPagoPaymentId(String(paymentId));
  if (!result.ok && result.status && result.status >= 500) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  // 200 even on 404 so MP does not retry forever for unknown ids.
  return NextResponse.json({
    ok: result.ok,
    changed: result.ok ? result.changed : false,
  });
}

/** Legacy IPN GET probes. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const topic = url.searchParams.get("topic") ?? url.searchParams.get("type");
  const id = url.searchParams.get("id") ?? url.searchParams.get("data.id");
  if (topic === "payment" && id) {
    await settleFromMercadoPagoPaymentId(id);
  }
  return new NextResponse(null, { status: 200 });
}
