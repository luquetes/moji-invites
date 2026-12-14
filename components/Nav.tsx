"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";

const links = [
  { href: "/modelos", label: "Modelos" },
  { href: "/#como-funciona", label: "Cómo funciona", short: "Cómo" },
  { href: "/studio", label: "Studio" },
];

export function Nav({
  signedIn = false,
  userEmail,
}: {
  signedIn?: boolean;
  userEmail?: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname.startsWith("/i/") || pathname.startsWith("/editor")) return null;

  const authControl = signedIn ? (
    <div className="flex items-center gap-3">
      <span
        className="hidden max-w-[10rem] truncate text-xs text-ink/45 sm:inline"
        title={userEmail ?? undefined}
      >
        {userEmail}
      </span>
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="rounded-full border border-ink/20 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em]"
        >
          Salir
        </button>
      </form>
    </div>
  ) : pathname !== "/login" ? (
    <Link
      href="/login"
      className="rounded-full bg-ink px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-cream"
    >
      Entrar
    </Link>
  ) : null;

  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Link href="/" className="flex min-w-0 items-baseline gap-2">
          <span className="font-display text-3xl tracking-tight">Moji</span>
          <span className="hidden text-xs uppercase tracking-[0.22em] text-ink/50 sm:inline">
            invitaciones
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "text-ink/70 transition hover:text-ink",
                pathname.startsWith(link.href) && "text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
          {authControl}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          {authControl}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-full border border-ink/15 p-2 text-ink/70"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className="border-t border-ink/5 bg-cream px-5 py-4 md:hidden"
        >
          <nav className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-2xl px-3 py-3 text-sm text-ink/70",
                  pathname.startsWith(link.href) && "bg-paper text-ink",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
