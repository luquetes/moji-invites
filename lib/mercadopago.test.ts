import { describe, expect, it, afterEach } from "vitest";
import { createHmac } from "node:crypto";
import {
  allowSimulatedCheckout,
  buildOrderBody,
  isLocalDevOrigin,
  isMercadoPagoReturnOrigin,
  mapMpStatusToPaymentStatus,
  verifyWebhookSignature,
} from "./mercadopago";

describe("mapMpStatusToPaymentStatus", () => {
  it("maps approved to paid", () => {
    expect(mapMpStatusToPaymentStatus("approved")).toBe("paid");
  });
  it("maps rejected-like to failed", () => {
    expect(mapMpStatusToPaymentStatus("rejected")).toBe("failed");
    expect(mapMpStatusToPaymentStatus("cancelled")).toBe("failed");
  });
  it("maps everything else to pending", () => {
    expect(mapMpStatusToPaymentStatus("in_process")).toBe("pending");
    expect(mapMpStatusToPaymentStatus("pending")).toBe("pending");
  });
});

describe("isMercadoPagoReturnOrigin", () => {
  it("allows https public hosts only", () => {
    expect(isMercadoPagoReturnOrigin("https://moji.app")).toBe(true);
    expect(isMercadoPagoReturnOrigin("https://foo.trycloudflare.com")).toBe(true);
  });
  it("rejects localhost and LAN", () => {
    expect(isMercadoPagoReturnOrigin("http://localhost:3000")).toBe(false);
    expect(isMercadoPagoReturnOrigin("https://localhost:3000")).toBe(false);
    expect(isMercadoPagoReturnOrigin("http://192.168.1.82:3000")).toBe(false);
  });
});

describe("isLocalDevOrigin / allowSimulatedCheckout", () => {
  const keys = [
    "NEXT_PUBLIC_APP_URL",
    "APP_URL",
    "ALLOW_SIMULATED_CHECKOUT",
    "FORCE_MERCADOPAGO",
    "MP_ACCESS_TOKEN",
  ] as const;
  const saved: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const k of keys) {
      if (k in saved) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
        delete saved[k];
      }
    }
  });

  function stash(key: (typeof keys)[number]) {
    if (!(key in saved)) saved[key] = process.env[key];
  }

  it("detects localhost and LAN", () => {
    expect(isLocalDevOrigin("http://localhost:3000")).toBe(true);
    expect(isLocalDevOrigin("http://127.0.0.1:3000")).toBe(true);
    expect(isLocalDevOrigin("http://192.168.0.10:3000")).toBe(true);
    expect(isLocalDevOrigin("https://moji.app")).toBe(false);
  });

  it("simulates on localhost even when MP token is set", () => {
    for (const k of keys) stash(k);
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.MP_ACCESS_TOKEN = "APP_USR-fake";
    delete process.env.FORCE_MERCADOPAGO;
    delete process.env.ALLOW_SIMULATED_CHECKOUT;
    expect(allowSimulatedCheckout("http://localhost:3000/api/checkout")).toBe(true);
  });

  it("FORCE_MERCADOPAGO disables simulation", () => {
    for (const k of keys) stash(k);
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.FORCE_MERCADOPAGO = "1";
    expect(allowSimulatedCheckout("http://localhost:3000/api/checkout")).toBe(false);
  });
});

describe("buildOrderBody", () => {
  const keys = ["NEXT_PUBLIC_APP_URL", "APP_URL"] as const;
  const saved: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
      delete saved[key];
    }
  });

  function setAppUrl(value: string) {
    for (const key of keys) {
      if (!(key in saved)) saved[key] = process.env[key];
    }
    process.env.NEXT_PUBLIC_APP_URL = value;
    delete process.env.APP_URL;
  }

  it("omits return URLs on localhost (MP rejects them)", () => {
    setAppUrl("http://localhost:3000");
    const body = buildOrderBody({
      paymentId: "pay_1",
      eventId: "evt_1",
      eventTitle: "Sofía & Martín",
      plan: "esencial",
      amount: 29900,
    });
    expect(body.config).toBeUndefined();
    expect(body.external_reference).toBe("pay_1");
    expect(body.type).toBe("online");
    expect(body.total_amount).toBe("29900.00");
  });

  it("sets config.online return URLs on https", () => {
    setAppUrl("https://moji.example");
    const body = buildOrderBody({
      paymentId: "pay_1",
      eventId: "evt_1",
      eventTitle: "Test",
      plan: "premium",
      amount: 54900,
    });
    expect(body.config).toEqual({
      online: {
        success_url: "https://moji.example/checkout/evt_1?mp=success",
        pending_url: "https://moji.example/checkout/evt_1?mp=pending",
        failure_url: "https://moji.example/checkout/evt_1?mp=failure",
        auto_return: "approved",
      },
    });
  });
});

describe("verifyWebhookSignature", () => {
  it("accepts a valid HMAC manifest", () => {
    const secret = "test_secret";
    const dataId = "12345";
    const requestId = "req-abc";
    const ts = "1704908010";
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const v1 = createHmac("sha256", secret).update(manifest).digest("hex");
    expect(
      verifyWebhookSignature({
        xSignature: `ts=${ts},v1=${v1}`,
        xRequestId: requestId,
        dataId,
        secret,
      }),
    ).toBe(true);
  });

  it("rejects a bad signature", () => {
    expect(
      verifyWebhookSignature({
        xSignature: "ts=1,v1=deadbeef",
        xRequestId: "req",
        dataId: "1",
        secret: "test_secret",
      }),
    ).toBe(false);
  });
});
