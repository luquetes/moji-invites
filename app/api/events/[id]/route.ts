import { NextResponse } from "next/server";
import { getEvent, upsertEvent } from "@/lib/store";
import { applyEventPatch, type EventPatch } from "@/lib/eventPatch";
import { withEventLock } from "@/lib/lock";
import { requireApiOwnedEvent, requireApiUser } from "@/lib/apiAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const owned = await requireApiOwnedEvent(id);
  if ("error" in owned) {
    // Public-ish read for owners only; guests use /i/[slug]
    return owned.error;
  }
  return NextResponse.json({ event: owned.event });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;

  const patch = (await request.json()) as EventPatch;

  return withEventLock(id, async () => {
    const current = await getEvent(id);
    if (!current) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
    if (current.ownerId !== auth.user.id) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const result = applyEventPatch(current, patch);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 402 });
    }

    // Never let a client reassign ownership via patch body.
    const next = { ...result.event, ownerId: current.ownerId };
    return NextResponse.json({ event: await upsertEvent(next) });
  });
}
