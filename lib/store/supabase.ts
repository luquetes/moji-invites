import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { matchesSlug, normalizeEvent } from "@/lib/eventRevision";
import type {
  Guest,
  InviteEvent,
  Payment,
  PlanId,
  SocialPost,
} from "@/lib/types";

type EventRow = {
  id: string;
  owner_id: string | null;
  slug: string;
  template_slug: string;
  plan: PlanId;
  paid: boolean;
  published: boolean;
  created_at: string;
  updated_at: string;
  modules: InviteEvent["modules"];
  content: InviteEvent["content"];
  palette_override: InviteEvent["paletteOverride"] | null;
  published_revision: InviteEvent["publishedRevision"] | null;
};

type GuestRow = {
  id: string;
  event_id: string;
  name: string;
  email: string;
  phone: string;
  plus_ones: number;
  token: string;
  status: Guest["status"];
  message: string;
  dietary: string;
  song_suggestion: string;
  responded_at: string | null;
};

type PaymentRow = {
  id: string;
  event_id: string;
  provider: Payment["provider"];
  plan: PlanId;
  amount: number;
  currency: "ARS";
  status: Payment["status"];
  created_at: string;
  preference_id?: string | null;
  external_reference?: string | null;
  mp_payment_id?: string | null;
};

type SocialRow = {
  id: string;
  event_id: string;
  platform: SocialPost["platform"];
  title: string;
  caption: string;
  hashtags: string[];
  scheduled_at: string;
  status: SocialPost["status"];
  created_at: string;
};

function rowToEvent(row: EventRow): InviteEvent {
  return normalizeEvent({
    id: row.id,
    ownerId: row.owner_id,
    slug: row.slug,
    templateSlug: row.template_slug,
    plan: row.plan,
    paid: row.paid,
    published: row.published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    modules: row.modules,
    content: row.content,
    paletteOverride: row.palette_override ?? undefined,
    publishedRevision: row.published_revision,
  });
}

function eventToRow(event: InviteEvent): EventRow {
  return {
    id: event.id,
    owner_id: event.ownerId ?? null,
    slug: event.slug,
    template_slug: event.templateSlug,
    plan: event.plan,
    paid: event.paid,
    published: event.published,
    created_at: event.createdAt,
    updated_at: event.updatedAt,
    modules: event.modules,
    content: event.content,
    palette_override: event.paletteOverride ?? null,
    published_revision: event.publishedRevision ?? null,
  };
}

function rowToGuest(row: GuestRow): Guest {
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    plusOnes: row.plus_ones ?? 0,
    token: row.token,
    status: row.status,
    message: row.message ?? "",
    dietary: row.dietary ?? "",
    songSuggestion: row.song_suggestion ?? "",
    respondedAt: row.responded_at ?? undefined,
  };
}

function guestToRow(guest: Guest): GuestRow {
  return {
    id: guest.id,
    event_id: guest.eventId,
    name: guest.name,
    email: guest.email,
    phone: guest.phone,
    plus_ones: guest.plusOnes,
    token: guest.token,
    status: guest.status,
    message: guest.message,
    dietary: guest.dietary,
    song_suggestion: guest.songSuggestion,
    responded_at: guest.respondedAt ?? null,
  };
}

function rowToPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    eventId: row.event_id,
    provider: row.provider,
    plan: row.plan,
    amount: row.amount,
    currency: row.currency,
    status: row.status,
    createdAt: row.created_at,
    preferenceId: row.preference_id ?? undefined,
    externalReference: row.external_reference ?? undefined,
    mpPaymentId: row.mp_payment_id ?? undefined,
  };
}

function paymentToRow(payment: Payment): PaymentRow {
  return {
    id: payment.id,
    event_id: payment.eventId,
    provider: payment.provider,
    plan: payment.plan,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status,
    created_at: payment.createdAt,
    preference_id: payment.preferenceId ?? null,
    external_reference: payment.externalReference ?? null,
    mp_payment_id: payment.mpPaymentId ?? null,
  };
}

function rowToSocial(row: SocialRow): SocialPost {
  return {
    id: row.id,
    eventId: row.event_id,
    platform: row.platform,
    title: row.title,
    caption: row.caption,
    hashtags: row.hashtags ?? [],
    scheduledAt: row.scheduled_at,
    status: row.status,
    createdAt: row.created_at,
  };
}

function socialToRow(post: SocialPost): SocialRow {
  return {
    id: post.id,
    event_id: post.eventId,
    platform: post.platform,
    title: post.title,
    caption: post.caption,
    hashtags: post.hashtags,
    scheduled_at: post.scheduledAt,
    status: post.status,
    created_at: post.createdAt,
  };
}

