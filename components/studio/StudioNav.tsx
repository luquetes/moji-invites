"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export function StudioNav({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const base = `/studio/${eventId}`;
  const items = [
    { href: base, label: "Resumen", exact: true },
    { href: `${base}/invitados`, label: "Invitados" },
    { href: `${base}/enviar`, label: "Enviar" },
    { href: `${base}/redes`, label: "Redes" },
    { href: `${base}/pagos`, label: "Pagos" },
  ];

  return (
    <aside className="rounded-[28px] border border-ink/10 bg-paper p-5 shadow-soft">
      <p className="font-display text-3xl">Studio</p>
      <p className="mt-1 text-xs uppercase tracking-[0.2em] text-ink/45">Mini backoffice</p>
      <nav className="mt-6 space-y-1">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "block rounded-2xl px-3 py-2 text-sm",
                active ? "bg-ink text-cream" : "hover:bg-cream",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link
        href={`/editor/${eventId}`}
        className="mt-8 block text-xs uppercase tracking-widest text-gold-deep"
      >
        Abrir editor →
      </Link>
      <Link href="/studio" className="mt-3 block text-xs uppercase tracking-widest text-ink/45">
        Mis eventos
      </Link>
    </aside>
  );
}
