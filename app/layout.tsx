import type { ReactNode } from "react";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { getAuthUser } from "@/lib/auth";

export const metadata = {
  title: "Moji — Invitaciones digitales",
  description:
    "Sets de templates customizables, editor en vivo, RSVP, pagos y publicaciones programadas para tu evento.",
};

/**
 * Google Fonts via stylesheet (not next/font/google).
 * next/font fetches at build time and flakes on Vercel when Google returns
 * extensionless /l/font?kit= URLs (next.js#99114).
 */
const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Cormorant+Garamond:wght@400;500;600;700",
    "family=Cinzel:wght@400;600;700",
    "family=Fraunces:wght@400;600;700",
    "family=Playfair+Display:wght@400;600;700",
    "family=Outfit:wght@300;400;500;600;700",
    "family=Great+Vibes",
  ].join("&") +
  "&display=swap";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getAuthUser();

  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={GOOGLE_FONTS_HREF} rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-cream font-body text-ink antialiased">
        <Nav signedIn={Boolean(user)} userEmail={user?.email} />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
