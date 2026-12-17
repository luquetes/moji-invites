import { createHmac, timingSafeEqual } from "node:crypto";
import type { PlanId } from "@/lib/types";
import { PLANS } from "@/lib/format";
import { isLocalDevOrigin, isLocalDevRequestUrl } from "@/lib/localDev";

export { isLocalDevOrigin } from "@/lib/localDev";

const MP_API = "https://api.mercadopago.com";

export function isMercadoPagoConfigured(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN?.trim());
}

/**
 * When true, `/api/checkout` marks the event paid without calling Mercado Pago.
 * - Localhost / LAN always (even if MP_ACCESS_TOKEN is set) — demo without tunnels.
 * - ALLOW_SIMULATED_CHECKOUT=1 to force.
 * - FORCE_MERCADOPAGO=1 to force real MP (e.g. with a tunnel) even on localhost.
 * - Otherwise: non-production when MP is not configured.
 */
export function allowSimulatedCheckout(requestUrl?: string): boolean {
  if (process.env.FORCE_MERCADOPAGO === "1") return false;
  if (process.env.ALLOW_SIMULATED_CHECKOUT === "1") return true;
  // Prefer the request host so localhost demo works even if NEXT_PUBLIC_APP_URL is set elsewhere.
  if (isLocalDevRequestUrl(requestUrl)) return true;
  if (isLocalDevOrigin(appOrigin(requestUrl))) return true;
  return process.env.NODE_ENV !== "production" && !isMercadoPagoConfigured();
}

function accessToken(): string {
  const token = process.env.MP_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("MP_ACCESS_TOKEN is not configured");
  return token;
}

/** Public origin used for back_urls + notification_url. */
export function appOrigin(requestUrl?: string): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim();
  if (fromEnv) return normalizeOrigin(fromEnv);
  if (requestUrl) return new URL(requestUrl).origin;
  return "http://localhost:3000";
}

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/$/, "");
  if (!/^https?:\/\//i.test(trimmed)) {
    return `http://${trimmed}`;
  }
  return trimmed;
}

/**
 * MP rejects localhost / private IPs in back_urls. When success is dropped,
 * auto_return fails with "back_url.success must be defined".
 * Only HTTPS public hosts are safe for back_urls + auto_return + notification_url.
 */
export function isMercadoPagoReturnOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    if (u.protocol !== "https:") return false;
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return false;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(u.hostname)) return false;
    return Boolean(u.hostname);
  } catch {
    return false;
  }
}

/** @deprecated use isMercadoPagoReturnOrigin */
export function canUseAutoReturn(successUrl: string): boolean {
  try {
    return isMercadoPagoReturnOrigin(new URL(successUrl).origin);
  } catch {
    return false;
  }
}

export type CreateOrderInput = {
  paymentId: string;
  eventId: string;
  eventTitle: string;
  plan: PlanId;
  amount: number;
  requestUrl?: string;
};

export type CreateOrderResult = {
  orderId: string;
  checkoutUrl: string;
};

function moneyString(amount: number): string {
  return amount.toFixed(2);
}

/**
 * Body for POST /v1/orders (Checkout Pro via Orders API).
 * Moji Invites is registered as Checkout Pro + Orders — not classic /checkout/preferences.
 */
export function buildOrderBody(input: CreateOrderInput) {
  const catalog = PLANS.find((p) => p.id === input.plan);
  const origin = appOrigin(input.requestUrl);
  const title = `Moji ${catalog?.name ?? input.plan} — ${input.eventTitle}`;
  const amount = moneyString(input.amount);

  const body: Record<string, unknown> = {
    type: "online",
    processing_mode: "manual",
    total_amount: amount,
    external_reference: input.paymentId,
    description: `Invitación digital Moji (${catalog?.name ?? input.plan})`,
    items: [
      {
        title,
        unit_price: amount,
        quantity: 1,
        description: title,
      },
    ],
  };

  // HTTPS public host only — localhost is rejected by MP return URLs.
  if (isMercadoPagoReturnOrigin(origin)) {
    body.config = {
      online: {
        success_url: `${origin}/checkout/${input.eventId}?mp=success`,
        pending_url: `${origin}/checkout/${input.eventId}?mp=pending`,
        failure_url: `${origin}/checkout/${input.eventId}?mp=failure`,
        auto_return: "approved",
      },
    };
  }

  return body;
}

