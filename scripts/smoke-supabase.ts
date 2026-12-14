import { isSupabaseConfigured, getSupabaseAdmin } from "../lib/supabase/admin";

async function main() {
  if (!isSupabaseConfigured()) {
    console.error("NOT_CONFIGURED: missing URL or SUPABASE_SECRET_KEY");
    process.exit(1);
  }
  const { data, error } = await getSupabaseAdmin()
    .from("events")
    .select("id, slug, paid, published")
    .eq("id", "evt_demo_sofia")
    .maybeSingle();
  if (error) {
    console.error("ERROR", error.message);
    process.exit(1);
  }
  if (!data) {
    console.error("MISSING_DEMO_EVENT");
    process.exit(1);
  }
  console.log("OK", data);
}

main();
