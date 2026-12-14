import { EditorShell } from "@/components/editor/EditorShell";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireOwnedEvent(id, `/editor/${id}`);
  return <EditorShell initial={event} />;
}
