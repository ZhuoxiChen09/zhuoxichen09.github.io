# Materials drop-off

## Where the real files live

Raw media of the owner (3D scans, reference photos, source stills, Kling clips) lives in the **private** repo [`ZhuoxiChen09/site-materials`](https://github.com/ZhuoxiChen09/site-materials), in the same folder layout as here (`scan/`, `stills/`, `kling/`, `inbox/`). This repo is public, so this folder stays gitignored and only ever holds a local copy.

- **Get the files:** `npm run materials:sync` copies the private repo into `materials/`. It uses your normal git login, or `MATERIALS_TOKEN` in CI.
- **Add new files:** commit them to `site-materials`, not here.
- **Deploys:** `pages.yml` runs the sync before a `site` build, then `scripts/verify-public.mjs` fails the deploy if any raw file (or a renamed copy of one) would be published. `npm run verify` runs the same guard. Only processed outputs, such as `public/media/bust.bin`, reach the public site.

### One-time setup for deploys (owner)

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Repository access: **Only select repositories** → `site-materials`.
   - Permissions: **Contents: Read-only**. Nothing else.
   - Set an expiry and note it. When it expires, the sync step fails with a clear message; make a new token and update the secret.
2. In this repo: Settings → Secrets and variables → **Actions** → New repository secret. Name it `MATERIALS_TOKEN` and paste the token.

**Current checklist: [`docs/OWNER-MATERIALS.md`](../docs/OWNER-MATERIALS.md)** (scan, stills, Kling prompts, Aside). The table below is older.

Use this folder (and `vendor/scrolltide/`) to stage files before an agent runs [`docs/PRD.md`](../docs/PRD.md). Nothing under the gitignored paths is committed or pushed.

## Quick map

| You have… | Put it here |
|-----------|-------------|
| Scrolltide prompts (copy from site) + unzipped source | [`vendor/scrolltide/`](../vendor/scrolltide/) — paste into each `*.prompt.txt`; see that README |
| Optional Kling loops / hero plates (§2 of PRD) | `materials/kling/` |
| Résumé PDF, tighter bullets, copy notes, misc | `materials/inbox/` |
| Contact email string for the site | Add a one-line file `materials/inbox/contact-email.txt` |

When ready, tell the agent: *Execute `docs/PRD.md`. Use `vendor/scrolltide/` and anything in `materials/`.*

## `materials/inbox/`

Catch-all for owner-only inputs that are not Scrolltide zips:

- `contact-email.txt` — address for `person.email` in future `content.ts`
- `resume.pdf` or `resume-bullets.md` — if you want the build to prefer these over LinkedIn/PRD defaults
- `copy-nits.md` — after first preview: wording tweaks only (not a redesign)

## `materials/kling/`

Optional clips from the PRD shot list (cover loops, one hero atmosphere plate). Name files by purpose, e.g. `hero-atmosphere.mp4`, `case-midi-cover.webm`.

## Owner checklist (from PRD §13)

- [ ] Heliotrope, Verge, Sable prompts + source → `vendor/scrolltide/`
- [ ] Contact email → `materials/inbox/contact-email.txt` (optional until build)
- [ ] Kling clips → `materials/kling/` (optional)
- [ ] Tighter résumé copy → `materials/inbox/` (optional)