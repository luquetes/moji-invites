import { describe, expect, it, afterEach } from "vitest";
import { publicOrigin, shouldRedirectToCanonical } from "./publicUrl";

describe("publicOrigin", () => {
  const keys = ["NEXT_PUBLIC_APP_URL", "APP_URL"] as const;
  const saved: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const k of keys) {
      if (k in saved) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
        delete saved[k];
      }
    }
  });

  function stash(key: (typeof keys)[number]) {
    if (!(key in saved)) saved[key] = process.env[key];
  }

  it("prefers NEXT_PUBLIC_APP_URL over fallback", () => {
    for (const k of keys) stash(k);
    process.env.NEXT_PUBLIC_APP_URL = "https://moji-invites.vercel.app/";
    delete process.env.APP_URL;
    expect(publicOrigin("https://moji-invites-luquetes-projects.vercel.app")).toBe(
      "https://moji-invites.vercel.app",
    );
  });
});

describe("shouldRedirectToCanonical", () => {
  const key = "NEXT_PUBLIC_APP_URL";
  let saved: string | undefined;

  afterEach(() => {
    if (saved === undefined) delete process.env[key];
    else process.env[key] = saved;
  });

  it("redirects alternate vercel hosts to the canonical app URL", () => {
    saved = process.env[key];
    process.env[key] = "https://moji-invites.vercel.app";
    expect(shouldRedirectToCanonical("moji-invites-luquetes-projects.vercel.app")).toBe(true);
    expect(shouldRedirectToCanonical("moji-invites-abc123-luquetes-projects.vercel.app")).toBe(true);
    expect(shouldRedirectToCanonical("moji-invites.vercel.app")).toBe(false);
    expect(shouldRedirectToCanonical("localhost")).toBe(false);
  });
});
