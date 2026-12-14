import Link from "next/link";
import { listGuests } from "@/lib/store";
import { SendList } from "@/components/studio/SendList";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EnviarPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const { event } = await requireOwnedEvent(eventId);
  const guests = await listGuests(event.id);
  const base = `/studio/${event.id}`;

  if (!event.paid) {
    return (
      <div>
        <h1 className="font-display text-4xl">Enviar invitación</h1>
        <p className="mt-2 max-w-xl text-ink/60">
          El envío se desbloquea cuando el template está pago y la invitación
          publicada.
        </p>
        <Link
          href={`/checkout/${event.id}`}
          className="mt-6 inline-block rounded-full bg-ink px-5 py-2 text-xs uppercase tracking-widest text-cream"
        >
          Ir a pagar
        </Link>
      </div>
    );
  }

  if (!event.published) {
    return (
      <div>
        <h1 className="font-display text-4xl">Enviar invitación</h1>
        <p className="mt-2 max-w-xl text-ink/60">
          Primero publicá desde el Studio o el editor. Los invitados solo ven la
          versión en vivo, no el borrador.
        </p>
        <Link
          href={base}
          className="mt-6 inline-block rounded-full bg-ink px-5 py-2 text-xs uppercase tracking-widest text-cream"
        >
          Ir al resumen
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-4xl">Enviar invitación</h1>
      <ol className="mt-4 max-w-xl list-decimal space-y-2 pl-5 text-sm text-ink/65">
        <li>
          Cargá invitados en{" "}
          <Link href={`${base}/invitados`} className="underline">
            Invitados
          </Link>{" "}
          (nombre + WhatsApp o mail).
        </li>
        <li>Copiá el link personalizado o abrí WhatsApp / mail con el mensaje armado.</li>
        <li>Ellos tocan el link, ven la invitación y eligen Ahí voy / No puedo.</li>
        <li>El RSVP aparece solo en tu Studio.</li>
      </ol>
      <SendList event={event} guests={guests} />
    </div>
  );
}
