import { NextResponse } from "next/server";
import { addPayment, upsertPayment } from "@/lib/store";
import { PLANS, uid } from "@/lib/format";
import type { PlanId } from "@/lib/types";
import { requireApiOwnedEvent } from "@/lib/apiAuth";
import {
  allowSimulatedCheckout,
  createCheckoutPreference,
  isMercadoPagoConfigured,
} from "@/lib/mercadopago";
import { settleSimulatedPayment } from "@/lib/checkoutService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json();
  const owned = await requireApiOwnedEvent(body.eventId);
  if ("error" in owned) return owned.error;
  const { event } = owned;

  if (event.paid) {
    return NextResponse.json(
      { error: "Este evento ya está pago", event },
      { status: 409 },
    );
  }

  const plan = (body.plan as PlanId) ?? event.plan;
  const catalog = PLANS.find((p) => p.id === plan);
  if (!catalog) {
    return NextResponse.json({ error: "Plan inválido" }, { status: 400 });
  }

  const paymentId = uid("pay");
  const basePayment = {
    id: paymentId,
    eventId: event.id,
    provider: "mercadopago" as const,
    plan,
    amount: catalog.price,
    currency: "ARS" as const,
    status: "pending" as const,
    createdAt: new Date().toISOString(),
    externalReference: paymentId,
  };

  // Localhost / demo: mark paid without Mercado Pago (even if MP_ACCESS_TOKEN is set).
  if (allowSimulatedCheckout(request.url)) {
    await addPayment(basePayment);
    const settled = await settleSimulatedPayment(paymentId);
    if (!settled.ok) {
      return NextResponse.json({ error: settled.error }, { status: settled.status ?? 500 });
    }
    return NextResponse.json({
      simulated: true,
      payment: settled.payment,
      event: settled.event,
      redirectUrl: `/studio/${event.id}?paid=1`,
    });
  }

  if (!isMercadoPagoConfigured()) {
    return NextResponse.json(
      {
        error:
          "Mercado Pago no está configurado. Seteá MP_ACCESS_TOKEN (y NEXT_PUBLIC_APP_URL HTTPS).",
      },
      { status: 503 },
    );
  }

  await addPayment(basePayment);

  try {
    // Do NOT pass the Moji host email as payer — if it matches the MP seller
    // account, Checkout Pro disables "Pagar" (can't pay yourself). The buyer
    // fills payer data on MP (use the test Comprador account in sandbox).
    const preference = await createCheckoutPreference({
      paymentId,
      eventId: event.id,
      eventTitle: event.content.title,
      plan,
      amount: catalog.price,
      requestUrl: request.url,
    });

    const payment = await upsertPayment({
      ...basePayment,
      preferenceId: preference.preferenceId,
    });

    const useSandbox =
      process.env.MP_USE_SANDBOX === "1" && preference.sandboxInitPoint;
    const redirectUrl = useSandbox
      ? preference.sandboxInitPoint!
      : preference.initPoint;

    return NextResponse.json({
      payment,
      preferenceId: preference.preferenceId,
      redirectUrl,
    });
  } catch (err) {
    await upsertPayment({ ...basePayment, status: "failed" });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al crear el checkout" },
      { status: 502 },
    );
  }
}
