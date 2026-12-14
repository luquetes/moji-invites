import { getActiveEvent, listSocialPosts } from "@/lib/store";
import { SocialStudio } from "@/components/studio/SocialStudio";

export const dynamic = "force-dynamic";

export default async function RedesPage() {
  const event = await getActiveEvent();
  if (!event) return <p>No hay evento.</p>;
  const posts = await listSocialPosts(event.id);
  return <SocialStudio event={event} posts={posts} />;
}
