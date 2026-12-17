"use client";

import { useEffect, useState } from "react";
import type { Guest, InviteEvent } from "@/lib/types";
import { inviteUrl, whatsappLink } from "@/lib/format";
import { asPublishedEvent, publicSlug } from "@/lib/eventRevision";
import { publicOrigin } from "@/lib/publicUrl";

export function SendList({ event, guests }: { event: InviteEvent; guests: Guest[] }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => setOrigin(publicOrigin(window.location.origin)), []);
  const live = asPublishedEvent(event) ?? event;
  const slug = publicSlug(event);
  const openUrl = origin ? inviteUrl(origin, slug) : "";

  async function copy(label: string, value: string) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(null), 1600);
  }

  return (
    <div className="mt-8 space-y-8">
      <div className="rounded-3xl border border-ink/10 bg-paper p-5">
        <p className="text-xs uppercase tracking-[0.22em] text-gold-deep">Link abierto</p>
        <p className="mt-2 text-sm text-ink/60">
          Para stories o grupos. Quien abre puede confirmar, pero no lleva el
          nombre pre-cargado. Para RSVP ordenado, preferí el link por invitado.
        </p>
        <p className="mt-3 max-w-full truncate font-mono text-xs text-ink/45">{openUrl || "…"}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copy("open", openUrl)}
            className="rounded-full bg-cream px-3 py-1 text-xs uppercase tracking-widest"
          >
            {copied === "open" ? "Copiado" : "Copiar link"}
          </button>
          <a
            href={
              openUrl
                ? whatsappLink(
                    "",
                    `Te invitamos a ${live.content.title}. Abrí la invitación: ${openUrl}`,
                  )
                : undefined
            }
            className="rounded-full bg-[#25d366] px-3 py-1 text-xs uppercase tracking-widest text-white"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-gold-deep">Por invitado</p>
        <p className="mt-2 max-w-2xl text-sm text-ink/60">
          Cada link incluye un token: abre la invitación con su nombre y guarda el
          sí/no en Studio. Moji no envía el mensaje por vos — abre WhatsApp o mail
          en tu celular con el texto listo.
        </p>
      </div>

      {guests.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/15 px-4 py-6 text-sm text-ink/50">
          Todavía no hay invitados. Cargalos en Invitados y volvé acá para mandar
          cada link.
        </p>
      ) : (
        <div className="space-y-3">
          {guests.map((guest) => {
            const url = origin ? inviteUrl(origin, slug, guest.token) : "";
            const text = `${guest.name}, estás invitadx a ${live.content.title}. Abrí tu invitación: ${url}`;
            const phone = guest.phone.replace(/\D/g, "");
            const canWhatsApp = phone.length >= 8;
            const canMail = Boolean(guest.email.trim());
            return (
              <div
                key={guest.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{guest.name}</p>
                  <p className="max-w-md truncate text-xs text-ink/45">{url || "…"}</p>
                  {!canWhatsApp && !canMail ? (
                    <p className="mt-1 text-xs text-ink/40">Sin teléfono ni mail — usá Copiar.</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copy(guest.id, url)}
                    className="rounded-full bg-cream px-3 py-1 text-xs uppercase tracking-widest"
                  >
                    {copied === guest.id ? "Copiado" : "Copiar"}
                  </button>
                  {canWhatsApp ? (
                    <a
                      href={whatsappLink(guest.phone, text)}
                      className="rounded-full bg-[#25d366] px-3 py-1 text-xs uppercase tracking-widest text-white"
                    >
                      WhatsApp
                    </a>
                  ) : null}
                  {canMail ? (
                    <a
                      href={`mailto:${guest.email}?subject=${encodeURIComponent(live.content.title)}&body=${encodeURIComponent(text)}`}
                      className="rounded-full border border-ink/15 px-3 py-1 text-xs uppercase tracking-widest"
                    >
                      Mail
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
