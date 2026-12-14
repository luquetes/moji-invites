import { listSocialPosts } from "@/lib/store";
import { SocialStudio } from "@/components/studio/SocialStudio";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RedesPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const { event } = await requireOwnedEvent(eventId);
  const posts = await listSocialPosts(event.id);
  return <SocialStudio event={event} posts={posts} />;
}
