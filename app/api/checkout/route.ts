import { NextResponse } from "next/server";
import { addPayment, upsertEvent } from "@/lib/store";
import { PLANS, uid } from "@/lib/format";
import type { PaymentProvider, PlanId } from "@/lib/types";
import { requireApiOwnedEvent } from "@/lib/apiAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json();
  const owned = await requireApiOwnedEvent(body.eventId);
  if ("error" in owned) return owned.error;
  const { event } = owned;

  const plan = (body.plan as PlanId) ?? event.plan;
  const provider = (body.provider as PaymentProvider) ?? "mercadopago";
  const catalog = PLANS.find((p) => p.id === plan);
  if (!catalog) return NextResponse.json({ error: "Plan inválido" }, { status: 400 });

  const payment = await addPayment({
    id: uid("pay"),
    eventId: event.id,
    provider,
    plan,
    amount: catalog.price,
    currency: "ARS",
    status: "paid",
    createdAt: new Date().toISOString(),
  });

  const updated = await upsertEvent({ ...event, paid: true, plan });
  return NextResponse.json({ payment, event: updated });
}
