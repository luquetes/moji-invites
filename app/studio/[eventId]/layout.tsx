import type { ReactNode } from "react";
import { StudioNav } from "@/components/studio/StudioNav";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StudioEventLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  await requireOwnedEvent(eventId);

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <StudioNav eventId={eventId} />
      <div>{children}</div>
    </div>
  );
}
