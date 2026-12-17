import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { publicOrigin } from "@/lib/publicUrl";

/** Clears the Moji/Supabase session. Google account picker is forced on next sign-in via prompt=select_account. */
export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  const origin = publicOrigin(new URL(request.url).origin);
  return NextResponse.redirect(`${origin}/login`, { status: 303 });
}
