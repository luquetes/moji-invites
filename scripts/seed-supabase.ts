/**
 * Wipe Moji app tables and re-insert the Sofía demo seed.
 *
 * Usage:
 *   npm run db:seed
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY in .env.local.
 * Does NOT delete Auth users (Google/email accounts) — clear those in the
 * Supabase Dashboard → Authentication → Users if you want a full reset.
 */
import { getSupabaseAdmin, isSupabaseConfigured, resetSupabaseAdmin } from "../lib/supabase/admin";
import { seedDatabase } from "../lib/seed";

async function main() {
  resetSupabaseAdmin();
  if (!isSupabaseConfigured()) {
    console.error(
      "Missing Supabase env. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local",
    );
    process.exit(1);
  }

  const sb = getSupabaseAdmin();
  const seed = seedDatabase();
  const event = seed.events[0];

  console.log("Wiping app tables…");
  // Children first (FKs); delete all rows.
  for (const table of ["social_posts", "payments", "guests", "events"] as const) {
    const { error } = await sb.from(table).delete().neq("id", "");
    if (error) {
      console.error(`Failed wiping ${table}:`, error.message);
      process.exit(1);
    }
  }

  console.log("Inserting demo event…");
  const { error: eventError } = await sb.from("events").insert({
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
  });
  if (eventError) {
    console.error("Failed inserting event:", eventError.message);
    process.exit(1);
  }

  if (seed.guests.length) {
    const { error } = await sb.from("guests").insert(
      seed.guests.map((g) => ({
        id: g.id,
        event_id: g.eventId,
        name: g.name,
        email: g.email,
        phone: g.phone,
        plus_ones: g.plusOnes,
        token: g.token,
        status: g.status,
        message: g.message,
        dietary: g.dietary,
        song_suggestion: g.songSuggestion,
        responded_at: g.respondedAt ?? null,
      })),
    );
    if (error) {
      console.error("Failed inserting guests:", error.message);
      process.exit(1);
    }
  }

  if (seed.payments.length) {
    const { error } = await sb.from("payments").insert(
      seed.payments.map((p) => ({
        id: p.id,
        event_id: p.eventId,
        provider: p.provider,
        plan: p.plan,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        created_at: p.createdAt,
        preference_id: p.preferenceId ?? null,
        external_reference: p.externalReference ?? p.id,
        mp_payment_id: p.mpPaymentId ?? null,
      })),
    );
    if (error) {
      console.error("Failed inserting payments:", error.message);
      process.exit(1);
    }
  }

  if (seed.socialPosts.length) {
    const { error } = await sb.from("social_posts").insert(
      seed.socialPosts.map((s) => ({
        id: s.id,
        event_id: s.eventId,
        platform: s.platform,
        title: s.title,
        caption: s.caption,
        hashtags: s.hashtags,
        scheduled_at: s.scheduledAt,
        status: s.status,
        created_at: s.createdAt,
      })),
    );
    if (error) {
      console.error("Failed inserting social posts:", error.message);
      process.exit(1);
    }
  }

  console.log("Done.");
  console.log(
    `  event ${event.id} · ${seed.guests.length} guests · ${seed.payments.length} payments · ${seed.socialPosts.length} social posts`,
  );
  console.log("  owner_id is null — claim the demo from Studio after login.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
