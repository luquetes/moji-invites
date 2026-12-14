import { describe, expect, it } from "vitest";
import { applyPaymentStatus } from "./checkoutApply";
import { defaultContent } from "./format";
import type { InviteEvent, Payment } from "./types";

function event(partial: Partial<InviteEvent> = {}): InviteEvent {
  return {
    id: "evt_1",
    slug: "test",
    templateSlug: "magnolias",
    plan: "esencial",
    paid: false,
    published: false,
    publishedRevision: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    modules: [],
    content: defaultContent({ title: "Test" }),
    ...partial,
  };
}

function payment(partial: Partial<Payment> = {}): Payment {
  return {
    id: "pay_1",
    eventId: "evt_1",
    provider: "mercadopago",
    plan: "esencial",
    amount: 29900,
    currency: "ARS",
    status: "pending",
    createdAt: "2026-01-01T00:00:00.000Z",
    externalReference: "pay_1",
    ...partial,
  };
}

describe("applyPaymentStatus", () => {
  it("sets paid on approved without publishing", () => {
    const current = event({ published: false, publishedRevision: null });
    const result = applyPaymentStatus({
      event: current,
      payment: payment(),
      status: "paid",
      plan: "premium",
      mpPaymentId: "999",
    });
    expect(result.event.paid).toBe(true);
    expect(result.event.plan).toBe("premium");
    expect(result.event.published).toBe(false);
    expect(result.event.publishedRevision).toBeNull();
    expect(result.payment.status).toBe("paid");
    expect(result.payment.mpPaymentId).toBe("999");
    expect(result.changed).toBe(true);
  });

  it("is idempotent when already paid with same mp id", () => {
    const paidEvent = event({ paid: true, plan: "completo" });
    const paidPayment = payment({
      status: "paid",
      plan: "completo",
      mpPaymentId: "111",
    });
    const result = applyPaymentStatus({
      event: paidEvent,
      payment: paidPayment,
      status: "paid",
      plan: "completo",
      mpPaymentId: "111",
    });
    expect(result.changed).toBe(false);
    expect(result.event.paid).toBe(true);
  });

  it("does not flip paid on pending or failed", () => {
    const current = event({ paid: false });
    const pending = applyPaymentStatus({
      event: current,
      payment: payment(),
      status: "pending",
    });
    expect(pending.event.paid).toBe(false);
    expect(pending.payment.status).toBe("pending");

    const failed = applyPaymentStatus({
      event: current,
      payment: payment(),
      status: "failed",
    });
    expect(failed.event.paid).toBe(false);
    expect(failed.payment.status).toBe("failed");
  });
});
