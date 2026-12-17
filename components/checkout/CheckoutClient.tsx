"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { InviteEvent, PlanId } from "@/lib/types";
import { PLANS, formatARS } from "@/lib/format";
import { getTemplate } from "@/lib/templates";
import { cn } from "@/lib/cn";

export function CheckoutClient({
  event: initial,
  mpReturn,
  mpPaymentId,
  mpExternalReference,
}: {
  event: InviteEvent;
  mpReturn?: "success" | "pending" | "failure" | null;
  mpPaymentId?: string | null;
  mpExternalReference?: string | null;
}) {
  const router = useRouter();
  const [event, setEvent] = useState(initial);
  const [plan, setPlan] = useState<PlanId>(initial.plan);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const template = getTemplate(event.templateSlug);
  const selected = PLANS.find((p) => p.id === plan)!;

  useEffect(() => {
    if (!mpReturn || event.paid) return;
    if (mpReturn === "failure") return;
    if (!mpPaymentId && !mpExternalReference) return;

    let cancelled = false;
    setSyncing(true);
    void (async () => {
      try {
        const res = await fetch("/api/checkout/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: event.id,
            mpPaymentId,
            external_reference: mpExternalReference,
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (res.ok && data.event) {
          setEvent(data.event);
          if (data.event.paid) {
            router.replace(`/studio/${event.id}?paid=1`);
          }
        }
      } catch {
        // Webhook may still settle; banner below explains pending.
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mpReturn, mpPaymentId, mpExternalReference, event.id, event.paid, router]);

  async function pay() {
    if (!accepted) {
      setError("Tenés que aceptar los términos y la privacidad.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: event.id, plan, provider: "mercadopago" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "No se pudo iniciar el pago");
      setBusy(false);
      return;
    }
    if (data.redirectUrl) {
      window.location.href = data.redirectUrl as string;
      return;
    }
    router.push(`/studio/${event.id}`);
  }

  if (event.paid) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-display text-4xl">Este set ya está pago</p>
        <p className="mt-3 text-ink/60">
          Podés publicar y enviar invitaciones desde el studio. El pago no publica solo.
        </p>
        <Link
          href={`/studio/${event.id}`}
          className="mt-6 inline-block rounded-full bg-ink px-5 py-2 text-xs uppercase tracking-widest text-cream"
        >
          Ir al studio
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-14">
      <p className="text-xs uppercase tracking-[0.28em] text-gold-deep">Checkout</p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">Adquirir {template?.name}</h1>
      <p className="mt-3 max-w-xl text-ink/65">
        Pagás con Mercado Pago. El cobro aprobado desbloquea publicar y enviar links a
        invitados — no publica solo.
      </p>

      {mpReturn === "failure" ? (
        <p className="mt-4 rounded-2xl border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-rose">
          El pago no se completó. Podés intentar de nuevo cuando quieras.
        </p>
      ) : null}
      {mpReturn === "pending" || (mpReturn === "success" && syncing) ? (
        <p className="mt-4 rounded-2xl border border-ink/10 bg-paper px-4 py-3 text-sm text-ink/70">
          {syncing
            ? "Confirmando el pago…"
            : "Pago pendiente. En cuanto se apruebe, se desbloquea el studio."}
        </p>
      ) : null}
      {mpReturn === "success" && !syncing && !event.paid ? (
        <p className="mt-4 rounded-2xl border border-ink/10 bg-paper px-4 py-3 text-sm text-ink/70">
          Registramos el intento de pago. Si en unos segundos no figura como pago,
          recargá esta página o mirá Studio → Pagos.
        </p>
      ) : null}

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPlan(p.id)}
            className={cn(
              "rounded-[28px] border p-5 text-left",
              plan === p.id ? "border-ink bg-paper shadow-soft" : "border-ink/10",
            )}
          >
            <p className="font-display text-2xl">{p.name}</p>
            <p className="font-display text-3xl">{formatARS(p.price)}</p>
            <p className="mt-1 text-xs text-ink/50">{p.tagline}</p>
            <ul className="mt-4 space-y-1 text-sm text-ink/70">
              {p.features.map((f) => (
                <li key={f}>· {f}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-6 rounded-[28px] border border-ink/10 bg-paper p-6 md:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-ink/45">Medio de pago</p>
          <div className="mt-3">
            <span className="inline-block rounded-full bg-[#009ee3] px-4 py-2 text-sm text-white">
              Mercado Pago
            </span>
          </div>
          <p className="mt-6 text-sm text-ink/65">
            Te redirigimos a Mercado Pago para completar el pago. Al volver,
            confirmamos el estado y desbloqueamos el studio. En pruebas, abrí
            el checkout en una ventana de incógnito sin sesión de Mercado Pago
            y pagá como invitado con tarjeta de prueba.
          </p>
          <label className="mt-6 flex items-start gap-3 text-sm text-ink/70">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-ink/20"
            />
            <span>
              Acepto los{" "}
              <Link href="/terminos" className="underline">
                términos
              </Link>{" "}
              y la{" "}
              <Link href="/privacidad" className="underline">
                privacidad
              </Link>
              .
            </span>
          </label>
        </div>
        <div className="rounded-2xl bg-cream p-5">
          <p className="text-sm text-ink/50">Resumen</p>
          <p className="mt-2 break-words font-display text-3xl">{event.content.title}</p>
          <p className="text-sm">{template?.name}</p>
          <p className="mt-4 font-display text-4xl">{formatARS(selected.price)}</p>
          <button
            type="button"
            disabled={busy || !accepted}
            onClick={() => void pay()}
            className="mt-6 w-full rounded-full bg-ink py-3 text-xs uppercase tracking-[0.18em] text-cream disabled:opacity-60"
          >
            {busy ? "Procesando…" : "Pagar con Mercado Pago"}
          </button>
          {error ? <p className="mt-3 text-sm text-rose">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
