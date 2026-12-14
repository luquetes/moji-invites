import { NextResponse } from "next/server";
import { getPayment, getPaymentByExternalReference } from "@/lib/store";
import { requireApiOwnedEvent } from "@/lib/apiAuth";
import { settleFromMercadoPagoPaymentId } from "@/lib/checkoutService";
import { isMercadoPagoConfigured } from "@/lib/mercadopago";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Called when the host returns from Mercado Pago Checkout Pro.
 * Confirms payment status with the MP API (webhook may lag or be unreachable on localhost).
 */
export async function POST(request: Request) {
  if (!isMercadoPagoConfigured()) {
    return NextResponse.json(
      { error: "Mercado Pago no está configurado" },
      { status: 503 },
    );
  }

  const body = await request.json();
  const eventId = body.eventId as string | undefined;
  const mpPaymentId = String(body.mpPaymentId ?? body.payment_id ?? "").trim();
  const externalReference = String(body.external_reference ?? "").trim();

  if (!eventId) {
    return NextResponse.json({ error: "eventId requerido" }, { status: 400 });
  }

  const owned = await requireApiOwnedEvent(eventId);
  if ("error" in owned) return owned.error;

  let paymentIdToFetch = mpPaymentId;
  if (!paymentIdToFetch && externalReference) {
    const local =
      (await getPaymentByExternalReference(externalReference)) ||
      (await getPayment(externalReference));
    if (!local?.mpPaymentId) {
      return NextResponse.json(
        {
          ok: true,
          pending: true,
          event: owned.event,
          message: "Todavía no tenemos el id de pago de Mercado Pago. Esperá el webhook o reintentá.",
        },
      );
    }
    paymentIdToFetch = local.mpPaymentId;
  }

  if (!paymentIdToFetch) {
    return NextResponse.json({ error: "Falta payment_id de Mercado Pago" }, { status: 400 });
  }

  const result = await settleFromMercadoPagoPaymentId(paymentIdToFetch);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status ?? 500 });
  }

  if (result.payment.eventId !== eventId) {
    return NextResponse.json({ error: "El pago no corresponde a este evento" }, { status: 403 });
  }

  return NextResponse.json({
    ok: true,
    changed: result.changed,
    payment: result.payment,
    event: result.event,
  });
}
