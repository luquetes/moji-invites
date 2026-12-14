import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Términos — Moji",
  description: "Condiciones de uso de Moji invitaciones digitales.",
};

export default function TerminosPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <p className="text-xs uppercase tracking-[0.28em] text-gold-deep">Legal</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl">Términos de uso</h1>
      <p className="mt-4 text-sm text-ink/50">Última actualización: 14 de diciembre de 2026</p>

      <div className="mt-10 space-y-6 text-ink/75">
        <p>
          Al usar Moji aceptás estas condiciones. El servicio permite crear,
          personalizar, pagar, publicar y compartir invitaciones digitales, y
          recolectar confirmaciones (RSVP).
        </p>
        <h2 className="font-display text-2xl text-ink">El servicio</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>El borrador no es la versión pública: solo se publica de forma explícita.</li>
          <li>Publicar, enviar links e invitar con RSVP requiere el plan pago correspondiente.</li>
          <li>
            El envío a invitados se hace desde tu dispositivo (WhatsApp, mail o
            copiando el link). Moji no envía mensajes masivos en tu nombre.
          </li>
        </ul>
        <h2 className="font-display text-2xl text-ink">Pagos</h2>
        <p>
          Los precios se muestran en pesos argentinos. El cobro lo procesa el
          proveedor de pagos indicado en el checkout. Un pago aprobado desbloquea
          publicar y enviar; no publica automáticamente tu invitación.
        </p>
        <h2 className="font-display text-2xl text-ink">Tu contenido</h2>
        <p>
          Sos responsable de los textos, fotos y datos de invitados que cargues.
          No uses Moji para contenido ilegal o que vulnere derechos de terceros.
        </p>
        <h2 className="font-display text-2xl text-ink">Contacto</h2>
        <p>
          Consultas:{" "}
          <a className="underline" href="mailto:hola@moji.invites">
            hola@moji.invites
          </a>
          .
        </p>
        <p className="text-sm text-ink/50">
          Texto base para el soft launch. Se complementará con datos de la
          empresa y política de reembolsos al activar cobros reales.
        </p>
      </div>

      <Link href="/" className="mt-12 inline-block text-sm uppercase tracking-widest text-gold-deep">
        Volver al inicio
      </Link>
    </article>
  );
}
