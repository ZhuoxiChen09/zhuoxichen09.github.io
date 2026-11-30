# Codex kickoff — copy everything below the line

---

You are building **zhuoxichen09.github.io** for Zhuoxi (Derrick) Chen. This turn is **review and plan only**: do not write application code, do not run a full build, do not redesign the PRD. Your output is a structured plan the owner can approve before implementation.

## Authority and inputs

1. **Product spec:** Read `docs/PRD.md` end to end. It is the single source of truth for intent, routes, copy shape, template stack, non-goals, and execution order (§11).
2. **Scrolltide assets (local only, gitignored):** On disk at `vendor/scrolltide/`:
   - Prompts: `heliotrope.prompt.txt`, `verge.prompt.txt`, `sable.prompt.txt` (filled; ~73k–122k chars each)
   - Unzipped source: `heliotrope/`, `verge/`, `sable/`
   - Optional spares (do **not** use as primary art direction per PRD §2): `either/`, `valente/` + matching `*.prompt.txt`
3. **Repo today:** Holding page at `site/index.html`; GitHub Actions (`.github/workflows/pages.yml`) deploys `site/` only. No Vite app in repo root yet. Old Astro app was removed.
4. **Owner materials:** `materials/inbox/` and `materials/kling/` may be empty — treat email, Kling clips, and extra résumé copy as **TBD placeholders** in `content.ts` until supplied.

If `vendor/scrolltide/` is missing in your environment (e.g. cloud clone without local files), **stop** and say so. Do not substitute a generic portfolio or invent a new visual system.

## Hard rules (from PRD — repeat in your plan)

- Stack: **React + Vite + TypeScript**, patterned on Scrolltide **source**, not a greenfield “premium personal site” prompt.
- Template stack: **Heliotrope** (hero) + **Verge** (landing structure / `content.ts`) + **Sable** (work archive → case routes). Prefer official source over regenerating from prompts.
- **Do not** use Valente, either., or fashion/runway templates for the homepage identity. Spares are reference only.
- **Do not** reuse or revive old Astro case copy, particle portrait, or prior CSS in this repo.
- **Do not** “academic-ify” with purple gradients, three feature cards, or centered long paragraphs.
- **Do not** commit `vendor/scrolltide/**` or Scrolltide marketing MP4s. License: personal/client use only.
- One logical change at a time **after** the first successful build; this turn is planning only.

## What to do this turn

### A. Ingest review (evidence-based)

Verify and report:

| Check | Pass? | Notes |
|-------|-------|--------|
| All three primary prompts present and not placeholder | | |
| All three primary source trees runnable (`package.json`, entry, key hero/archive files) | | |
| Heliotrope: WebGL2 hero, label/pin hooks identifiable | | |
| Verge: section layout + content data file pattern | | |
| Sable: shelf → route / dive interaction (or clear fallback path) | | |
| TypeScript gap: vendor JS vs PRD TS requirement | | |
| Spare either/valente: when you would *not* use them | | |

Skim each `*.prompt.txt` only for **deps, breakpoints, tokens, motion rules** — do not dump prompts into the repo or commits.

### B. Gap analysis

Compare PRD §3–§9, §10, §11 to current repo:

- Routes required: `/`, `/work/:slug`, `/cv`, 404, GitHub Pages refresh behavior.
- Six case slugs and content module shape (§8).
- SEO: `og.jpg`, sitemap, robots.
- CI: workflow must switch from `site/` static holding page to **`npm run build` → `dist/`** (call out exact workflow changes).
- Owner checklist §13: what is still blocked (email, optional Kling, copy nits).

### C. Implementation plan (ordered)

Map a **phase-by-phase plan** to PRD §11 steps 1–10. For each phase include:

- **Goal** (one sentence)
- **Files / areas touched**
- **Depends on**
- **Exit criteria** (how we know it’s done)
- **Risks** (mobile WebGL, Sable weight, SPA on Pages, reduced motion)

Recommend **exact scope for session 1** after approval: typically §11 steps 1–3 (ingest confirm, scaffold, hero-only MVP).

### D. Architecture sketch

Short prose or bullet diagram:

- Monorepo layout (where Vite app lives; fate of `site/` holding page during transition).
- How Heliotrope, Verge, and Sable code merge into one router app without cloning 166 templates.
- Where `src/content.ts` lives and what imports it.
- 3D lazy-load and `prefers-reduced-motion` strategy.

### E. Open questions for the owner

List only decisions you cannot infer from PRD + vendor source (max 5). Examples: contact email, Sable 3D vs 2.5D fallback on first ship, keeping holding page on `main` until first green build.

## Output format

Reply with these sections in order:

1. **Executive summary** (≤8 sentences)
2. **Ingest status** (table from A)
3. **Gaps & blockers**
4. **Phased plan** (B + C)
5. **Architecture sketch** (D)
6. **Questions for owner** (E)
7. **Recommended next command** — one paragraph the owner can paste for the **first implementation turn** (execute §11 steps 1–3 only)

Do not start implementation in this turn unless the owner explicitly says “plan approved, proceed with step X.”