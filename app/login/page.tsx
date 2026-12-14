import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const user = await getAuthUser();
  if (user) redirect(next?.startsWith("/") ? next : "/studio");

  return (
    <div className="mx-auto max-w-md px-5 py-20">
      <p className="text-xs uppercase tracking-[0.28em] text-gold-deep">Tu cuenta</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl">Entrá a Moji</h1>
      <p className="mt-3 text-ink/65">
        Entrá con Google o con un link por mail para guardar tus invitaciones,
        publicar y ver el RSVP. Tus invitados no necesitan cuenta: reciben el link
        y confirman.
      </p>
      {error === "auth" ? (
        <div className="mt-4 rounded-2xl bg-rose/10 px-4 py-3 text-sm text-rose">
          <p>No pudimos completar el inicio de sesión. Pedí un link nuevo.</p>
        </div>
      ) : null}
      <div className="mt-8">
        <LoginForm nextPath={next?.startsWith("/") ? next : "/studio"} />
      </div>
      <p className="mt-8 text-sm text-ink/50">
        <Link href="/" className="underline">
          Volver al inicio
        </Link>
      </p>
    </div>
  );
}
