import { createServerClient } from "@supabase/ssr";
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/** Magic-link confirm when the email template uses token_hash (works across browsers). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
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

  if (!token_hash || !type) {
    return fail("missing_token");
  }

  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) {
    return fail("supabase_env");
  }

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

  const { error } = await supabase.auth.verifyOtp({ type, token_hash });
  if (error) {
    return fail(error.message);
  }

  return successRedirect;
}
