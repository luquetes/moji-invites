import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { getEvent } from "@/lib/store";
import type { InviteEvent } from "@/lib/types";

export type AuthUser = {
  id: string;
  email?: string;
};

/** Verified user from cookie JWT, or null. */
export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;
    const claims = data.claims as { sub: string; email?: string };
    return { id: claims.sub, email: claims.email };
  } catch {
    return null;
  }
}

export async function requireAuthUser(returnTo?: string): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    const q = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/login${q}`);
  }
  return user;
}

export function isEventOwner(event: InviteEvent, userId: string): boolean {
  return Boolean(event.ownerId && event.ownerId === userId);
}

/** Load event and ensure the signed-in user owns it (or redirect/404). */
export async function requireOwnedEvent(
  eventId: string,
  returnTo?: string,
): Promise<{ user: AuthUser; event: InviteEvent }> {
  const user = await requireAuthUser(returnTo ?? `/studio/${eventId}`);
  const event = await getEvent(eventId);
  if (!event || !isEventOwner(event, user.id)) {
    redirect("/studio");
  }
  return { user, event };
}
