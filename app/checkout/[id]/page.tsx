import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { event } = await requireOwnedEvent(id, `/checkout/${id}`);
  return <CheckoutClient event={event} />;
}
