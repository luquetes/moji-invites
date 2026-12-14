import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getEvent } from "@/lib/store";
import { isEventOwner, type AuthUser } from "@/lib/auth";
import type { InviteEvent } from "@/lib/types";

export async function requireApiUser(): Promise<
  { user: AuthUser } | { error: NextResponse }
> {
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) {
      return {
        error: NextResponse.json({ error: "Tenés que iniciar sesión." }, { status: 401 }),
      };
    }
    const claims = data.claims as { sub: string; email?: string };
    return { user: { id: claims.sub, email: claims.email } };
  } catch {
    return {
      error: NextResponse.json({ error: "Auth no configurada." }, { status: 503 }),
    };
  }
}

export async function requireApiOwnedEvent(
  eventId: string,
): Promise<{ user: AuthUser; event: InviteEvent } | { error: NextResponse }> {
  const auth = await requireApiUser();
  if ("error" in auth) return auth;
  const event = await getEvent(eventId);
  if (!event) {
    return { error: NextResponse.json({ error: "Evento no encontrado" }, { status: 404 }) };
  }
  if (!isEventOwner(event, auth.user.id)) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 403 }) };
  }
  return { user: auth.user, event };
}
