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
    <aside className="rounded-[28px] border border-ink/10 bg-paper p-4 shadow-soft sm:p-5">
      <div className="hidden lg:block">
        <p className="font-display text-3xl">Studio</p>
        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-ink/45">Mini backoffice</p>
      </div>

      <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mt-6 lg:flex-col lg:space-y-1 lg:overflow-visible lg:pb-0">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-full px-3 py-2 text-sm lg:rounded-2xl",
                active ? "bg-ink text-cream" : "bg-cream hover:bg-cream lg:bg-transparent lg:hover:bg-cream",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink/8 pt-4 lg:mt-8 lg:block lg:border-0 lg:pt-0">
        <Link
          href={`/editor/${eventId}`}
          className="text-xs uppercase tracking-widest text-gold-deep lg:mt-0 lg:block"
        >
          Abrir editor →
        </Link>
        <Link
          href="/studio"
          className="text-xs uppercase tracking-widest text-ink/45 lg:mt-3 lg:block"
        >
          Mis eventos
        </Link>
      </div>
    </aside>
  );
}
