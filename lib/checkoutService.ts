import {
  getEvent,
  getPayment,
  getPaymentByExternalReference,
  getPaymentByMpPaymentId,
  upsertEvent,
  upsertPayment,
} from "@/lib/store";
import { applyPaymentStatus } from "@/lib/checkoutApply";
import {
  fetchMercadoPagoOrder,
  fetchMercadoPagoPayment,
  mapMpOrderToPaymentStatus,
  mapMpStatusToPaymentStatus,
} from "@/lib/mercadopago";
import type { InviteEvent, Payment } from "@/lib/types";

export type SettleResult = {
  ok: true;
  payment: Payment;
  event: InviteEvent;
  changed: boolean;
} | {
  ok: false;
  error: string;
  status?: number;
};

async function persistApply(opts: {
  event: InviteEvent;
  payment: Payment;
  status: Payment["status"];
  plan?: Payment["plan"];
  mpPaymentId?: string;
  preferenceId?: string;
}): Promise<SettleResult> {
  const merged = applyPaymentStatus(opts);
  if (!merged.changed) {
    return { ok: true, payment: merged.payment, event: merged.event, changed: false };
  }
  const payment = await upsertPayment(merged.payment);
  const event = await upsertEvent({
    ...merged.event,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true, payment, event, changed: true };
}

/** Settle from a Mercado Pago payment id (webhook or return sync). */
export async function settleFromMercadoPagoPaymentId(
  mpPaymentId: string,
): Promise<SettleResult> {
  let mp: Awaited<ReturnType<typeof fetchMercadoPagoPayment>>;
  try {
    mp = await fetchMercadoPagoPayment(mpPaymentId);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "No se pudo consultar el pago en Mercado Pago",
      status: 502,
    };
  }

  const status = mapMpStatusToPaymentStatus(mp.status);
  const external =
    mp.external_reference?.trim() ||
    (typeof mp.metadata?.payment_id === "string" ? mp.metadata.payment_id : "");

  const payment =
    (await getPaymentByMpPaymentId(String(mp.id))) ||
    (external ? await getPaymentByExternalReference(external) : undefined) ||
    (external ? await getPayment(external) : undefined);

  if (!payment) {
    return { ok: false, error: "Pago local no encontrado", status: 404 };
  }

  const event = await getEvent(payment.eventId);
  if (!event) {
    return { ok: false, error: "Evento no encontrado", status: 404 };
  }

  // Idempotent: already paid with this MP id
  if (payment.status === "paid" && payment.mpPaymentId === String(mp.id) && event.paid) {
    return { ok: true, payment, event, changed: false };
  }

  return persistApply({
    event,
    payment,
    status,
    plan: payment.plan,
    mpPaymentId: String(mp.id),
  });
}

/** Settle from a Mercado Pago Orders API order id (order webhook). */
export async function settleFromMercadoPagoOrderId(
  mpOrderId: string,
): Promise<SettleResult> {
  let order: Awaited<ReturnType<typeof fetchMercadoPagoOrder>>;
  try {
    order = await fetchMercadoPagoOrder(mpOrderId);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "No se pudo consultar la order en Mercado Pago",
      status: 502,
    };
  }

  const external = order.external_reference?.trim() ?? "";
  const payment =
    (external ? await getPaymentByExternalReference(external) : undefined) ||
    (external ? await getPayment(external) : undefined);

  if (!payment) {
    return { ok: false, error: "Pago local no encontrado", status: 404 };
  }

  const event = await getEvent(payment.eventId);
  if (!event) {
    return { ok: false, error: "Evento no encontrado", status: 404 };
  }

  const status = mapMpOrderToPaymentStatus(order);
  const txPaymentId = order.transactions?.payments?.find((p) => p.id)?.id;

  if (payment.status === "paid" && event.paid && status === "paid") {
    return { ok: true, payment, event, changed: false };
  }

  return persistApply({
    event,
    payment,
    status,
    plan: payment.plan,
    mpPaymentId: txPaymentId ? String(txPaymentId) : payment.mpPaymentId,
    preferenceId: mpOrderId,
  });
}

/** Local simulate path when MP credentials are absent (dev / tests). */
export async function settleSimulatedPayment(paymentId: string): Promise<SettleResult> {
  const payment = await getPayment(paymentId);
  if (!payment) return { ok: false, error: "Pago no encontrado", status: 404 };
  const event = await getEvent(payment.eventId);
  if (!event) return { ok: false, error: "Evento no encontrado", status: 404 };
  return persistApply({
    event,
    payment,
    status: "paid",
    plan: payment.plan,
    mpPaymentId: payment.mpPaymentId ?? `sim_${payment.id}`,
  });
}
