/**
 * Canonical public origin for auth redirects, guest links, and Mercado Pago returns.
 * Prefer NEXT_PUBLIC_APP_URL so alternate Vercel hosts
 * (e.g. moji-invites-luquetes-projects.vercel.app) never leak into callbacks.
 */
export function publicOrigin(fallback?: string): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }
  if (fallback) {
    try {
      return new URL(fallback).origin;
    } catch {
      return fallback.replace(/\/$/, "");
    }
  }
  return "http://localhost:3000";
}

/** True when host should 308 to the canonical public origin. */
export function shouldRedirectToCanonical(hostname: string): boolean {
  const canonical = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!canonical) return false;
  let canonicalHost: string;
  try {
    canonicalHost = new URL(canonical).hostname.toLowerCase();
  } catch {
    return false;
  }
  const host = hostname.toLowerCase();
  if (host === canonicalHost) return false;
  if (host === "localhost" || host === "127.0.0.1") return false;
  // Alternate production / deployment aliases on Vercel
  return host.endsWith(".vercel.app");
}
