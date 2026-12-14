import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/apiAuth";
import { claimUnownedEvent, listEventsByOwner } from "@/lib/store";
import { DEMO_EVENT_ID } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Claim the seed demo event if it still has no owner (local/onboarding). */
export async function POST() {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;

  const owned = await listEventsByOwner(auth.user.id);
  if (owned.length > 0) {
    return NextResponse.json({ event: owned[0] });
  }

  const claimed = await claimUnownedEvent(DEMO_EVENT_ID, auth.user.id);
  if (!claimed) {
    return NextResponse.json(
      { error: "El demo ya tiene dueño. Creá un evento desde Modelos." },
      { status: 409 },
    );
  }
  return NextResponse.json({ event: claimed });
}
