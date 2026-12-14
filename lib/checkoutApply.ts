import type { InviteEvent, Payment, PaymentStatus, PlanId } from "@/lib/types";

export type ApplyPaymentResult = {
  payment: Payment;
  event: InviteEvent;
  changed: boolean;
};

/**
 * Pure merge: mark payment + event paid from an approved MP (or simulated) charge.
 * Never touches published / publishedRevision.
 */
export function applyPaymentStatus(opts: {
  event: InviteEvent;
  payment: Payment;
  status: PaymentStatus;
  plan?: PlanId;
  mpPaymentId?: string;
  preferenceId?: string;
}): ApplyPaymentResult {
  const plan = opts.plan ?? opts.payment.plan;
  const nextPayment: Payment = {
    ...opts.payment,
    status: opts.status,
    plan,
    preferenceId: opts.preferenceId ?? opts.payment.preferenceId,
    mpPaymentId: opts.mpPaymentId ?? opts.payment.mpPaymentId,
    externalReference: opts.payment.externalReference ?? opts.payment.id,
  };

  let nextEvent = opts.event;
  if (opts.status === "paid") {
    nextEvent = {
      ...opts.event,
      paid: true,
      plan,
      // Explicit: checkout must not publish.
      published: opts.event.published,
      publishedRevision: opts.event.publishedRevision,
    };
  }

  const changed =
    nextPayment.status !== opts.payment.status ||
    nextPayment.mpPaymentId !== opts.payment.mpPaymentId ||
    nextEvent.paid !== opts.event.paid ||
    nextEvent.plan !== opts.event.plan;

  return { payment: nextPayment, event: nextEvent, changed };
}