/** @deprecated Prefer buildOrderBody — kept for older tests / call sites. */
export function buildPreferenceBody(input: CreateOrderInput & { payerEmail?: string | null }) {
  return buildOrderBody(input);
}

export async function createCheckoutOrder(
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  const body = buildOrderBody(input);
  const idempotencyKey =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${input.paymentId}-${Date.now()}`;

  const res = await fetch(`${MP_API}/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as {
    id?: string;
    checkout_url?: string;
    message?: string;
    error?: string;
    errors?: Array<{ message?: string; code?: string }>;
  };
  if (!res.ok || !data.id || !data.checkout_url) {
    const detail =
      data.errors?.map((e) => e.message || e.code).filter(Boolean).join("; ") ||
      data.message ||
      data.error;
    throw new Error(detail || "No se pudo crear la order de Mercado Pago");
  }
  return { orderId: data.id, checkoutUrl: data.checkout_url };
}

export type MpOrder = {
  id: string;
  status?: string;
  status_detail?: string;
  external_reference?: string | null;
  transactions?: {
    payments?: Array<{ id?: string; status?: string; status_detail?: string }>;
  };
};

export async function fetchMercadoPagoOrder(orderId: string): Promise<MpOrder> {
  const res = await fetch(`${MP_API}/v1/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${accessToken()}` },
    cache: "no-store",
  });
  const data = (await res.json()) as MpOrder & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `MP order ${orderId} not found`);
  }
  return data;
}

export type MpPayment = {
  id: number | string;
  status: string;
  status_detail?: string;
  external_reference?: string | null;
  transaction_amount?: number;
  currency_id?: string;
  metadata?: Record<string, unknown>;
};

export async function fetchMercadoPagoPayment(paymentId: string): Promise<MpPayment> {
  const res = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${accessToken()}` },
    cache: "no-store",
  });
  const data = (await res.json()) as MpPayment & { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `MP payment ${paymentId} not found`);
  }
  return data;
}

/**
 * Validates x-signature from Mercado Pago webhooks.
 * @see https://www.mercadopago.com.ar/developers/en/docs/your-integrations/notifications/webhooks
 */
export function verifyWebhookSignature(opts: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret?: string;
}): boolean {
  const secret = opts.secret ?? process.env.MP_WEBHOOK_SECRET?.trim();
  if (!secret) {
    // Secret not configured: allow in non-production so local tunnels work;
    // production must set MP_WEBHOOK_SECRET.
    return process.env.NODE_ENV !== "production";
  }
  if (!opts.xSignature || !opts.xRequestId || !opts.dataId) return false;

  const parts = Object.fromEntries(
    opts.xSignature.split(",").map((pair) => {
      const [k, v] = pair.split("=");
      return [k.trim(), (v ?? "").trim()];
    }),
  ) as { ts?: string; v1?: string };

  if (!parts.ts || !parts.v1) return false;

  const manifest = `id:${opts.dataId};request-id:${opts.xRequestId};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");

  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(parts.v1, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function mapMpStatusToPaymentStatus(
  status: string,
): "paid" | "pending" | "failed" {
  if (status === "approved" || status === "processed" || status === "accredited") {
    return "paid";
  }
  if (
    status === "rejected" ||
    status === "cancelled" ||
    status === "canceled" ||
    status === "refunded" ||
    status === "expired" ||
    status === "charged_back"
  ) {
    return "failed";
  }
  return "pending";
}

/** Map Orders API order.status (+ payment legs) to our payment status. */
export function mapMpOrderToPaymentStatus(order: MpOrder): "paid" | "pending" | "failed" {
  const payments = order.transactions?.payments ?? [];
  if (payments.some((p) => mapMpStatusToPaymentStatus(p.status ?? "") === "paid")) {
    return "paid";
  }
  if (payments.length > 0 && payments.every((p) => mapMpStatusToPaymentStatus(p.status ?? "") === "failed")) {
    return "failed";
  }
  return mapMpStatusToPaymentStatus(order.status ?? "");
}
