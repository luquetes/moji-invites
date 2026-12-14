import Link from "next/link";
import { requireAuthUser } from "@/lib/auth";
import { listEventsByOwner } from "@/lib/store";
import { ClaimDemoButton } from "@/components/studio/ClaimDemoButton";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function StudioIndexPage() {
  const user = await requireAuthUser("/studio");
  const events = await listEventsByOwner(user.id);

  if (events.length === 1) {
    redirect(`/studio/${events[0].id}`);
  }

  return (
    <div className="max-w-2xl">
      <p className="text-xs uppercase tracking-[0.28em] text-gold-deep">Studio</p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">Tus eventos</h1>
      <p className="mt-2 text-ink/60">
        {user.email ? `Sesión: ${user.email}` : "Sesión iniciada"}
      </p>

      {events.length === 0 ? (
        <div className="mt-10 space-y-6">
          <p className="text-ink/65">
            Todavía no tenés invitaciones. Empezá desde un modelo, o tomá el demo
            de Sofía & Martín si sigue libre.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/modelos"
              className="rounded-full bg-ink px-5 py-3 text-xs uppercase tracking-[0.16em] text-cream"
            >
              Ver modelos
            </Link>
            <ClaimDemoButton />
          </div>
        </div>
      ) : (
        <ul className="mt-10 space-y-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/studio/${event.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-4 hover:border-ink/25"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{event.content.title}</p>
                  <p className="truncate text-xs text-ink/45">
                    /i/{event.slug} · {event.paid ? "Pago" : "Sin pago"} ·{" "}
                    {event.published ? "Publicada" : "Borrador"}
                  </p>
                </div>
                <span className="shrink-0 text-xs uppercase tracking-widest text-gold-deep">
                  Abrir
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <form action="/auth/signout" method="post" className="mt-12">
        <button type="submit" className="text-sm text-ink/50 underline">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
