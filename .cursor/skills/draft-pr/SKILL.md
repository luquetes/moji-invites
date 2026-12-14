---
name: draft-pr
description: >-
  Draft a pull request title and body using Conventional Commits and GitHub
  review best practices. Invoke as /draft-pr. Also required before any
  `gh pr create` (see .cursor/rules/draft-pr.mdc).
disable-model-invocation: true
---

# /draft-pr — draft a pull request

Treat the text after `/draft-pr` as optional focus (e.g. base branch, draft vs ready).

**Args:** $ARGUMENTS

## When this runs

1. User invokes `/draft-pr` → draft title + body (show for approval; create only if they asked to open the PR).
2. User asks to create/open a PR → **follow this skill first**, then run the repo’s PR creation steps (`gh pr create`, etc.).

Never open a PR with a one-line empty body or a vague title like "Update" / "Fixes" / "Changes".

## Industry standard (what we follow)

| Piece | Standard |
| --- | --- |
| Title | [Conventional Commits](https://www.conventionalcommits.org/) — `type(optional-scope): imperative summary` |
| Body | GitHub-style review packet: **why**, **what**, **how to verify** |
| Scope | One coherent change set; split unrelated work |

### Title rules

- Imperative, ≤ ~72 chars, no trailing period
- Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `ci`, `style` (formatting only)
- Scope optional but preferred when clear: `feat(editor):`, `fix(rsvp):`, `chore(deps):`
- Describe the **outcome for the product/repo**, not the file list

Examples:

```text
feat(editor): add ceremony/party modules with contenido fields
fix(invite): scroll preview only for in-flow modules
chore: align plan copy with shipped features
```

### Body rules

Use this template (HEREDOC-friendly):

```markdown
## Summary
- <1–3 bullets: user/host-facing outcome and why>
- <call out breaking changes or migrations if any>

## Test plan
- [ ] <concrete step a reviewer can do>
- [ ] <another path / edge case>
- [ ] <tests run: e.g. `npx tsc --noEmit` / `npm test` if relevant>
```

- Summary = intent + impact (not a file dump)
- Test plan = actionable checkboxes (UI paths in es-AR product terms when UI changed)
- Mention proto limits only when they affect review (e.g. simulated checkout)
- Do **not** put secrets, `.env`, or `data/db.json` contents in the PR

## Workflow (always)

Gather in parallel before writing:

1. `git status` — branch, dirty files
2. `git diff` + `git diff --stat` — unstaged/staged; if already committed, `git diff [base]...HEAD`
3. `git log --oneline [base]..HEAD` — commits that will ship (default base: `main`, else remote default)
4. `git rev-parse --abbrev-ref HEAD` and whether upstream exists

Then:

1. Read `CLAUDE.md` if the PR touches product behavior (publish, draft≠live, paywall, RSVP, modules).
2. Draft **title** + **body** from the full change set (all commits on the branch, not only the latest).
3. Show the draft to the user when they only asked to draft; when they asked to open a PR, use this draft in `gh pr create`.
4. Push with `-u` if needed, then create the PR. Return the PR URL.

If the branch has no commits ahead of base, stop and say so — do not open an empty PR.

## Moji-specific notes

- Prefer scopes: `editor`, `invite`, `studio`, `modules`, `api`, `landing`, `checkout`
- Call out invariant risk explicitly in Summary when touching publish/save/RSVP (`draft ≠ live`, dirty flag, paywall)
- UI copy is es-AR; PR title/body stay in English unless the user asks otherwise

## Examples

```
/draft-pr
/draft-pr against main, ready for review
/draft-pr draft PR only — don't push yet
```
