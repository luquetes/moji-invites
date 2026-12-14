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

export type CreatePreferenceInput = {
  paymentId: string;
  eventId: string;
  eventTitle: string;
  plan: PlanId;
  amount: number;
  payerEmail?: string | null;
  requestUrl?: string;
};

export type CreatePreferenceResult = {
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint?: string;
};

/** Exported for tests — body sent to POST /checkout/preferences. */
export function buildPreferenceBody(input: CreatePreferenceInput) {
  const catalog = PLANS.find((p) => p.id === input.plan);
  const origin = appOrigin(input.requestUrl);
  const success = `${origin}/checkout/${input.eventId}?mp=success`;
  const pending = `${origin}/checkout/${input.eventId}?mp=pending`;
  const failure = `${origin}/checkout/${input.eventId}?mp=failure`;

  const body: Record<string, unknown> = {
    items: [
      {
        id: input.plan,
        title: `Moji ${catalog?.name ?? input.plan} — ${input.eventTitle}`,
        description: `Invitación digital Moji (${catalog?.name ?? input.plan})`,
        quantity: 1,
        currency_id: "ARS",
        unit_price: input.amount,
      },
    ],
    external_reference: input.paymentId,
    metadata: {
      payment_id: input.paymentId,
      event_id: input.eventId,
      plan: input.plan,
    },
    statement_descriptor: "MOJI",
  };

  if (input.payerEmail) {
    body.payer = { email: input.payerEmail };
  }

  // Docs: do not use localhost in back_urls. Omit auto_return + back_urls locally;
  // set NEXT_PUBLIC_APP_URL to an https tunnel/domain for return + webhook.
  if (isMercadoPagoReturnOrigin(origin)) {
    body.back_urls = { success, pending, failure };
    body.auto_return = "approved";
    body.notification_url = `${origin}/api/checkout/webhook`;
  }

  return body;
}

export async function createCheckoutPreference(
  input: CreatePreferenceInput,
): Promise<CreatePreferenceResult> {
  const body = buildPreferenceBody(input);

  const res = await fetch(`${MP_API}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
    message?: string;
    error?: string;
    cause?: Array<{ code?: string; description?: string }>;
  };
  if (!res.ok || !data.id || !data.init_point) {
    const cause = data.cause?.map((c) => c.description || c.code).filter(Boolean).join("; ");
    throw new Error(
      cause || data.message || data.error || "No se pudo crear la preferencia de Mercado Pago",
    );
  }
  return {
    preferenceId: data.id,
    initPoint: data.init_point,
    sandboxInitPoint: data.sandbox_init_point,
  };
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
  if (status === "approved") return "paid";
  if (status === "rejected" || status === "cancelled" || status === "refunded") {
    return "failed";
  }
  return "pending";
}
