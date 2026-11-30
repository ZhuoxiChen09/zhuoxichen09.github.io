# Materials drop-off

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