import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { requireOwnedEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const q = await searchParams;
  const { event } = await requireOwnedEvent(id, `/checkout/${id}`);

  const mpRaw = typeof q.mp === "string" ? q.mp : null;
  const mpReturn =
    mpRaw === "success" || mpRaw === "pending" || mpRaw === "failure" ? mpRaw : null;

  const pick = (key: string) => {
    const v = q[key];
    return typeof v === "string" ? v : null;
  };

  return (
    <CheckoutClient
      event={event}
      mpReturn={mpReturn}
      mpPaymentId={pick("payment_id") ?? pick("collection_id")}
      mpExternalReference={pick("external_reference")}
    />
  );
}
