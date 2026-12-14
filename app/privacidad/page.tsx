import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacidad — Moji",
  description: "Cómo Moji trata los datos de anfitriones e invitados.",
};

export default function PrivacidadPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <p className="text-xs uppercase tracking-[0.28em] text-gold-deep">Legal</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl">Privacidad</h1>
      <p className="mt-4 text-sm text-ink/50">Última actualización: 14 de diciembre de 2026</p>

      <div className="prose-moji mt-10 space-y-6 text-ink/75">
        <p>
          Moji es un producto de invitaciones digitales. Tratamos datos para que
          puedas armar, publicar y enviar tu invitación, y para que tus invitados
          confirmen asistencia.
        </p>
        <h2 className="font-display text-2xl text-ink">Qué datos usamos</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Datos del anfitrión: contacto y datos del evento que cargás en el editor.</li>
          <li>
            Datos de invitados: nombre, email, teléfono y respuestas de RSVP que
            vos o ellos cargan.
          </li>
          <li>Datos de pago: los procesa el proveedor de pagos (p. ej. Mercado Pago).</li>
        </ul>
        <h2 className="font-display text-2xl text-ink">Para qué</h2>
        <p>
          Prestar el servicio (edición, publicación, envío de links, RSVP),
          mejorar el producto y cumplir obligaciones legales. No vendemos listas
          de invitados.
        </p>
        <h2 className="font-display text-2xl text-ink">Conservación y derechos</h2>
        <p>
          Conservamos los datos mientras el evento esté activo en la plataforma o
          según plazos legales. Podés pedir acceso, corrección o baja escribiendo
          a{" "}
          <a className="underline" href="mailto:hola@moji.invites">
            hola@moji.invites
          </a>
          .
        </p>
        <p className="text-sm text-ink/50">
          Este texto es una base para el lanzamiento. Se actualizará cuando haya
          entidad facturadora y proveedor de pagos en producción.
        </p>
      </div>

      <Link href="/" className="mt-12 inline-block text-sm uppercase tracking-widest text-gold-deep">
        Volver al inicio
      </Link>
    </article>
  );
}
