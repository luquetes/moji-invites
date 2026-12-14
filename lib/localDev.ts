/** Local / LAN hosts used for demo shortcuts (e.g. checkout simulate). */

export function isLocalDevOrigin(origin: string): boolean {
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1") {
      return true;
    }
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return true;
    return false;
  } catch {
    return false;
  }
}

export function isLocalDevRequestUrl(requestUrl?: string | null): boolean {
  if (!requestUrl) return false;
  try {
    return isLocalDevOrigin(new URL(requestUrl).origin);
  } catch {
    return false;
  }
}
