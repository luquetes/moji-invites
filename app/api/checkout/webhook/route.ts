import { NextResponse } from "next/server";
import {
  settleFromMercadoPagoOrderId,
  settleFromMercadoPagoPaymentId,
} from "@/lib/checkoutService";
import { verifyWebhookSignature } from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mercado Pago Webhooks for Checkout Pro via Orders (`payment` + `order` topics).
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
  const dataId = body.data?.id ?? queryId;

  if (!dataId) {
    return new NextResponse(null, { status: 200 });
  }

  const dataIdForSig = url.searchParams.get("data.id") ?? String(dataId);
  const valid = verifyWebhookSignature({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId: dataIdForSig,
  });
  if (!valid) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }

  if (type === "order") {
    const result = await settleFromMercadoPagoOrderId(String(dataId));
    if (!result.ok && result.status && result.status >= 500) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      ok: result.ok,
      changed: result.ok ? result.changed : false,
    });
  }

  if (type && type !== "payment") {
    return new NextResponse(null, { status: 200 });
  }

  const result = await settleFromMercadoPagoPaymentId(String(dataId));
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
  if (topic === "order" && id) {
    await settleFromMercadoPagoOrderId(id);
  }
  return new NextResponse(null, { status: 200 });
}
