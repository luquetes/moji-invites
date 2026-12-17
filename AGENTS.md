# Agents

Read **[CLAUDE.md](./CLAUDE.md)** before changing product behavior. It is the source of truth for what Moji is, the draft-vs-live invitation model, editor persistence, and publish/RSVP rules.

Cursor, Claude Code, Codex, and other agents should treat that file as standing project context.

## Cursor Cloud specific instructions

- Prefer the **Vercel deployment** for anything involving auth, Supabase redirects, or Mercado Pago. Ephemeral tunnels break magic links and OAuth allowlists.
- Mercado Pago: Checkout Pro via **Orders API** (`POST /v1/orders`). Sandbox: test Access Token + log in as the app’s test **Comprador** (same country). Guest/real sessions against a test seller → “una de las partes es de prueba”.
- Secrets for Cloud Agents (if used for coding only) come from the Cloud Agents dashboard (same names as `.env.example`). Do not invent keys; without `SUPABASE_SECRET_KEY` the app uses `data/db.json`.
- After shipping a change: push to GitHub → Vercel deploys → test on the stable `*.vercel.app` (or custom) URL. Update Supabase Auth Site URL / Redirect URLs and Google OAuth origins when the production host changes.
