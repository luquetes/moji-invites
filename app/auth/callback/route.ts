import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Exchange the auth `code` for a session and set cookies on the redirect response.
 * Keep emailRedirectTo as an exact allow-listed path (no ?next=) — next is read from a cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorDescription = searchParams.get("error_description");
  const nextCookie = request.cookies.get("moji-auth-next")?.value;
  const nextParam = searchParams.get("next");
  const nextRaw = nextCookie || nextParam || "/studio";
  const next = nextRaw.startsWith("/") ? nextRaw : "/studio";

  const fail = (reason: string) => {
    const url = new URL("/login", origin);
    url.searchParams.set("error", "auth");
    url.searchParams.set("reason", reason.slice(0, 180));
    return NextResponse.redirect(url);
  };

  if (errorDescription) {
    return fail(errorDescription);
  }

  if (!code) {
    return fail("missing_code");
  }

  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) {
    return fail("supabase_env");
  }

  // Build the redirect first so Set-Cookie lands on this response (not a discarded one).
  const successRedirect = NextResponse.redirect(`${origin}${next}`);
  successRedirect.cookies.set("moji-auth-next", "", { path: "/", maxAge: 0 });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          successRedirect.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return fail(error.message);
  }

  return successRedirect;
}
