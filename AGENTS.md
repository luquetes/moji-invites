# Agents

Read **[CLAUDE.md](./CLAUDE.md)** before changing product behavior. It is the source of truth for what Moji is, the draft-vs-live invitation model, editor persistence, and publish/RSVP rules.

Cursor, Claude Code, Codex, and other agents should treat that file as standing project context.

## Cursor Cloud specific instructions

- Dev server: `npm run dev` (binds `0.0.0.0:3000`). Port `3000` is declared in `.cursor/environment.json` for Preview.
- Secrets come from the Cloud Agents dashboard (same names as `.env.example`). Do not invent keys; without `SUPABASE_SECRET_KEY` the app uses `data/db.json`.
- **Preview in Cursor** (Agents UI): open Forwarded Ports / Preview for port 3000 — enough to try the app from the phone session.
- **Public HTTPS URL** (open outside Cursor, share, or real Mercado Pago returns): with the app already on 3000, run `npm run dev:tunnel` and paste the `https://….trycloudflare.com` URL. Set `NEXT_PUBLIC_APP_URL` to that URL only if testing real MP return/webhooks. Do not leave a tunnel running unless the user asked for one.