function throwIfError(error: { message: string } | null, context: string): void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export const supabaseStore = {
  async listEvents(): Promise<InviteEvent[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .select("*")
      .order("updated_at", { ascending: false });
    throwIfError(error, "listEvents");
    return (data as EventRow[] | null)?.map(rowToEvent) ?? [];
  },

  async getActiveEvent(): Promise<InviteEvent | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    throwIfError(error, "getActiveEvent");
    return data ? rowToEvent(data as EventRow) : undefined;
  },

  async listEventsByOwner(ownerId: string): Promise<InviteEvent[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .select("*")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false });
    throwIfError(error, "listEventsByOwner");
    return (data as EventRow[] | null)?.map(rowToEvent) ?? [];
  },

  async claimUnownedEvent(eventId: string, ownerId: string): Promise<InviteEvent | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .update({ owner_id: ownerId, updated_at: new Date().toISOString() })
      .eq("id", eventId)
      .is("owner_id", null)
      .select("*")
      .maybeSingle();
    throwIfError(error, "claimUnownedEvent");
    return data ? rowToEvent(data as EventRow) : undefined;
  },

  async getEvent(id: string): Promise<InviteEvent | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error, "getEvent");
    return data ? rowToEvent(data as EventRow) : undefined;
  },

  async getEventBySlug(slug: string): Promise<InviteEvent | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .select("*")
      .or(`slug.eq.${slug},published_revision->>slug.eq.${slug}`);
    throwIfError(error, "getEventBySlug");
    const rows = (data as EventRow[] | null) ?? [];
    const hit = rows.find((row) => matchesSlug(rowToEvent(row), slug));
    return hit ? rowToEvent(hit) : undefined;
  },

  async upsertEvent(event: InviteEvent): Promise<InviteEvent> {
    const next = normalizeEvent({ ...event, updatedAt: new Date().toISOString() });
    const { data, error } = await getSupabaseAdmin()
      .from("events")
      .upsert(eventToRow(next), { onConflict: "id" })
      .select("*")
      .single();
    throwIfError(error, "upsertEvent");
    return rowToEvent(data as EventRow);
  },

  async listGuests(eventId: string): Promise<Guest[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("guests")
      .select("*")
      .eq("event_id", eventId);
    throwIfError(error, "listGuests");
    return (data as GuestRow[] | null)?.map(rowToGuest) ?? [];
  },

  async getGuestByToken(token: string): Promise<Guest | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("guests")
      .select("*")
      .eq("token", token)
      .maybeSingle();
    throwIfError(error, "getGuestByToken");
    return data ? rowToGuest(data as GuestRow) : undefined;
  },

  async upsertGuest(guest: Guest): Promise<Guest> {
    const { data, error } = await getSupabaseAdmin()
      .from("guests")
      .upsert(guestToRow(guest), { onConflict: "id" })
      .select("*")
      .single();
    throwIfError(error, "upsertGuest");
    return rowToGuest(data as GuestRow);
  },

  async listPayments(eventId: string): Promise<Payment[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .select("*")
      .eq("event_id", eventId)
      .order("created_at", { ascending: false });
    throwIfError(error, "listPayments");
    return (data as PaymentRow[] | null)?.map(rowToPayment) ?? [];
  },

  async addPayment(payment: Payment): Promise<Payment> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .insert(paymentToRow(payment))
      .select("*")
      .single();
    throwIfError(error, "addPayment");
    return rowToPayment(data as PaymentRow);
  },

  async upsertPayment(payment: Payment): Promise<Payment> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .upsert(paymentToRow(payment), { onConflict: "id" })
      .select("*")
      .single();
    throwIfError(error, "upsertPayment");
    return rowToPayment(data as PaymentRow);
  },

  async getPayment(id: string): Promise<Payment | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error, "getPayment");
    return data ? rowToPayment(data as PaymentRow) : undefined;
  },

  async getPaymentByExternalReference(
    externalReference: string,
  ): Promise<Payment | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .select("*")
      .eq("external_reference", externalReference)
      .maybeSingle();
    throwIfError(error, "getPaymentByExternalReference");
    return data ? rowToPayment(data as PaymentRow) : undefined;
  },

  async getPaymentByMpPaymentId(mpPaymentId: string): Promise<Payment | undefined> {
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .select("*")
      .eq("mp_payment_id", mpPaymentId)
      .maybeSingle();
    throwIfError(error, "getPaymentByMpPaymentId");
    return data ? rowToPayment(data as PaymentRow) : undefined;
  },

  async listSocialPosts(eventId: string): Promise<SocialPost[]> {
    const { data, error } = await getSupabaseAdmin()
      .from("social_posts")
      .select("*")
      .eq("event_id", eventId)
      .order("scheduled_at", { ascending: true });
    throwIfError(error, "listSocialPosts");
    return (data as SocialRow[] | null)?.map(rowToSocial) ?? [];
  },

  async upsertSocialPost(post: SocialPost): Promise<SocialPost> {
    const { data, error } = await getSupabaseAdmin()
      .from("social_posts")
      .upsert(socialToRow(post), { onConflict: "id" })
      .select("*")
      .single();
    throwIfError(error, "upsertSocialPost");
    return rowToSocial(data as SocialRow);
  },
};
