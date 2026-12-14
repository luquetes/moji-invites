import fs from "fs";
import path from "path";
import { seedDatabase } from "../lib/seed";

const db = seedDatabase();
const e = db.events[0];
const esc = (v: unknown) => JSON.stringify(v).replace(/'/g, "''");
const q = (s: string) => s.replace(/'/g, "''");

const lines: string[] = [
  "delete from public.social_posts where event_id = 'evt_demo_sofia';",
  "delete from public.payments where event_id = 'evt_demo_sofia';",
  "delete from public.guests where event_id = 'evt_demo_sofia';",
  "delete from public.events where id = 'evt_demo_sofia';",
  `insert into public.events (id, slug, template_slug, plan, paid, published, created_at, updated_at, modules, content, palette_override, published_revision) values ('${e.id}', '${e.slug}', '${e.templateSlug}', '${e.plan}', ${e.paid}, ${e.published}, '${e.createdAt}', '${e.updatedAt}', '${esc(e.modules)}'::jsonb, '${esc(e.content)}'::jsonb, null, '${esc(e.publishedRevision)}'::jsonb);`,
];

for (const g of db.guests) {
  lines.push(
    `insert into public.guests (id, event_id, name, email, phone, plus_ones, token, status, message, dietary, song_suggestion, responded_at) values ('${g.id}', '${g.eventId}', '${q(g.name)}', '${q(g.email)}', '${q(g.phone)}', ${g.plusOnes}, '${g.token}', '${g.status}', '${q(g.message)}', '${q(g.dietary)}', '${q(g.songSuggestion)}', ${g.respondedAt ? `'${g.respondedAt}'` : "null"});`,
  );
}

for (const p of db.payments) {
  lines.push(
    `insert into public.payments (id, event_id, provider, plan, amount, currency, status, created_at) values ('${p.id}', '${p.eventId}', '${p.provider}', '${p.plan}', ${p.amount}, '${p.currency}', '${p.status}', '${p.createdAt}');`,
  );
}

for (const s of db.socialPosts) {
  lines.push(
    `insert into public.social_posts (id, event_id, platform, title, caption, hashtags, scheduled_at, status, created_at) values ('${s.id}', '${s.eventId}', '${s.platform}', '${q(s.title)}', '${q(s.caption)}', '${esc(s.hashtags)}'::jsonb, '${s.scheduledAt}', '${s.status}', '${s.createdAt}');`,
  );
}

const out = path.join(process.cwd(), "supabase-seed.sql");
fs.writeFileSync(out, lines.join("\n"));
console.log(`wrote ${lines.length} statements to ${out}`);
