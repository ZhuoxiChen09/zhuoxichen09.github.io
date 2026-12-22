# Upgrade plan: phases and copy-paste prompts

**How this works (from 1 December 2026)**

- **Codex builds.** Paste one phase prompt at a time into Codex (or Cursor). It writes the code, passes the gate and pushes to `main`.
- **Claude designs and reviews.** Claude writes these briefs, checks every push in a browser at four sizes and writes fix lists. A phase is done only when Claude marks it done below.
- **The owner supplies media and decisions**, and is the only one who can launch.
- **`main` only.** No feature branches. Every push must pass `npm run verify` (see `AGENTS.md` §4).
- **Launched 15 Dec 2026.** The full site first went live from `a73b893` (deploy run 49465194473, started by Claude at the owner's request). **Phase M went live 22 Dec 2026** from `e39d2a2` (deploy run 51140719425, also started by Claude at the owner's request). Deploys stay manual: run the workflow with target `site` to publish, or `holding` to roll back.

Every agent first reads `AGENTS.md` (rules) and `docs/PRD-v3.md` (what to build).

**Visual reference:** `docs/design-review/v3/index.html`. Serve it with `npx serve docs/design-review` and open `/v3/`.
**Owner inputs:** `docs/OWNER-MATERIALS.md`.

## Phase map

| Phase | What | Who / needs | Status |
| --- | --- | --- | --- |
| P0 – P6, R1 | Stage, pins, sheet, shelf, rooms, letter, refinement | — | **done** (1 Dec 2026, PRs #1 – #8) |
| **B** | The gate: `npm run verify`, pre-push hook, GitHub checks | Codex | **done** (1 Dec 2026, reviewed: gate 63 s, hook blocks a type error, checks green) |
| **H** | High-end holding page; deploy switch (holding or full site) | Codex | **done** (1 Dec 2026, reviewed; holding page is live; three small fixes moved into A) |
| **A** | Housekeeping: docs, README, email decision, H review fixes | Codex | **done** (1 Dec 2026, reviewed; email removed at the owner's request) |
| **S** | Scrolltide on every machine: MCP configs, manifest, `scrolltide:sync` | Codex on the owner's PC | **done** (1 Dec 2026, reviewed: both guards fail as they should, OAuth flow matches Scrolltide's server; owner's PC: all 20 prompts present, re-run skips all 20) |
| **C** | QA pass (Lighthouse, keyboard, screen reader, contrast, budgets, bundle size) | Codex | **done** (1 Dec 2026), then re-run after the bust as **C2** (done 4 Dec 2026); L runs it a last time |
| **P11a** | Case pages: cover pill opens to full bleed, evidence rail, Question read-along; a test shard for the opening | Codex on the owner's PC (no media needed) | **done with carry-over** (13 Dec 2026, reviewed on `42487d3`: items 0–4 accepted, GitHub green on a rerun; the Skip timing flake and the caption separator go to the next brief) |
| **P11b** | Letter: the dotted wordmark (the hero's dot print, reused), plus P11a's carry-over (the Skip flake, the caption separator) | Codex on the owner's PC (no media needed) | **done** (13 Dec 2026, reviewed on `2618f2a`: items 0–3 accepted, GitHub green without a rerun) |
| **P11c** | 404: serve the real 404 page, then print "404" in dots the pointer pushes aside | Codex on the owner's PC (no media needed) | **done** (13 Dec 2026, reviewed on `48627b6`: items 0–4 accepted, GitHub green on the first run) |
| **P7** | Final bust → live dithered bust | `head-final-grey.glb` (private repo); Blender; runs where `npm run materials:sync` works | **failed review** (2 Dec 2026): the mesh and pack are kept; the renderer and layout are redone in P7-fix-a and P7-fix-b |
| **P7-fix-a** | The print: Heliotrope-style four-pass renderer, ordered dither, figure out of its box | Codex; prompt supplied privately by Claude (it quotes licensed numbers) | **done** (2 Dec 2026, reviewed on `5b8ff95`; two defects, the lost lime rim and an unproven wake, carried into P7-fix-b) |
| **P12-0** | Privacy: take the owner's real photo off the holding page, `public/` and `docs/`; replace it with a 16×21 ghost; add a guard | Codex; prompt supplied privately by Claude | **done** (2 Dec 2026, reviewed on `db9d18a`: photo out of the tree, guard works, gate green). The live site and two old Pages artifacts still served the photo at review time: the owner redeploys `holding` and deletes the artifacts. Four small defects go into P12-0-fix and the P7-fix-b addendum |
| **P12-H** | Purge the owner's photos and email from git history (one-time rewrite and force-push, authorised by the owner on 2 Dec 2026), then a GitHub Support request and fresh clones everywhere | Codex on the owner's PC; prompt supplied privately by Claude | **done** (2 Dec 2026, reviewed on `5ba842f`, tree identical to the old `ac78d13`; CI fixed on `7828005`). GitHub Support purge of `refs/pull/1..9` and cached commit views still pending |
| **P7-fix-b** | The motion: full turn and nod, intro, click ring, cursor lamp, scan band, dial; restore the lime rim; prove the wake; dark irises; plus the addendum in P12 (missing poster in the still layout) | Codex; prompt supplied privately by Claude | **done with carry-over** (2 Dec 2026, reviewed on `f2485e4`: items 1–4 and 7–11 accepted; the wake and click ring are proven only in `?isolate` mode; the owner rejected the irises (item 12)). Carry-over in P7-fix-c |
| **P7-fix-c** | Stone eyes (remove the irises), the statue rest pose, the wake and click ring proven in normal use | Codex; prompt below | **done with carry-over** (3 Dec 2026, reviewed on `ce5ce7c`: items 1–4 accepted; the new poster regresses the holding page and aliases in the still layout). Carry-over in P7-fix-d. The unbriefed follow-up `ec1fb5a` – `df5e9c7` was reviewed on 3 Dec: two commits accepted, the rest carried into the rewritten P7-fix-d |
| **P7-fix-d** | Lossless four-ink posters, one file per still box at 1 CSS px, a printed edge, nod indicator sign | Codex on the owner's PC (re-renders posters from the private mesh); prompt below | **done** (3 Dec 2026, reviewed on `842bfef`: all five items accepted, mutation-tested, gate green). The owner can redeploy `holding`. One carry-over (desktop's first paint) in P7-fix-e |
| **P7-fix-e** | First paint in the motion layout on desktop; no still downloads in motion mode | Codex; prompt below | **done** (4 Dec 2026, reviewed on `b87757d`: items 1–4 accepted, gate green, the first-paint check fails when the pre-paint script is removed). Two small notes carried into P12a |
| **C2** | QA re-run after the bust: Lighthouse, keyboard, contrast beside the live print, budgets, and the stage engine out of the phone bundle | Codex; prompt below; needs no media | **done with carry-over** (4 Dec 2026, reviewed on `b5c9ef6`: items 1–7 accepted; the case pages hide their text until the script runs, which predates C2). Carry-over in C2-fix |
| **C2-fix** | Case pages readable before the script runs | Codex; prompt below; needs no media | **done** (5 Dec 2026, reviewed on `e61168d`: items 1–2 accepted, gate green, the new check fails on `b5c9ef6`'s CSS) |
| **P12-0-fix** | Holding print reaches the viewport bottom without a box or moiré; no broken image; share image regenerated from `content.ts` | Codex; prompt below | **done** (3 Dec 2026, reviewed on `6ebec8f`: all six items accepted, each new check fails when its fix is undone, gate green). The owner redeploys `holding`. One note carried into P7-fix-c |
| **P12a** | Two models: the Character (cartoon as a palette pixel print), the Specimen/Character switch, the cartoon assets | Codex on the owner's PC; needs `kling/character-idle.mp4` in site-materials | **done with carry-over** (5 Dec 2026, reviewed on `3e627e0`: the prints, switch, pre-paint, Measure hand-off and still posters accepted; the gate is flaky, the Character is decimated at every dock but 1440, and it covers copy in the Aside room). Carry-over in P12a-fix |
| **P12a-fix** | A stable gate (each Character file once), the Character printed at every dock's grid, copy clear of the figure | Codex on the owner's PC; resume prompt below | **done with carry-over** (7 Dec 2026, reviewed on `4262554`: items 1, 2 and 3R accepted in the motion layout; GitHub is red on `main` because 3R makes a deep entry fall back to the still layout; item 1 breaks the Character's still layout; the Character cannot be read at the stamp and the seal). Carry-over in P12a-fix-b |
| **P12a-fix-b** | `main` green again: deep entry keeps the stage, two timing checks read fresh frames; the Character's still layout in its box; the Character legible at the stamp and the seal; a faster clearance sweep | Codex on the owner's PC; prompt below (the owner pasted it from Claude's chat on 7 Dec, because the pre-push hook blocked this docs commit while `main` was red) | **done** (8 Dec 2026, reviewed on `f0a4c04`: items 1–6 accepted; GitHub green on `87b18f7` and `f0a4c04`, about 8 min wall time across the shards; fresh-clone `npm run verify` 416 checks, 1,161 s). One note carried into P12b |
| **P12b** | The instrument hero: dot-matrix name, model card, live readout with "let the model pick", cursor lens, ghost layer | Codex on the owner's PC; prompt below | **done with carry-over** (12 Dec 2026, reviewed on `e070c44`: the name, readout, pick, lens and seal accepted; the ghost reads as a box, and the model card pushes the still layout's portrait below the fold). Carry-over in P12b-fix |
| **P12b-fix** | The ghost as a layer, not a box; the still layout's hero back in the first screen; the readout's two values; a cheaper lens and ghost; an intermittent reduced-motion reload | Codex on the owner's PC (no media needed); prompt below | **done with carry-over** (12 Dec 2026, reviewed on `9985b2f`: the ghost, the CPU ghost, the still fold, the Output lines, the reload and the checks accepted; the lens readout is cheap now, but it shows the wrong model while the print dissolves back in). Carry-over in P12b-fix-b |
| **P12b-fix-b** | The lens readout through dissolves: an area average, not a few taps | Codex on the owner's PC (no media needed); prompt below | **done** (12 Dec 2026, reviewed on `e4b4ab4`: the box-filter reduction and its check accepted; the readout follows the shown print through the scroll return and the opening reveal, at no measurable frame cost) |
| **P12c** | The forward pass: a once-per-visit opening animation (ghost → pixels → feature maps → flatten → cartoon → bust) | Codex on the owner's PC (no media needed); prompt below | **done with carry-over** (13 Dec 2026, reviewed on `79085d5`: items 1–7 accepted, GitHub green, 16.7 ms frames on the Intel GPU; the landing shard's GitHub time goes to the next phase) |
| **Launch** | The full site goes public | The owner's request; Claude ran the deploy | **live** (15 Dec 2026, `a73b893`, run 49465194473: checks green before the build, build and deploy green. `smoke-browsers.mjs` against https://zhuoxichen09.github.io: 24 of 24 visits pass in Chromium 153, Firefox 155 and WebKit 26.6, live film on desktop and the still layout on phones. A 1440 scroll forward and back logged no console errors. No Aside, no email) |
| **M** | Character by default: a first visit opens on the Character; a stored choice wins | Codex on the owner's PC (no media needed); prompt below | **done and live** (22 Dec 2026, reviewed on `e39d2a2`: items 1–5 accepted, GitHub green without a rerun, full gate green on the owner's PC and in Claude's review. The review found that Measure's six readings waited for the bust to download, and that a reload in Measure hid them or left them unclickable until scripts ran. Both predate M, but the new default put them in front of first visits, so both are fixed here; leaders and rings still wait for the whole bust. Deployed with target `site`, run 51140719425; the live home page matches the reviewed build byte for byte, and Claude's Chromium pass on the live site was clean. The owner reports that Codex finished the three-browser smoke run on the live site. Open: the hero caption still reads "Halftone print · final bust" beside the Character) |
| P8 | Cover loops on the shelf, plates and case pills | six Kling cover MP4s; runs on the owner's PC | waiting for clips |
| P9 | Identity clips: paint-back and Letter handoff | D1-approved still + Kling A and E; runs on the owner's PC | waiting for D1 and clips |
| **L** | Final QA, a deploy path the gate has tested, then the owner's launch | Codex on the owner's PC (no media needed); run inside L-run | **done** (15 Dec 2026, inside L-run; numbers in PRD-v3 §10 "Phase L audit") |
| **L-run** | One persistent Codex session: L item 0, LA (hide the empty Aside), L items 1–7, a self-review, a tour and a local preview; then stop for Claude's review and the owner's launch | Codex on the owner's PC (no media needed); prompt below | **done** (15 Dec 2026, reviewed on `c5542dc`: stages 0–4 accepted. Clean-install gate 591 checks, 1,504 s; GitHub green on every L-run commit except `8174ced`, a timing flake in verify-pass fixed by `e83198a` without loosening it. No deploy ran. Aside, its dock and the empty lines are gone from dist at 1440, 390 and reduced motion, and the populated fixture keeps the Aside covered. The Measure label floor moved from 42% to 84% with the owner's approval, recorded in PRD-v3 §3.2. Ready for the owner's launch) |

**Order:** B → H → A. S and C can run after B, one at a time or in parallel (they own different files). P11a and P11b need S. P8 and P9 run whenever the owner's clips exist.

**Files each phase owns** (so two agents never collide):
- B: `package.json` scripts, `.githooks/`, `.github/workflows/checks.yml`
- H: `holding/`, `src/holding/`, `scripts/build-holding.mjs`, `scripts/verify-holding.mjs`, `.github/workflows/pages.yml`, the `holding` block in `src/content.ts`
- A: `README.md`, `docs/PRD-v3.md` §11 – §12, `docs/OWNER-MATERIALS.md` §0
- S: `.mcp.json`, `.cursor/mcp.json`, `vendor/scrolltide/README.md`, `vendor/scrolltide/manifest.json`, `scripts/scrolltide-sync.mjs`, `.gitignore`, the vendor rule in `scripts/template-check.mjs`
- C: whatever it fixes, listed in its report; it must not touch files of a running P11 phase
- P11a: `src/components/CasePage.tsx`, new `src/components/case/*`, the case rules in `src/index.css`, an optional scale argument in `src/lib/covers.ts`, new `ui` strings in `src/content.ts`, `scripts/verify-case.mjs`, and the shard list in `scripts/verify.mjs`
- P11b: `src/components/Contact.tsx`, `src/stage/letter.css`, an optional prop in `src/components/DotWord.tsx`, `ui.coverCaption` in `src/content.ts`, the Skip fix (in `src/stage/pass.ts`, `src/stage/Stage.ts` or `scripts/verify-pass.mjs`), new `scripts/verify-letter.mjs`, and the lists in `scripts/verify.mjs`
- M: `src/stage/model.ts`, the pre-paint lines in `src/prerender.tsx`, the `sync()` fallback in `src/components/Header.tsx`, the model and pass parts of `src/stage/Stage.ts` and `src/stage/pass.ts` only if needed, the check scripts (model pins and new default checks only), one line and the "Phase M" block in `docs/PRD-v3.md`
- L-run: L's files (pages.yml site target, README "Deployment", PRD-v3 §10, scripts/smoke-browsers.mjs), plus for LA: `src/components/Aside.tsx`, `src/components/EmptyRoom.tsx` (removed), the Study view in `src/router.tsx`, the aside rules in `src/index.css` and `src/stage/rooms.css`, the aside dock in `src/stage/Stage.ts` and `src/stage/engine/layout.ts`, the `aside` block in `src/content.ts`, the Aside checks in `verify-rooms`, `verify-character` and `verify-landing`, PRD-v3 §3.6 (Aside); an optional `preview:pages` script
- P11c: `src/components/NotFound.tsx`, a new component for the printed code, the `.missing` CSS, the 404 lines of `scripts/build.mjs` and of `metaTags` in `vite.config.ts`, new `scripts/verify-missing.mjs` and its step in `scripts/verify.mjs`; `src/lib/dotfont.ts` read only
- P7-fix-a: `src/stage/**` (new `src/stage/engine/`), `src/components/HeroSlot.tsx`, `src/components/Proof.tsx` (markup), new fields in `public/media/bust.json`, `scripts/bust-meta.mjs`, `scripts/verify.mjs` (one line), the stage checks in `scripts/verify-landing.mjs`, renamed symbols in `scripts/template-check.mjs`, `docs/PRD-v3.md` §11
- P7-fix-b: `src/stage/**`, `src/components/HeroSlot.tsx`, `src/components/Proof.tsx` (markup), new strings in the `arrival` block of `src/content.ts`, the stage checks in `scripts/verify-landing.mjs`, `vendor/scrolltide/manifest.json`
- P12-0: `public/media/portrait-still.webp` (removed), `public/media/ghost.png`, `scripts/ghost.mjs`, `public/og.jpg`, `scripts/og.mjs`, `holding/`, `scripts/build-holding.mjs`, the preload in `scripts/build.mjs`, the poster recovery in `src/stage/Stage.ts`, fixtures in `scripts/verify-rooms.mjs`, the guard in `scripts/verify-public.mjs`, images in `docs/design-review/`, the privacy rule in `AGENTS.md` and `docs/PRD-v3.md`
- P7-fix-c: `src/stage/**`, `public/media/bust.json`, `public/media/bust-fallback.webp`, `scripts/bust-meta.mjs`, `scripts/pack-bust.mjs` (poster pose only), the `arrival` block of `src/content.ts`, the stage checks in `scripts/verify-landing.mjs`
- P7-fix-d: `src/stage/poster.ts`, the poster step of `scripts/pack-bust.mjs`, `public/media/bust-fallback*.webp`, new `public/media/bust-still-*.webp` and `bust-motion-*.webp`, the `Portrait` component in `src/components/HeroSlot.tsx`, the poster preload in `scripts/build.mjs`, the still-portrait sizing rules in `src/stage/stage.css`, `src/stage/rooms.css` and `src/index.css`, the nod-indicator line and the opening pointer listener in `src/stage/Stage.ts`, the poster and rest-dial checks in `scripts/verify-landing.mjs`, the floor check in `scripts/verify-holding.mjs`
- P7-fix-e: the pre-paint step (`src/lib/landing-reload.ts`, `src/prerender.tsx` or a new inline script from `scripts/build.mjs`), the still/motion layout selectors in `src/stage/stage.css` and `src/index.css`, the motion query and the start of `configure()` in `src/stage/Stage.ts`, the `Portrait` component and poster media queries in `src/components/HeroSlot.tsx`, the first-paint checks in `scripts/verify-landing.mjs`
- P12-0-fix: `holding/`, `src/holding/**`, `scripts/verify-holding.mjs`, `public/og.jpg`, new `scripts/og.mjs`, the `og` script in `package.json`
- C2-fix: the reveal rules for `.rise` and `.mask-rise` in `src/index.css`, the reveal in `src/components/CasePage.tsx`, the case checks in `scripts/verify-landing.mjs` (or a new `scripts/verify-case.mjs` that `scripts/verify.mjs` runs)
- C2: whatever it fixes, listed in its report; the stage engine split touches `src/router.tsx`, a new `src/stage/query.ts` and the imports of `motionQuery`; it must not change the print, the motion or any locked constant
- P12a: `scripts/character.mjs`, `public/media/character/**`, `public/media/character.json`, `src/stage/**`, the switch in `src/components/Header.tsx`, the `Portrait` component and poster markup in `src/components/HeroSlot.tsx` and the room components, the `models` block and new readout strings in `src/content.ts`, the pre-paint script, `vendor/scrolltide/manifest.json`, new checks in `scripts/verify-landing.mjs` (or a new `scripts/verify-character.mjs` that `scripts/verify.mjs` runs)
- P12a-fix: the P12a files, plus a new text-clearance check in `scripts/verify-character.mjs` or `scripts/verify-rooms.mjs`
- P12a-fix-b: the P12a-fix files, plus the breath and wake checks in `scripts/verify-landing.mjs` (how they sample, not their thresholds)
- P12b: `src/components/DotWord.tsx`, `src/lib/dotfont.ts`, `src/components/HeroSlot.tsx`, `src/stage/**`, the `arrival`, `modelCard` and `readout` blocks of `src/content.ts`, stage checks
- P12b-fix: `src/stage/engine/ghost.ts` and its hook-up in `src/stage/print.ts` and `src/stage/Stage.ts`, the lens share in `src/stage/print.ts`, `src/lib/landing-reload.ts` (item 6 only), the ghost markup in `src/components/HeroSlot.tsx`, the hero, model-card and ghost rules in `src/stage/stage.css` and `src/index.css`, `src/components/DotWord.tsx` (layout only), the `readout` block of `src/content.ts`, `scripts/verify-hero.mjs`
- P12b-fix-b: the lens share in `src/stage/print.ts` (`characterShare` and its targets), `src/stage/Stage.ts` (only to keep the loop running while a read is pending), the debug hooks that expose the share, `scripts/verify-hero.mjs`
- P12c: `src/stage/**` (new `src/stage/pass.ts` and passes in `src/stage/engine/`), the status line and Replay/Skip button in `src/components/HeroSlot.tsx`, a new `forwardPass` block and `arrival.replayLabel` in `src/content.ts`, the status-line rules in `src/stage/stage.css`, a new `scripts/verify-pass.mjs`, one new rule in `scripts/template-check.mjs`, and only the "pass seen" init script in the other check scripts
- P7: `scripts/scan/`, `scripts/pack-bust.mjs`, `public/media/bust.*`, `src/stage/sources.ts`, `src/stage/deform.ts`, `src/stage/anchors.ts`, `src/stage/Stage.ts`, `src/stage/print.ts`, and the bust checks it adds to `scripts/verify-landing.mjs`

## How Claude reviews a push

Claude pulls `main`, runs `npm ci && npm run verify`, then opens the page at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling forward and back. A phase passes only if:

1. the gate is green locally and on GitHub;
2. it matches the brief's numbers and layout;
3. all text is readable at rest, with contrast ≥ 4.5:1 for body text and ≥ 3:1 for large type;
4. lime stays on at most four elements per viewport;
5. reduced motion and phones show the still layout with nothing hidden;
6. no new dependency, no Scrolltide code or text, no invented claim.

Anything else comes back as a short fix phase (`<id>-fix`) with numbered items.

---

## B — The gate

```text
You are the builder on ZhuoxiChen09/zhuoxichen09.github.io. Read AGENTS.md and follow it exactly. Work on main. Run git pull --rebase first.

GOAL
One command proves a change is safe, git refuses to push without it, and GitHub runs it again on every push.

BUILD
1. package.json scripts:
   - "verify": runs, in order and stopping at the first failure: npm run check, npm run lint, npm run build, node scripts/verify-landing.mjs, node scripts/verify-rooms.mjs, node scripts/verify-archive-bundle.mjs. Write it as a small Node script (scripts/verify.mjs) so it works the same in PowerShell, bash and CI. Print one PASS/FAIL line per step and the total time.
   - Phase H will add verify-holding to this list. Leave a clear array in scripts/verify.mjs so H can append one line.
2. Pre-push hook:
   - .githooks/pre-push (POSIX sh, works in Git for Windows) runs npm run verify and exits non-zero on failure.
   - "prepare": "git config core.hooksPath .githooks" in package.json, so npm ci installs it. It must not fail when .git is absent (for example in a tarball install): guard it.
   - Make the hook executable in git (git update-index --chmod=+x).
3. .github/workflows/checks.yml:
   - on: push (all branches) and pull_request.
   - ubuntu-latest, Node 22, npm cache, npm ci, npx playwright install --with-deps chromium (Playwright stays 1.63.0), npm run verify.
   - Upload verify-landing screenshots or logs as an artifact only on failure, if the scripts write any.
4. Do NOT touch .github/workflows/pages.yml. It is manual-only on purpose. Phase H changes it.

ACCEPTANCE
- npm ci then npm run verify passes on a clean clone.
- Prove the hook works: make a throwaway local change that breaks npm run lint, try git push, and show it is refused. Revert the change. Do not commit it.
- The first push of this phase shows a green "checks" run on GitHub. Paste its URL.
- Report per AGENTS.md §5.
```

## H — High-end holding page and the deploy switch

```text
You are the builder. Read AGENTS.md and follow it exactly. Work on main. Phase B must be done.

GOAL
The full site stays offline. Visitors see a high-end holding page that previews the real hero: the same portrait print, the same type and the same bottle green. The deploy workflow becomes a manual switch: "holding" or "site".

DESIGN (Claude's brief; match it exactly)
- Canvas: one full-viewport screen, background bottle green #175236. No scrolling on desktop (100svh). Text colour paper #e9e3d0. Deep ink #0d3523 only inside the print's darkest shadows.
- Portrait: public/media/portrait-still.webp printed as round paper dots on transparent, drawn on ONE 2D canvas (no WebGL, no three). Cell 3.6 CSS px, dot radius ∝ sqrt(tone), a 4×4 Bayer matrix only jitters the threshold, deep ink in the deepest shadow. The same look as the landing print (src/stage/print.ts): read it and match the tone curve, but write a small 2D version. Bust centred, height about 62vh, bottom edge touching the viewport bottom.
- Name: "Zhuoxi" left of the head and "Chen" right of it, Newsreader, about 7.4vw, as on the landing's Arrive scene. Keep at least 16px between each half and the printed figure at every width from 900 to 1920. The h1 contains "Zhuoxi Chen" for screen readers (split visually, duplicate aria-hidden), as on the landing.
- Top-left: a 32px lime rule (#d7f264), then person.eyebrow in Geist Mono, uppercase, 11px, letter-spacing 0.14em.
- Bottom-left, max 34ch: person.headline (first line italic, as on the landing), then holding.notice, then holding.detail in 15px Geist.
- Bottom-right: holding.caption in Geist Mono 11px, then LinkedIn and GitHub links from socials (with glyph.outbound). Links are paper text with a 1px underline offset 4px; on hover and focus the underline turns lime. Focus ring visible.
- Lime budget: at most the rule and the hovered or focused link. Never lime text at rest.
- Motion, once on load: every dot starts lower and smaller (seeded random offset 40 – 220px down, ±30px sideways, radius 0) and springs into place over about 1.6s, staggered from the bottom row to the top, so the portrait "prints in" from the shoulders up. Name, lines and links fade and rise 12px after the dots pass 60%. After that, nothing moves. Total main-thread work after settle: zero (no rAF loop left running).
- Reduced motion: the finished print and all text, at rest, from the first frame.
- Phone (< 900px): stacked in normal flow: eyebrow, name on one line (about 14vw), the print at 4:5 full width, headline, notice, detail, links, caption. Nothing overlaps.
- No email, no CV, no project names. Those wait for the launch.

COPY (add to src/content.ts as `export const holding = {...}`; reuse existing strings for everything else)
- notice: 'The full site is in press.'
- detail: 'Selected work, experience and the CV arrive with it.'
- caption: 'Fig. 0 — Zhuoxi Chen, proof print'
- title (page <title>): person.legalName
The owner may change these words later; do not add any other new copy.

BUILD
1. holding/index.html + src/holding/main.ts + src/holding/holding.css. It must NOT import React, react-router, motion, three or src/App. Import only src/content.ts and the two fontsource variable fonts (latin subsets only).
2. scripts/build-holding.mjs: a separate Vite build with holding/index.html as the only input, output dist-holding/. Copy portrait-still.webp, favicon.svg, og.jpg and robots.txt. Write dist-holding/404.html as a copy of index.html, so every old URL (/work/…, /cv) lands on the holding page. Meta: title, description (metadata('/') from content.ts), canonical origin + '/', og tags with /og.jpg. Add "build:holding" to package.json scripts. Add dist-holding/ to .gitignore.
3. scripts/verify-holding.mjs (Playwright): build:holding, serve dist-holding, then at 1440×900, 1024×768, 390×844 and 1440 with reduced motion check:
   - h1 text includes "Zhuoxi Chen"; LinkedIn and GitHub hrefs match socials;
   - no request for a three, React or Archive chunk; total transferred bytes ≤ 450 KB;
   - name halves ≥ 16px clear of the print's canvas box (desktop sizes);
   - after 2.5s no rAF callbacks keep running (count frames over 1s: must be 0 on desktop);
   - reduced motion: the canvas is fully drawn on the first frame;
   - /work/midi-composer and /cv return the holding page (404.html);
   - no console errors.
   Append it to the list in scripts/verify.mjs.
4. .github/workflows/pages.yml: keep workflow_dispatch only (no push trigger). Add an input `target` (type choice: holding, site; default holding). target=holding runs npm ci, npm run build:holding and uploads dist-holding. target=site runs today's npm run build and uploads dist. Add a comment at the top: "site = launch. Only the owner runs it."
5. Small fix from the phase B review: scripts/verify.mjs reads npm's path from npm_execpath, so `node scripts/verify.mjs` run directly crashes. When npm_execpath is unset, fall back to running `npm` (with shell: true on Windows). Keep `npm run verify` as the documented command.
6. After the gate passes and you push, tell the owner to open GitHub → Actions → "Deploy site to GitHub Pages" → Run workflow → target: holding. (If you have gh access with workflow permission you may dispatch target=holding yourself. Never dispatch target=site.)

ACCEPTANCE
- npm run verify passes, including verify-holding.
- Screenshots at 1440, 1024, 390 and reduced motion, plus a 3-frame strip of the print-in (0s, 0.8s, 1.6s).
- Report per AGENTS.md §5, and state that the full site has not been deployed.
```

## A — Housekeeping

```text
You are the builder. Read AGENTS.md. Work on main. Phases B and H must be done.

FIRST: three small fixes from Claude's review of phase H (one commit each)
F1. src/holding/holding.css loads Geist from docs/design-review/assets/geist.woff2. The holding build must not depend on the design-draft folder. Load it from @fontsource-variable/geist (latin subset file), like the other fonts.
F2. At 1440×900 the holding detail line ends with a one-line orphan ("with it."). Set text-wrap: balance on the .copy paragraphs (keep max-width 34ch) so no line holds a lone two-word tail at 900, 1024, 1280, 1440 or 1920. Check it in screenshots.
F3. scripts/verify-holding.mjs checks the name–portrait gap only at 1440 and 1024. The brief says every width from 900 to 1920. Add 900×700, 1280×800 and 1920×1080 to the desktop sizes (name gap ≥ 16px, no vertical scroll). Today the gaps measure 18, 20 and 31px, so they should pass.
After the fixes, redeploy the holding page (Actions → Deploy → target holding, or gh dispatch target=holding). Never target=site.

DO
1. README.md: replace the Deployment section. Say: deploys are manual; target "holding" is the current public page; target "site" is the launch and only the owner runs it. Mention npm run verify and the pre-push hook under Local preview. Keep PowerShell examples.
2. docs/PRD-v3.md: in §11 record D2 = scan on hold (P7 paused by the owner on 1 Dec 2026; the Experience figure stays the still unless Kling clip D arrives). In §12 replace the vendor/scrolltide open item with "Solved by phase S: npm run scrolltide:sync".
3. Email: src/content.ts has person.email filled in, but AGENTS.md says it stays empty until materials/inbox/contact-email.txt exists. Ask the owner: keep or remove? If keep: update the AGENTS.md rule to say the owner approved it on <date>. If remove: set it to ''. Do not guess; if no answer, leave it and list it as blocked.
4. docs/OWNER-MATERIALS.md §0: tick the decisions the owner has made (see this phase map).

ACCEPTANCE
- npm run verify passes. Report per AGENTS.md §5.
```

## S — Scrolltide on every machine

```text
You are the builder. Read AGENTS.md §3 (licensed sources) carefully. Work on main. Phase B must be done.

FACTS (checked on scrolltide.co/mcp and /terms, 1 Dec 2026)
- MCP server: https://www.scrolltide.co/api/mcp, HTTP transport, browser OAuth sign-in, no API key. Read-only.
- The owner's Yearly plan includes the whole library. Limit: 40 different items per account per 24 hours; re-opening an item already opened does not count.
- Licence: personal and client sites only; no redistribution "as a whole, in part, or modified". This repo is PUBLIC, so prompt text and template code must never be committed.

GOAL
On any machine, any of Claude Code, Cursor or Codex can reach Scrolltide, and one command downloads every prompt we use into the gitignored vendor/scrolltide/.

BUILD
1. Connection configs, committed (they contain only the public URL, no secrets):
   - .mcp.json: {"mcpServers":{"scrolltide":{"type":"http","url":"https://www.scrolltide.co/api/mcp"}}}
   - .cursor/mcp.json: {"mcpServers":{"scrolltide":{"url":"https://www.scrolltide.co/api/mcp"}}}
   - Codex has no project config: document the two commands in vendor/scrolltide/README.md:
       codex mcp add scrolltide --url https://www.scrolltide.co/api/mcp
       codex mcp login scrolltide
   Check each tool's current docs and the tabs on https://www.scrolltide.co/mcp, and correct these snippets if they changed. Say in the report which ones you verified.
2. vendor/scrolltide/manifest.json, committed: the slugs we use and where, names only. Start with the PRD-v3 set plus P11:
   heliotrope, ondine, katana, grana, cold-club, either, vesper, macaw, threshold, sable, clutch, scroll-index, team-roster, step-path, photo-stack, zoom-reveal, umbra, particle-text, marlin, ora.
   Claude confirmed on 1 Dec 2026 that all 20 slugs exist (quarto was dropped: the PRD rejected it). For each: { "slug", "kind", "usedIn": "<phase or file>" }. Take kind from search_library (search is free; it does not count against the limit).
3. .gitignore: keep vendor/scrolltide/** ignored; allow only README.md and manifest.json.
4. scripts/scrolltide-sync.mjs + "scrolltide:sync" in package.json:
   - Uses @modelcontextprotocol/sdk (devDependency only; the owner approved this on 1 Dec 2026) with the streamable HTTP client and its OAuth support.
   - First run on a machine: opens the browser for the Scrolltide approval, receives the redirect on a localhost port, and stores tokens in the user's home folder (~/.scrolltide-sync/tokens.json, mode 600). Never inside the repo.
   - For each manifest slug whose vendor/scrolltide/<slug>.prompt.md is missing: call get_prompt and write it. For kind "shader" also fetch format "component_code" into <slug>.component.tsx. --force refetches everything.
   - Before fetching, call my_plan and print items used / limit. Stop before the limit and say which slugs are left.
   - Print one line per slug: fetched, skipped (already here) or failed (reason).
   - No network or auth in CI: the script is never part of npm run verify.
5. scripts/template-check.mjs: FAIL if git ls-files lists anything under vendor/scrolltide/ except README.md and manifest.json. FAIL if any tracked file outside vendor/ contains a line of 80+ characters that also appears in a local vendor/scrolltide/*.prompt.md (skip this second check when vendor/ has no prompts, as in CI).
6. Rewrite vendor/scrolltide/README.md in simple steps: per tool setup, the first-login step, npm run scrolltide:sync, the licence rule, and "cloud sessions use their own Scrolltide connector instead".

ACCEPTANCE
- npm run verify passes.
- Show the guard working: git add -f a dummy vendor/scrolltide/test.prompt.md, run npm run check, see FAIL, then unstage and delete it.
- On the owner's machine (or yours, if you are local and the owner approves the login): npm run scrolltide:sync fetches the manifest; a second run skips everything. Paste both summaries.
- Report per AGENTS.md §5.
```

## C — QA pass

```text
You are the builder. Read AGENTS.md and docs/PRD-v3.md §7 and §10. Work on main. Phase B must be done. Do not touch files owned by a P11 phase that is running.

DO
1. Lighthouse (mobile and desktop) on the built full site served locally (npm run build && npm run preview) for /, /work/midi-composer and /cv. Fix anything below 90 for performance, accessibility or best practices that our code caused. List what you could not fix and why.
2. Keyboard-only pass: skip link, header, the six pins, index, shelf (Enter / Esc), a case page, back. Screen-reader spot check (NVDA or VoiceOver): the portrait alt text, canvases aria-hidden, pins announced as links.
3. Contrast: measure every resting text colour on its real background. List each pair and its ratio. Fix anything under 4.5:1 (body) or 3:1 (large).
4. Media budget: add a template-check rule that fails if public/media/ totals more than 25 MB or any one file is over 6 MB.
5. /cv: prints in black ink, and the downloaded PDF is named Zhuoxi-Chen-CV.pdf.
6. Bundle: the main chunk index-*.js is 461 kB (151 kB gzip). Find what is in it (rollup-plugin-visualizer is not allowed as a dependency; use the build output's modules list like scripts/verify-archive-bundle.mjs does). Lazy-load what the first screen does not need (for example the case-page-only figures and RoomDeck) if it is a clean change. Do not raise chunkSizeWarningLimit. Report before/after sizes.
7. Update docs/PRD-v3.md §10 with what is now true.

ACCEPTANCE
- npm run verify passes. The report lists every score, ratio and size, with before and after.
```

**Review of P11a (`8e0c3f9` – `42487d3`): done with carry-over.**
- GitHub: the first run on `42487d3` failed in the new `pass` shard. The Skip timing check in `scripts/verify-pass.mjs` (`skips`) measured 242 ms against its 200 ms limit. A rerun of that shard passed with no change, so the check is flaky, not the feature broken. Shard times on that run: landing 11m02s (down from 14–18 min), site 6m34s, pass 1m16s, every other shard under 6 min. The landing-shard carry-over from P12c is closed.
- Browser pass on `42487d3` (local build, Playwright Chromium; frames in headed Chrome): all six cases at 1440×900 and 1024×768 with motion, 390×844, and 1440 with reduced motion. No page errors and no sideways overflow at any size.
- Item 0 accepted: `pass` is its own shard and verify-pass runs only there.
- Item 1 accepted. The pin is 1.8 screens (1,620 px at 900 tall, 1,382 at 768). The pill sits in the title's gap at 2.2em × 1em (196×89 at 1440, 140×63 at 1024), and the title's two halves part as it grows. At progress 0.8 the cover fills the viewport and the whole artwork shows above the caption band (1170×780 at 1440, 972×648 at 1024). The lede starts right after the pin and never meets the cover. In the still layout the cover shows whole at 3:2: the "poser ID" crop on MIDI is gone at 390.
- Item 2 accepted. With Evidence's heading at mid-screen, aria-current names Evidence, the first three dots are filled and Limits' is not. Reduced motion draws the full rail; 390 has none.
- Item 3 accepted. The resting tone `#526b59` measures 4.54:1 on the paper (full ink 10.55:1). Half read, the split falls cleanly between lines, a few words at a time. With reduced motion and at 390 every word is full ink.
- Frames: headed Chrome on the Intel UHD GPU (ANGLE D3D11), wheel through the pin and back on ImageJ, MIDI and Syllabus: median 4.2 ms, 95th percentile 4.3 ms, worst 25 ms once (this display runs above 60 Hz).
- Round trip: from the shelf, MIDI opens at scrollY 0 with the h1 at 394–506; Esc returns to `/#specimens` at the same scrollY (3,708).
- Carry-over, for the next brief (P11b's item 0):
  1. The Skip timing flake. Find why the first Skip on a fresh runner took 242 ms (the pass shard now runs straight after the build, with nothing before it to warm the page) and fix the cause. The 200 ms limit stays.
  2. The cover caption runs label and value together when the value is words: "Specimen 03 · Measurement workflow Place → adjust → export · Schematic." and "Scoring tests Fixed dates and assignment weights". This was the brief's format, not a build error. `ui.coverCaption` puts ": " between label and value ("Measurement workflow: Place → adjust → export", "Composer identification · holdout accuracy: 0.663"); the caption check follows `ui.coverCaption`, so it needs no change.
- Codex's phase report did not reach the review; the numbers above are Claude's.

## P11a — Case pages: cover pill, evidence rail, Question read-along

Rewritten 13 Dec 2026. It replaces the 1 Dec sketch: the opening pin is shorter, the case's lede moves out of the cover's path, the covers stay the drawn artwork until P8, and the gate gets a seventh test shard. The prompt quotes no licensed numbers; the builder reads the Scrolltide prompts through its own MCP.

```text
You are the builder. Phase: P11a — the case pages.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h instead. Never use a pre-P12-H clone: `git cat-file -t ac78d13` must fail.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Brief P11a: the case pages")
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then docs/PRD.md §6 (case pages), docs/PRD-v3.md §3.4 ("Opening a case") and §7, and in docs/UPGRADE-PLAN.md the reviews of C2-fix and P12c.
- Read these Scrolltide prompts in full through the Scrolltide MCP (or from vendor/scrolltide/ after `npm run scrolltide:sync` if the MCP is not available to you): zoom-reveal (a pill of footage between two words that opens to full bleed), step-path (a dashed line that draws itself from dot to dot), ondine (a pinned promise that lights up word by word). Take the mechanisms and their numbers. Write our own code. Never paste prompt text or template code into a tracked file.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name. You may push after each item if the gate passes; Claude reviews the phase once item 4 is pushed.

Files you own: src/components/CasePage.tsx; new files under src/components/case/; in src/lib/covers.ts only an optional scale argument (item 1); the case rules in src/index.css (or a new src/components/case/case.css that CasePage imports); new strings in the ui block of src/content.ts (item 1 names the only one); scripts/verify-case.mjs; and in scripts/verify.mjs only the shard list (item 0). Touch nothing else: not src/stage/**, not src/engine/Archive.ts, not src/components/Specimens.tsx, not the landing. If something else must change, stop and ask.

HOLDS (do not change): the archive constants and the dive and close (AGENTS.md §3); Esc, Back and "All work" return to the same front object at the same runway point; case text is readable before the script runs (C2-fix) and with JavaScript off; one h1 per case, prerendered, with the same text; SEO and the prerender; every claim, number and Limit exactly as content.ts has it; the Signalor and ImageJ rules (AGENTS.md §3); no new dependencies; one requestAnimationFrame loop per page, writing styles directly, never React state per frame; at most four lime elements per viewport; contrast 4.5:1 for body text and 3:1 for large type; the still layout rules in AGENTS.md §3; every existing check.

DO (one commit per item, in this order)

0. A shard for the opening's checks.
   - On GitHub the "landing" shard is the gate's bottleneck: 13 min 58 s on 79085d5, but 14 min 45 s and 17 min 54 s on the two docs-only pushes before it, with the same code. Give scripts/verify-pass.mjs its own shard, "pass", in scripts/verify.mjs (the workflow reads `--list-shards`, so .github/ does not change). Run nothing twice and drop nothing.
   - Report each shard's time on GitHub for your last push, and the landing shard's before and after.

1. Opening: the cover pill (zoom-reveal mechanism).
   - Only in the motion layout: the same media query the landing uses (src/stage/query.ts motionQuery: at least 900 px wide and 560 px tall, no reduced motion), after hydration.
   - The case opens on a pinned block 180svh tall (Claude's decision: shorter than the 1 Dec sketch's 220svh, so a recruiter reaches the Question after about one and a half screens). Its sticky frame is one viewport tall under the header:
       - the eyebrow (context · dates) top left, in Geist Mono, as today;
       - the h1 centred, Newsreader clamp(48px, 6.2vw, 104px), ink on paper, at most two lines;
       - inside the title, after its first word, a pill: 1em tall, 2.2em wide, radius 999px, with a 1 px ink rule (some covers share the paper's ground; the rule draws the window). It shows the same artwork <Cover> shows today: the P8 loop if mediaFor(item).video exists (muted, playsInline, loop, playing only while on screen and the tab is visible), otherwise the drawn cover from src/lib/covers.ts (840×560, 3:2). The pill shows the artwork's centre, cropped.
   - The drawn cover must stay sharp at full bleed. Give drawCover an optional scale argument (default 1, so the shelf's and plates' textures stay byte-identical), and draw the case's copy once at the full-bleed size in device pixels, and again on resize; never per frame. While it grows, scale it with a transform.
   - Between progress 0.08 and 0.78 the pill grows to fill the frame (radius 999px → 0, eased with cubic-bezier(.65,0,.35,1) applied to progress), and the two halves of the title ride its left and right edges outward and leave the screen. The rule fades out over the last fifth. The header stays on top, as everywhere.
   - From 0.78 the cover is full bleed. The frame is filled with the cover's ground colour (item.color[0]) and the whole artwork sits centred at the largest size that fits, so its label (item.short, drawn along the bottom) is never cut. Below the artwork is one mono caption, bottom left, on a bottle-green band (paper text). The caption is the only new copy (Claude's decision): ui.coverCaption(index, item), built as ui.specimenNumber(index) + " · " + item.evidence[0][0] + " " + item.evidence[0][1], then + " · " + ui.schematic when item.schematic is true. Numbers exactly as content.ts has them.
   - The case's lede (item.question, the stack chips, and on Signalor the SignalReadout) moves out of the pinned block to just after it, above the case body, so the growing cover never covers text. In this mode the separate <figure> cover is removed (no cover twice).
   - The h1 stays one real element whose text is the full title. The visible halves that move are aria-hidden copies, or spans inside the h1 that keep its text in order; either way a screen reader reads the title once. At progress 0, with no animation, the whole title is on screen and readable.
   - Arriving by the shelf's dive: the case loads at the top, at progress 0, and the dive's hole opens onto that frame. Archive.ts does not change. Section links (#question … #source) and deep links land past the pin, natively.
   - Still layout (under 900 px, under 560 px tall, reduced motion, before hydration, JavaScript off): no pin. The page is today's (title, lede, cover, body), with one fix: the case's cover shows whole at its own 3:2. Today a square sleeve crops it, which cuts its label ("poser ID" on MIDI, "bus parser" on Syllabus). Change this for .case only; the shelf and the plates do not change.

2. Evidence rail (step-path mechanism).
   - At 900 px and wider, a 1 px dashed vertical line (7 px dash, 7 px gap, kept in px, the same rule as Experience) runs in the gutter between the case nav and .reading, from the Question h2 to the Limits h2, with a 7 px dot level with each of those four h2. Source is not on the rail.
   - In the motion layout the line draws as you scroll: its head sits at 60% of the viewport height. A dot fills bottle green (--color-ink) when the head passes it; the Limits dot fills lime (one lime element).
   - The case nav marks the section under that 60% line with aria-current="location", in every layout (this is not motion; update it on scroll, at most once a frame).
   - Reduced motion and still layout at 900 px and wider: the line fully drawn, all dots filled. Under 900 px: no rail.

3. Question read-along (ondine's word-by-word promise).
   - item.inquiry is set larger: Newsreader 28px at 900 px and wider, 22px under, line-height 1.3, at most 32ch.
   - In the motion layout each word starts in a lighter ink and turns full ink (#0d3523) as a reading line at 55% of the viewport height passes it, a few words at a time, with a short lag so it never flickers on a slow scroll. The resting tone must measure at least 4.5:1 on the real paper: use the lightest tone that passes and report its ratio.
   - The words are spans inside the paragraph, so its text, its accessible name and a copy-paste stay exactly item.inquiry. Full ink is the default in CSS; the lighter tone applies only when the script marks the page as reading-along, so JavaScript off, before hydration and reduced motion all show full ink.

4. Checks, in scripts/verify-case.mjs. All existing checks stay green. Show that each new check fails when its fix is undone (say how):
   - shards: `node scripts/verify.mjs --list-shards` includes "pass", and verify-pass runs in exactly one shard.
   - title: on every /work/<slug> at 1440×900 and 1024×768, at progress 0 the h1's visible text equals the title, every visible line of it is inside the viewport at full opacity, and no other text box overlaps the pill.
   - full bleed: at progress 0.8 the cover box covers the viewport within 2 px, the whole 3:2 artwork is inside the viewport and above the caption band, the canvas has at least as many device pixels across as the artwork is drawn, and the caption equals ui.coverCaption for that case.
   - covers unchanged elsewhere: for every slug, drawCover at the default scale produces the same pixels as before this phase (hash them on the base commit and now).
   - still cover: at 390×844 and 1440 with reduced motion, every case's cover canvas is shown at 3:2 and not clipped by its box.
   - lede clear: at 20 scroll positions through the pin and past it, no lede text box intersects the cover box while both are on screen.
   - one cover: in the motion layout there is exactly one cover element on the page; in the still layout the page is today's (same order, no pinned block).
   - rail: at five scroll positions in the motion layout, the line's drawn end sits at 60% of the viewport height within 2 px (or at the end of the rail), the filled dots are exactly the passed h2, aria-current names the section under the line, and there are at most four lime elements; at 1440 with reduced motion the line is fully drawn and every dot filled; at 390 there is no rail.
   - read-along: the resting tone's contrast on the paper is at least 4.5:1, computed from computed styles; after scrolling past, every word is full ink; the paragraph's textContent equals item.inquiry; with reduced motion and with JavaScript off every word is full ink.
   - video: any <video> on a case page is paused while its box is off screen or the tab is hidden (none exist yet; the check must still run and say how many it saw).
   - arrival and return: opening a case from the shelf by click and by Enter lands at scrollY 0 with the h1 on screen; Esc and "All work" still return to the same front object (the existing round trip stays green).
   - frame budget: scrolling through the pin at 1440×900 on a hardware GPU keeps the median frame at or under 16.7 ms and the 95th percentile at or under 25 ms (report it with the GPU named; the gate itself only needs the scroll to run without page errors).
   - the gate still finishes within 15 minutes on GitHub, every shard.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push.
- Browser pass at 1440×900 and 1024×768 (motion), and at 390×844 and 1440×900 with reduced motion: every case at progress 0, 0.4 and 0.8, the rail mid-scroll, the read-along half read, a case opened from the shelf and closed with Esc. Scroll each page forward and back. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: each shard's GitHub time (item 0), the read-along's resting colour and its contrast ratio, the frame times from item 4 with the GPU named, and any copy you needed that is not in this brief (do not invent it: stop and ask).
```

**Review of P11b (`75c444b` – `2618f2a`): done.**
- GitHub: green on `2618f2a`, first attempt, no rerun (8m25s; the slowest shards are landing 7m55s, hero 8m08s, site 5m57s, pass 2m19s). The four pushes before it were red: the Specimen's automatic rest at 2,786 ms on `ad91aeb` and `8f4e4fb`, the intro hold and Replay checks on `04d3ee1`, and wheel Skip at 243 ms on `ec91aa2`. Each red push was fixed by the next one, and no check was loosened: `scripts/verify-pass.mjs` and `scripts/verify-hero.mjs` are unchanged and the 200 ms limit stands. For the next phases: reproduce a CI timing failure locally under CPU throttling before pushing a fix, so `main` is not red four times in a row.
- Item 0 accepted. The cause, from the commits: on a slow renderer (CI's software GL) one full-size composite of the dissolving print can take longer than the whole 65 ms Skip, so rest arrived a frame or two late. The fix:
  - Skip now fades the ink already on screen with a hard-edged 4 px cell mask (`canvas.style.mask`) and draws the rest print once.
  - When the opening's frames average over 25 ms, the incoming bust stays on the 4 px opening grid until rest.
  - Near the end, a late frame that cannot fit is dropped.
  On this PC's GPU (Intel UHD, ANGLE D3D11) none of the slow-path branches fires. A live 1440 opening at 2.35 s matches the frozen `?debug&pass=2.35` frame, and frames run at a 4.2 ms median (p95 4.3 ms). Skip from input to rest takes 72–85 ms at 1440 and 67–80 ms at 1024 (Escape at 0.6 s and 2.3 s, wheel at 1.6 s, the Skip button at 0.6 s). The mask steps through 8–14 frames and is cleared afterwards. Accepted trade-off: on a device that cannot hold 40 fps, the bust arrives on the coarse grid and sharpens only at rest.
- Item 1 accepted: `ui.coverCaption` joins the first evidence label and value with ": ", checked for all six cases in `scripts/verify-letter.mjs`.
- Item 2 accepted.
  - Boxes: "Zhuoxi Chen" in the Letter prints in the hero's dots, its own class `letter-type`, at the same boxes as the plain words (1440: 349×107 and the "Chen" column at x 991; 1024: 248×76; font 123 px and 87 px).
  - Glyphs: whole, with nothing clipped. `rasterWord` centres the caps in the Letter's 0.87 line (`centerCaps`), and the hero's call is unchanged.
  - Pointer: on "Chen" the nearest dots go lime, "Contact" turns paper (233, 227, 208) while lit, and it returns to lime about a second after the pointer leaves. Lime in the viewport while lit stays within four.
  - Still layout: at 390 and at 1440 with reduced motion it shows a static dotted impression (no canvas), at 60 px and 148 px.
  - No page errors and no sideways overflow at any size.
- Item 3 accepted: `scripts/verify-letter.mjs` runs in the `pass` shard (caption, raster, parting and rise, plain boxes, dock clearance, no cross-repaint between hero and Letter, lime, still, no JavaScript). `verify-hero` moved to its own `hero` shard (`de650ba`), and the local gate is unchanged.
- Codex's phase report did not reach the review; the numbers above are Claude's.
- Screenshots: `C:\Users\chenz\AppData\Local\Temp\claude\s\170319530561\scratchpad\shots8\`.

## P11b — Letter: dot-matrix wordmark

Rewritten 13 Dec 2026. It replaces the 1 Dec sketch. P12b has since built the dotted name for the hero (`src/lib/dotfont.ts` and `src/components/DotWord.tsx`), with the pointer swell, lime and wake this phase was going to invent. So the Letter reuses that code instead of a new `dotword.ts`, and the name at the end of the page is printed in the same language as the name at the start. The phase also clears P11a's two carry-over items first. No Scrolltide prompt is needed: the mechanism is already ours.

```text
You are the builder. Phase: P11b — the Letter's dotted wordmark, plus P11a's carry-over.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h instead. Never use a pre-P12-H clone: `git cat-file -t ac78d13` must fail.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Brief P11b: the Letter's dotted wordmark")
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then docs/PRD-v3.md §3.7 and §7, and in docs/UPGRADE-PLAN.md the P12b brief (the dotted name) and the reviews of P12c and P11a.
- Read src/lib/dotfont.ts, src/components/DotWord.tsx, src/components/Contact.tsx, src/stage/letter.css, and the dotted-name checks in scripts/verify-hero.mjs.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name. You may push after each item if the gate passes; Claude reviews the phase once item 3 is pushed.

Files you own: src/components/Contact.tsx; src/stage/letter.css; src/components/DotWord.tsx and src/lib/dotfont.ts, only as item 2 allows; in src/content.ts only ui.coverCaption (item 1); for item 0 only the file that holds the cause (src/stage/pass.ts, src/stage/Stage.ts or scripts/verify-pass.mjs); a new scripts/verify-letter.mjs; and in scripts/verify.mjs only the step and shard lists. Touch nothing else: not the hero's layout, not src/stage/engine/**, not the case pages beyond the caption string. If something else must change, stop and ask.

HOLDS (do not change): the hero's dotted name, its look, its checks and their numbers (scripts/verify-hero.mjs keeps passing unedited); the Letter's parting spring (--part), the figure rising between the halves, the dock and its z-order; the Letter's copy, links, caption and their positions; the archive constants (AGENTS.md §3); one WebGL context on the landing (the wordmark is 2D canvas); one requestAnimationFrame clock (src/stage/clock.ts), and no loop running while the pointer is still; at most four lime elements per viewport; the still layout rules in AGENTS.md §3; no new dependencies; every existing check.

DO (one commit per item, in this order)

0. P11a carry-over: the Skip timing flake.
   - On GitHub the first run on 42487d3 failed in the "pass" shard: `skips` in scripts/verify-pass.mjs measured 242 ms from the Skip click to the rest frame, against its 200 ms limit. A rerun passed with no change. The pass shard now runs straight after the build, with nothing before it to warm the page, and Skip was the first action.
   - Find the cause (a shader compiled or a buffer allocated on the first skip, a texture upload, a layout read, or the measurement itself) and fix it there. The 200 ms limit stays. Do not add retries, warm-ups that hide a real first-skip cost from visitors, or a longer timeout.
   - Prove it: run the pass shard's verify-pass alone at least 10 times with 4× CPU throttling (CDP Emulation.setCPUThrottlingRate) before and after, and report the slowest Skip each time.

1. P11a carry-over: the cover caption's separator.
   - ui.coverCaption joins label and value with a space, which reads as one run-on phrase when the value is words ("Measurement workflow Place → adjust → export"). Join them with ": " instead: "Specimen 03 · Measurement workflow: Place → adjust → export · Schematic.", "Specimen 01 · Composer identification · holdout accuracy: 0.663 · Schematic.". Nothing else in the caption changes. The case check compares against ui.coverCaption, so it follows; confirm it passes.

2. The Letter's wordmark, dotted.
   - "Zhuoxi" and "Chen" in .letter-word become dot matrices drawn by the hero's code: rasterWord from src/lib/dotfont.ts and the DotWord component. Same print: paper dots on the bottle green, radius from the square root of coverage, the cell from the type's cap height (about 6 CSS px at 1440×900, never below 4). Same pointer behaviour as the hero: the swell, at most 6% of the word's dots lime and only the nearest ones, the wake that halves every 550 ms, everything settled when the pointer leaves.
   - Sizes stay the Letter's: --letter-size in the motion layout, the .letter-word clamp in the still layout. The dotted words occupy exactly the boxes the plain words occupy today (within 1 px), so the parting, the figure and the copy do not move.
   - DotWord may gain one optional prop so the Letter's words are not .name-type: give them a class of their own (for example letter-type, with the canvas and painted rules copied for it), so the hero's CSS and every hero check keep matching only the hero's two words. No other change to DotWord or dotfont.ts unless the Letter cannot work without it; if so, say why in the commit, and the hero must look and measure the same.
   - Z-order: the wordmark stays under the figure dock and under any P9 cutout layer, as today.
   - Lime: while the Letter's wordmark shows lime, the "Contact" heading (lime today) turns paper, the way the hero's eyebrow does while the name is lit. With the pointer parked on "Chen", the Letter's viewport has at most four lime elements.
   - Fallbacks, as the hero: in the motion layout the plain spans stay visible until the canvas has painted, then become visually hidden (the block stays aria-hidden, as today). In the still layout (under 900 px, short screens, reduced motion) the dots are drawn once as a static impression, with no pointer effect and no canvas left in the DOM. With JavaScript off, plain text as today.
   - Cost: the four dotted words on the landing (two in the hero, two in the Letter) draw only when the pointer moves over one of them or when their box or the fonts change. A pointer over the hero must not repaint the Letter's words, and the reverse.

3. Checks, in a new scripts/verify-letter.mjs, run in the "pass" shard (it is the shortest). Show that each new check fails when its fix is undone (say how):
   - caption: for all six cases, the full-bleed caption contains ": " between the first evidence label and value, and equals ui.coverCaption.
   - wordmark: at 1440×900 and 1024×768 with the Letter in view, both words are canvases with at least 30 dots each and a cell of at least 4 px; their boxes match the plain words' boxes within 1 px (measure the plain words with the dotted ones disabled, for example by a debug flag, or on the base commit); the plain spans are visually hidden only after the canvas has painted.
   - parting: the column gap between the words still follows --part, and the figure dock's horizontal span stays between the two words at rest.
   - pointer: hovering "Chen" lights between 1 and 6% of its dots lime, the Contact heading's computed colour is paper while lit, and the viewport has at most four lime elements (count as the hero check does, plus the Letter's canvases); 1 s after the pointer stops, no canvas repaints for 200 ms.
   - independence: hovering the hero's "Chen" leaves the Letter's canvases' draw counts unchanged, and the reverse.
   - still layout: at 390×844 and at 1440×900 with reduced motion, the Letter shows the static impression (no canvas in .letter-word, the plain spans hidden, a background image present), and the hero's still checks are unchanged.
   - no JavaScript: the Letter shows "Zhuoxi" and "Chen" as plain text.
   - the gate still finishes within 15 minutes on GitHub, every shard; report the pass shard's time before and after.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push (a rerun to get green does not count: if a shard fails once, find out why).
- Browser pass at 1440×900 and 1024×768 (motion), and at 390×844 and 1440×900 with reduced motion: the Letter arriving (the parting and the figure rising), at rest, the pointer on "Chen" and leaving it, and the hero's name for comparison. Scroll the whole page forward and back. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: item 0's cause and the before and after Skip times, the pass shard's GitHub time, the Letter's cell size and dot counts at both desktop sizes, and any copy you needed that is not in this brief (do not invent it: stop and ask).
```

**Review of P11c (`0ab184a` – `48627b6`): done.**
- GitHub: green on `48627b6`, first attempt, no rerun (8m26s). All five commits went up in one push, so `main` was never red.
- Item 0 accepted. Checked against the built `48627b6`, served the way Pages serves it (status 404 with `404.html` as the body):
  - `/nope`, `/work/nope`, `/work/nope/` and `/404/` all answer 404 with "Page not found", the title "Zhuoxi Chen — Not found", `noindex`, no canonical link and no og:url.
  - None of them fetches anything under `/media/`, down from 2 at 1440 and 6 at 390.
  - With JavaScript off, `/nope` shows the 404 page (900 px tall, not the 11,129 px landing).
  - `dist/404/` is gone, and `/work` still redirects to the shelf.
  - The only console line is the browser's own for the 404 status.
  - Two additions beyond the brief, both accepted:
    - `NotFound` swaps the canonical, og:url and robots tags when the 404 is reached by in-app navigation, and restores them on leaving.
    - A small inline script in `404.html` keeps the message on screen while the lazy `/work/:slug` chunk loads.
- Item 1 accepted. The page sits on the Letter's green with paper type, and the header is unchanged. Boxes for code, h1, body and link: at 1440, 199–525, 570–661, 677–707 and 731–773; at 1024, 200–432 to 601–640; at 390, 290–394 to 574–612. They never overlap, all fit in the first screen, and there is no sideways overflow.
- Item 2 accepted. "404" is printed with `rasterWord` at the code's own box: one canvas at 1440 and 1024. At 390, with reduced motion and with a touch pointer, it is a static impression with no canvas. With JavaScript off, "404" is the plain display text. At 26vw the cell rule gives large dots (about 19 px at 1440), so the code reads as a coarse halftone. That follows the brief and is legible; a finer cell for this one word stays an owner's option, not a fix.
- Item 3 accepted:
  - A parked pointer on the first "4" holds a clean ring of dots at the 90 px radius.
  - While dots move, about 3,800 canvas pixels are lime (3,100 at 1024). At rest there are none.
  - After a 5 s sweep the dots settle in 507–554 ms. No rAF callback runs for the next second, and a pointer moving away from the code costs no frames.
  - With reduced motion or a touch pointer, moving the pointer over the code runs no frames.
  - Frames while sweeping in headed Chrome (Intel UHD, ANGLE D3D11): median 4.2 ms, 95th percentile 4.3 ms, worst 12.5 ms.
- Item 4 accepted: `scripts/verify-missing.mjs` runs in the `pass` shard.
- Codex's phase report did not reach the review; the numbers above are Claude's.
- Screenshots: `C:\Users\chenz\AppData\Local\Temp\claude\s\170319530561\scratchpad\shots10\`.

## P11c — 404: dots the pointer pushes aside

Rewritten 13 Dec 2026. It replaces the 1 Dec sketch. Two things changed since then. P12b and P11b built the dot print (`src/lib/dotfont.ts`), so "404" is printed with the same rasteriser as the two names. And a review of the built site on 13 Dec found that the 404 page is not what GitHub Pages serves. `scripts/build.mjs` copies the landing's HTML to `dist/404.html`, so a bad address answers 404 with the whole landing page inside. With JavaScript the router swaps in "Page not found", after it has fetched two hero posters at 1440 (six at 390) and with a canonical link that points at the bad address. Without JavaScript the visitor reads the landing, titled "Machine learning and measurement". `dist/404/index.html` also answers 200 at `/404/`. Item 0 fixes that before the page gets its print.

The page joins the Letter's ground: bottle green, paper type, "404" printed in paper dots. The pointer sweeps the dots aside and they spring home. Nothing else on the page moves.

**Review of the current 404 (built `05c0c64`, served the way Pages serves it):**
- `/nope` at 1440 with JavaScript: status 404, "Page not found" on paper, 2 hero posters fetched, canonical `https://zhuoxichen09.github.io/nope`.
- `/nope` with JavaScript off: status 404, the whole landing (11,129 px tall), title "Zhuoxi Chen — Machine learning and measurement", canonical `/`.
- `/nope` at 390: the same as 1440, with 6 posters fetched.
- `/work/nope`: the same as `/nope`.
- `/404/`: status 200, the 404 page.

```text
You are the builder. Phase: P11c — the 404 page: serve it, then print it.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09.github.io.)
- Run: git pull --rebase   (main must contain Claude's commit "Brief P11c: the 404 page")
- Run: npm ci
- Read AGENTS.md in full. Then read docs/UPGRADE-PLAN.md, section "P11c", in full: this prompt is a copy of it, and the review above it lists what is wrong today.
- Read the Scrolltide prompt "particle-text" in full through the Scrolltide MCP (or from vendor/scrolltide/ after npm run scrolltide:sync). Take the mechanism (dots that keep a home, are pushed by the pointer and spring back, and brighten while they move). Write our own code. Never paste its code, text or numbers into a tracked file.
- Read: src/components/NotFound.tsx, src/lib/dotfont.ts, src/components/DotWord.tsx (how a word becomes a canvas of dots, its still impression and its no-JS text), src/stage/clock.ts, src/stage/letter.css (the Letter's ground and type), the `.missing` rules in src/index.css, scripts/build.mjs, metaTags in vite.config.ts, src/main.tsx, and scripts/verify-holding.mjs (its server answers like Pages).

FILES YOU OWN
- src/components/NotFound.tsx; a new component for the printed code (for example src/components/DotScatter.tsx); the `.missing` rules in src/index.css, or a new CSS file imported by NotFound.
- scripts/build.mjs: only the lines that write the 404 page.
- vite.config.ts: only metaTags' output for the 404 page.
- A new scripts/verify-missing.mjs, and its step and shard in scripts/verify.mjs.
- src/lib/dotfont.ts: read only. rasterWord's output for the hero and the Letter must not change.
- Do not touch the landing, the stage, the case pages, the CV or content.ts. No copy changes: every string the page needs already exists (ui.code404, ui.missing, ui.missingBody, ui.viewWork, glyph.forward, ui.missingTitle).

HOLDS
- The hero, the Letter and their checks stay unedited and passing.
- No WebGL on this page, and no new dependency. One rAF loop, through src/stage/clock.ts (nextFrame / cancelFrame). Per-frame work writes the canvas directly, never React state.
- Every visitor-facing string comes from src/content.ts.
- The h1, body and link are real DOM text in normal flow. No text sits behind the dots. The canvas is aria-hidden. Focus stays visible.
- Lime is on at most four elements in the viewport. Body text contrast is at least 4.5:1.

ITEMS (one commit each; push after each one if you like, but main must not go red: reproduce any CI failure locally, under CPU throttling for timing, before pushing a fix)

0. Serve the real 404 page.
   - dist/404.html is the prerendered "/404" route (the NotFound markup with the normal route template), not a copy of dist/index.html. dist/404/index.html is no longer written, so /404/ is a 404 like any other bad address. The sitemap still leaves it out.
   - metaTags for the 404 page: title ui.missingTitle, description ui.missingBody, <meta name="robots" content="noindex">, and no canonical or og:url (a 404 has no address of its own). No hero poster preloads.
   - Served like Pages (status 404 with 404.html as the body, as in verify-holding's server), /nope, /work/nope and /work/nope/ with JavaScript show "Page not found" from the first paint, fetch nothing under /media/, and log no error except the browser's own line for the 404 status. With JavaScript off they show the same h1, body, link and a readable "404".
   - /work still redirects to /#specimens, and every real route still prerenders as before.

1. The ground and the layout.
   - .missing becomes a full-bleed bottle-green section (the Letter's ground, --color-ink) from under the header to the bottom of the viewport (at least 100svh minus the bar), with paper type. The header is unchanged.
   - The small "404" eyebrow becomes the printed code: ui.code404 in the display font at clamp(120px, 26vw, 420px), line-height 0.87, letter-spacing as the Letter (-0.06em), aligned to the page column (the h1's left edge today). Below it, at least 24 px clear of the dots' box: the h1 (ui.missing), the body (ui.missingBody) and the link (ui.viewWork + glyph.forward, to /#specimens), in paper, with the link's underline and focus ring visible on green.
   - Everything (code, h1, body, link) fits in the first screen at 1440×900, 1024×768 and 390×844, with no sideways overflow.

2. The print.
   - The code is printed with rasterWord from src/lib/dotfont.ts, at the code's own box: paper dots on green, the same cell rule as the names, so the three printed words on the site read as one family. The plain text stays in the DOM underneath (hidden once painted), as DotWord does, so the box never shifts and no-JS still reads "404".
   - Still layout (prefers-reduced-motion: reduce, viewports under 900 px, or a coarse pointer): the dots are drawn once, as a static impression (DotWord's background-image approach is fine). No canvas loop, and pointer moves change nothing.

3. The push.
   - Each dot keeps its home. A fine pointer within 90 px of a dot pushes it directly away from the pointer, harder the closer it is, so a parked pointer holds a clean hole about the size of the radius. Each dot springs home, critically damped, with ω about 9 rad/s, so a released dot is home in under a second without overshooting the letters.
   - Moving dots brighten toward lime in proportion to their speed, and go back to paper as they settle. At rest every dot is paper.
   - dt is clamped (at most 1/30 s per step), so a tab that wakes up does not throw dots off the screen.
   - The loop starts on pointer movement within 90 px of the code's box, and stops on the first frame where every dot is within 0.5 px of home, nearly still, and the pointer is out of reach. A parked pointer away from the code costs no frames.
   - Resizing or a font swap re-rasters the code and sends every dot home at once.

4. Checks: scripts/verify-missing.mjs, run in the "pass" shard (keep every shard under 15 minutes on GitHub). Serve dist like Pages (status 404 with 404.html as the body).
   - Serving: the item 0 rules for /nope, /work/nope and /work/nope/, with and without JavaScript: status, title, h1, robots noindex, no canonical, zero /media/ requests, no page errors. /404/ answers 404. dist/404/index.html does not exist. /work still redirects.
   - Layout at 1440×900, 1024×768 and 390×844: the code's box and the h1, body and link boxes don't overlap, and all four are inside the first screen. Body text on the ground measures at least 4.5:1. Lime in the viewport is at most four elements.
   - Print: at 1440 and 1024 with a fine pointer, one canvas, at least 60 dots, a cell of at least 4 px, and the canvas box matches the plain text's box within 1 px. At rest every lit pixel of the canvas is paper or a blend of paper and green, never lime.
   - Push (a debug hook behind ?debug is fine): park the pointer on the middle of the first "4" for 400 ms. No dot centre lies within 40 px of the pointer, every dot more than 180 px away is at home within 0.5 px, and some dots are brighter than paper while they move. Move the pointer off the page: within 1.2 s every dot is home within 0.5 px, no dot is lime, and no rAF callback runs for the next second.
   - Still: with reduced motion, at 390, and with a coarse pointer (emulate it), no canvas loop runs, the impression is painted, and pointer moves change no pixel.
   - No JavaScript: "404" and the h1 are readable on the green ground.
   - The hero and Letter checks still pass unchanged.

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push without a rerun, and main was not left red between your pushes.
- Browser pass, saved outside the repo, with paths listed:
  - /nope at 1440×900: at rest, with the pointer parked in the first "4", and while sweeping through the code.
  - /nope at 1024×768 and 390×844, and at 1440 with reduced motion.
  - /nope with JavaScript off.
  - /work/nope at 1440.
- Frame times: headed Chrome with the GPU in use, while sweeping the pointer through the code for 5 s at 1440×900: median and 95th percentile, with the GPU named.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus the frame times, the dot count at 1440 and 1024, and how long the dots take to settle after a full sweep.
```

---

## P7-fix — Review of P7 and the plan to fix it (2 Dec 2026)

**Verdict: P7 failed review.** The owner's mesh, the Blender preparation, the pack and the anchors are right and stay. The rendering, the interaction and the layout fall well short of the Heliotrope reference the owner asked for. Measured at 1440×900 on `7ef923e`:

1. **Not a print.** The figure is drawn as soft round dots with alpha. In the face, 22.8% of pixels are in-between colours, 0% are deep ink and 0.5% are lime. The reference is an ordered dither in which every pixel is one of four inks.
2. **Too coarse.** The lit mesh is rendered at one texel per 3.6 CSS px inside the dock box, about 155 cells across the bust. The reference renders it at one texel per CSS px over the whole viewport.
3. **Flat lighting.** One fixed diffuse key with AO and cavity. No soft terminator, sky or fill light, specular, rim or sheen, and no light that leans toward the cursor.
4. **Boxed figure.** The bust is clipped to the dock rectangle, with hard edges at x = 441 and 997 and a flat cut 122 px above the fold. The Letter has the same box.
5. **Small and timid.** About 385 px chin to crown, about ±0.5 rad of turn, and no nod.
6. **No cursor wake, click ring, intro, loading readout or replay.** The dial is an empty circle. The shadow map lags the turn.

**Owner decisions (2 Dec 2026).** The print cell is 1 CSS px (the 3.6 px in PRD-v3 is withdrawn). Three Valente mechanisms are allowed: the cursor as a lamp, the click ripple and the scan band. Its cursor hole, name drift, point cloud and styling stay out. The yaw limits widen to ±1.25 rad. The hero figure is placed by a layout function, with the chest cut by the bottom of the viewport. Keep-out areas make the print dither away around the lede and caption, and the names are placed clear of the head at every allowed yaw.

**Two phases.** P7-fix-a rebuilds the renderer (shadow, lit-per-cell scene, wake and print passes in raw WebGL2), the hero layout and the pins, with new checks for print purity, face tone, size, no box, clear keep-outs, name clearance and the wake. P7-fix-b adds the full head motion, the intro, the click ring, the lamp, the scan band, the refined dissolve, the Experience re-screen and the dial, with their own checks. Claude reviews P7-fix-a in a browser before P7-fix-b starts.

**Why the prompts are not here.** Both prompts quote numbers from the licensed Heliotrope and Valente prompts. This repo is public and the licence forbids redistributing a template in part, so the owner pastes them into Codex from Claude's private copy. Codex reads both Scrolltide prompts through the MCP itself and writes its own code.

## P12 — One person, two models (owner decisions, 2 Dec 2026)

**Review of P7-fix-a (`5b8ff95`): done.** The bust is now a true four-ink ordered dither (0% in-between colours in the face; 65.6% paper, 2.4% deep ink), unboxed, 518 px chin to crown at 1440×900, with no print on the text and the names 31 px clear of the head. Two defects go into P7-fix-b: the lime rim light was switched off to pass a check, and the wake registers in the probe but was not visibly proven. The scan's blank eyes read cold.

**The owner's brief.** Less serious and less classical; "a sense of me" without showing what he looks like; a striking opening that shows machine learning; the 3D scan, the cartoon and the photo layered together.

**Decisions.**
1. **Privacy.** The owner's real photo is never shown recognisably anywhere: site, share image, docs or repo. It survives only as a 16×21 "ghost" mosaic. P12-0 removes the remaining copies and adds a guard.
2. **One site, two models.** A header switch chooses how the owner appears: **Specimen** (the 3D scan as a four-ink Bayer print, the default) or **Character** (his Kling cartoon as a fixed-palette pixel print). Copy, structure and links never change. Measure always uses the Specimen, because the six pins ride the scan. R1 becomes "one print engine, two quantisers".
3. **The instrument hero.** A dot-matrix name that lights up near the cursor; a model card in place of the dictionary definition; a live `p(specimen) · p(character)` readout with "let the model pick"; a round cursor lens that shows the other model; behind everything, the ghost in slow waves and pixel blocks. The palette does not change.
4. ~~**Dark irises** on the scan.~~ **Withdrawn by the owner on 2 Dec 2026** after seeing them on `f2485e4`: the eyes stay blank, like a marble statue's. P7-fix-c removes them. "No substitute face in code" applies again with no exception.
5. **The forward pass.** A once-per-visit opening of about 2.6 s, styled as one pass through a convolutional network: the ghost as input → pixels rush toward the viewer → three receding feature maps of the cartoon → flatten → the pixel cartoon → the dithered bust. It is skippable, never blocks the name, navigation or CV, and never plays on phones or with reduced motion.
6. **D1 is decided: the cartoon.** The owner supplies a second Kling clip (a full head turn on flat blue) so the Character can follow the cursor; until then it idles. Instructions are in `docs/OWNER-MATERIALS.md` §3c.

**Scrolltide references (mechanisms only, read by the builder through the MCP):** Heliotrope (the print), Valente (lamp, click ripple, scan band, the particles of the opening), either. (the cartoon's head follow and the pick), Ember & Tide (the switch icon), Umbra (the dot-matrix lighting), Lantern and Dither Lens (the lens), Dither Ripple (the ghost's waves).

**Review of P12-0 (`ffc2061` – `db9d18a`): done.** The photo files are gone from `public/`, `holding/` and `docs/`; no page requests one at any of the four sizes; `ghost.png` is a 16×21 grayscale PNG that nothing shows yet; `verify-public` rejects the nine removed files by SHA-256 and their names, and checks the ghost's size. Gate green locally (137 checks, 138 s) and on GitHub. What it did not reach: at review time the live site still served `/media/portrait-still.webp`, and the two `github-pages` artifacts from 1 Dec contained it. Those are the owner's steps before P12-H. The four P12-0 commits also carry the owner's personal email as author, so every machine switches to the GitHub noreply address before P12-H. Carry-over:

- **P12-0-fix** (prompt below): the share image's middle dot rendered as "?"; the holding print floats above the viewport bottom with square-cut shoulders and a moiré grid; a missing poster shows a broken image on the holding page.
- **P7-fix-b addendum:** with reduced motion at 1440×900 and `bust-fallback.webp` missing, the landing shows the browser's broken-image icon and the alt text at the top-left of the poster box, because `recoverPoster` in `src/stage/Stage.ts` only runs when the stage mounts. Make the recovery work in the still layout, keep the accessible name, and add a check that blocks the poster in all four modes.

**Review of P12-H (old `ac78d13` → new `5ba842f`, same tree `5de0db7`): done.** Checked on a fresh full clone: 103 commits, all with noreply author and committer addresses; no retired photo paths in any commit; none of the 401 blobs matches the nine denied SHA-256 hashes in `scripts/verify-public.mjs`; the owner's personal address is in no blob or commit message; the remote has only `main`, no tags and no forks. CI went green again on `7828005` after the wake check was changed to count frames (GitHub's software WebGL runs at 75–150 ms a frame). Still open: GitHub Support must dereference `refs/pull/1..9/head`, which still serve the old commits, and purge cached views. When Support replies, Claude checks `git ls-remote origin 'refs/pull/*'`, fetches `refs/pull/1/head` into a throwaway repo (then deletes it), and checks that `/commit/ac78d13` and `/commit/dd88e82` return 404. Only after that does the owner delete the two backups on their PC. Until then, no new pull requests.

**Order:** P12-0 → P12-H → P7-fix-b (with P12-0-fix beside it) → P7-fix-c → P7-fix-d → P7-fix-e → C2 → C2-fix → P12a → P12a-fix → P12a-fix-b → P12b → P12b-fix → P12b-fix-b → P12c → P11a → P11b → P11c → L. (Updated 4 Dec 2026: the P12a brief is now public in this file, because it quotes no licensed numbers; the builder reads the Scrolltide prompts through its own MCP, as for P11a. P12b and P12c follow the same rule.) Claude reviews each in a browser before the next. The P7-fix-b and P12a – P12c prompts quote licensed numbers, and the P12-H prompt maps where the old photos live, so those are not in this repo; the owner pastes them from Claude's private copy. P12-0-fix quotes neither, so its prompt is below.

**Review of P7-fix-b (`74093a8` – `f2485e4`): done with carry-over.** Fresh clone: `npm ci` and `npm run verify` pass (186 checks, 200 s). GitHub checks are green on `f2485e4`. All twelve commits carry the noreply author. The `valente` line is the only vendor change; no prompt text or template code is in the tree. Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion: no page errors, and the only images requested are `bust-fallback.webp` and the six schematic covers.
- Accepted: (1) with the poster blocked, all five portrait imgs keep their box, opacity 0 and the alt text, in the still layout at 1440 reduced and 390; (2) the full turn reaches a clean profile at −72° with no neck tear; the corner checks hold pins within 1.5 px; (3) the shadow and scene share the key; (4) the lime rim is back as a thin line on the right contour; the face box stays within budget; (7) – (9) the scan band, the "Loading scan · NN%" readout, the 1.1 s reveal, Replay as a real button (hidden in the still layout), and the 450 ms role band; (10) the dissolve; (11) dial ticks at 0° and ±72° and a nod indicator.
- Not proven in normal use: the wake (5) and click ring (6) are checked only under `?debug&isolate=…`, which freezes the pose. On the plain page at 1440×900 (software WebGL, 118 ms a frame), a 30-step cursor sweep across the face and a click on the paper beside the head left no visible trace in screenshots taken at 150 – 700 ms.
- Rejected by the owner: (12) the dark irises. The owner wants the eyes blank, "like a marble statue".
- New owner request: a statue's rest pose. The head is turned well to one side, like Michelangelo's David: the chest stays square to the viewer and the neck carries the turn.
- Small: on load the idle sweep starts at once, so the head swings to about 46° while the print is still coming in.

**Review of P12-0-fix (`6dd4f82` – `6ebec8f`): done.** Fresh install: `npm ci` and `npm run verify` pass (193 checks, 224 s). GitHub checks are green on all six commits. The commits touch only the files the phase owns and carry the noreply author. Browser pass at 1440×900, 1024×768, 390×844, 1440 with reduced motion, 900×700 and 1920×1080, with and without the poster, compared against `f12ad9f`:
- (1) Chest on the floor: the lowest printed dot is 0–1 px from the viewport bottom at every desktop size, and 2 px from the box bottom at 390. The source's last opaque row is found at runtime.
- (2) No box: the shoulders fade into the paper. Shoulder-to-centre alpha is 0.12–0.15 against a limit of 0.25.
- (3) No moiré: the vertical banding on the chest and neck is gone at 1440 and 390, and the face reads as well as before.
- (4) Missing poster: no broken-image icon or alt text at any size, the box is kept, the accessible name is unchanged and there are no page errors. This holds both when the error arrives before the module runs and when it arrives during decode.
- (5) Share image: the card reads "UC San Diego · Class of 2027" with a real middle dot. Every string comes from `content.ts`, the layout matches the old card, and the file is 56.6 KB with no APP segments (no metadata).
- (6) Mutation-tested by Claude: centring the crop again fails the floor check (34 px gap), removing the fade fails the shoulder check (L 98.5, R 93.2 against a centre of 132.8), and dropping the early opacity fails the poster check.
- Note, carried into P7-fix-c: the blur comment in `src/holding/main.ts` gives its reason as "half the measured 3.6 px dot spacing", but 3.6 px is the holding cell. The current poster carries a ~2 px Bayer cell and a ~6 px beat grid, and `blur(1.8px)` happens to suppress both. P7-fix-c regenerates the poster, so the radius has to be checked again then.
- Still open: `refs/pull/1..9` still exist on the remote (checked 3 Dec), so there are still no new pull requests.

**Review of P7-fix-c (`f72cfa5` – `ce5ce7c`): done with carry-over.** Fresh install: `npm ci` and `npm run verify` pass (206 checks, 261 s). GitHub checks are green on `ce5ce7c`. The four commits touch only the files the phase owns and carry the noreply author. Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling the whole page; no page errors; the only images requested are `bust-fallback.webp` and the six schematic covers.
- (1) Stone eyes: accepted. No dark disc at rest or at −72°; the lit scene has 0 texels with green or blue; the forbidden-symbol rule is in place.
- (2) Rest pose: accepted. The page loads at "Heading 036° · at rest" and holds it through the reveal and the scan band. The projected pose shows the nose 151 px right and 4 px higher, the crown 26 px left, and no chest shift. The pointer still reaches −72°, idle returns to rest in 11 frames, and the 22 s breath is within 0.0005 rad. Face at rest: paper 67.5%, deep 2.5%, sun 0.6%, other 0%, chin to crown 513 px. Measure stays front-on.
- (3) Wake and ring: accepted. Measured on the composited frame through the new `?debug` difference probe on the plain page, the ring is a dark grain arc across the face and the wake a grain smudge along the path (gate: 61% near the path and 0% far; ring 43% in the band and 0% outside). Note: at 133 ms a frame, Playwright screenshots stall rendering (three consecutive shots were pixel-identical), so screenshots alone cannot show these effects on software WebGL. The P7-fix-b finding was partly that artefact.
- (4) Checks: accepted, with one error that came from Claude's brief. Pointer up lifts the chin and moves the nod indicator up (−6 px), but the rest pose, which also lifts the chin, puts it 2 px down. The brief wrote `+REST.pitch/0.16×8`; the sign should be negative.
- Carry-over, from the new poster. `bust-fallback.webp` is now the live four-ink print at rest (crisper and better than before), but:
  - its base is slanted (last opaque row 650 on the left, 668 on the right), so the holding page leaves a green wedge under the left of the chest, and the still layout shows a slanted cut;
  - the holding page's fixed luminance window was tuned on the old, darker poster. Its head box (30–70% of the box width, 10–60% of its height) now averages 179 in a screenshot against 128 before, so the hair washes out and the eyes go faint. The gate checks only the floor and the fade, so it stays green;
  - in the still layout, the 1 px dither is shown at about 0.63× (340 px wide at 1440 reduced, about 304 px at 390), which aliases into a grid on the cheek and neck.
- The live holding page still has the old poster (deployed from `ed33fe0`). Do not redeploy `holding` until P7-fix-d is done.

**Review of the P7-fix-c follow-up (`ec1fb5a` – `df5e9c7`, 3 Dec 2026): partly accepted.** These five commits were made without a brief: the P7-fix-c review and the first P7-fix-d brief were written on the branch `claude/sweet-brahmagupta-d3iw6k` and never reached `main`. Two of the commits touch files outside P7-fix-c's list (`scripts/build.mjs`, `src/components/HeroSlot.tsx`). GitHub was red on `e6e5b3c` (the ring check missed the ring when GPU readback was slow) and green again on `df5e9c7`, which samples the ring on a 40 ms-per-frame clock. That counts frames, as the P7-fix-c rule allows, so it does not weaken the check. Fresh install: `npm ci` and `npm run verify` pass (225 checks, 331 s). Browser pass at 1440×900, 1024×768, 390×844, 375×667, 390×844 at DPR 3, and 1440 reduced at DPR 1 and 2, scrolling the whole page forward and back: no page errors.
- Accepted (`ec1fb5a`, `faa643e`): a cursor that is already on the page at load is held until the reveal ends, then followed for the full 3.4 s before the head returns to rest; the breath starts when the hold releases, even before the first move. The hero at 1440 loads at "Heading 037° · at rest" (the breath is ±3°).
- Accepted: in the desktop still layout (1440 and 1024 reduced, DPR 1), the hero poster is shown 1:1 (a 340 px file in a 340 px box) and reads as a crisp print.
- Reversed by Claude: the first P7-fix-d brief's holding-tone item. Side by side at 1440, the `6ebec8f` holding print is a flat mid-green; today's (head box 179 against 128) matches the live hero's light stone with dark shading. Keep it. The wedge under the chest is now 3–7 px and lies only in the faded outer quarter, so it needs no fix either.
- Still open, measured on `df5e9c7`:
  1. **The posters are lossy.** `src/stage/poster.ts` encodes WebP at quality 0.96. In all four files, 40% of opaque pixels are more than 12 RGB units from every ink in `INKS`, and 12% are more than 30 away. The live print has none. Snapped to the inks and encoded with Chromium's `toDataURL('image/webp', 1)`, the 540 px master is lossless at 16.8 KB, against 107 KB now.
  2. **Cells too fine at DPR 2 and 3, and aliasing on phones.** The hero `srcset` picks the 680 and 1020 files at DPR 2 and 3. Those are printed with 1 device px cells, which is 0.5 or 0.33 CSS px: finer than the owner's 1 CSS px cell and finer than the live print, which keeps 1 CSS px at DPR 2. On phones no file matches the box: at 390 the 340 file goes into a 304 px box (1.12×), at 375 into 293 px (1.16×), and at 390 DPR 3 the 1020 file is drawn into 912 device px. Each shows grey in-between colours and a grid on the cheek. The new check accepts any ratio from 0.95 to 1.7, so all of these pass.
  3. **The loading poster is stretched.** `sizes="min(78vw, 340px)"` describes only the still box. In motion mode the dock is `min(62svh, 41vw)` (558 px at 1440×900), so while the scan loads, the 340 file is stretched 1.64× into blocky dots. Before `e6e5b3c` it was the 540 file at 1.03×.
  4. **The other still portraits are unchanged.** The Letter and room portraits still use `bust-fallback.webp` with no edge treatment: 360 px wide at 1440 reduced (1.5× down), with the slanted base and square side cuts.
  5. **The still hero has a soft base.** The CSS mask from `0388b93` fades the hero with a smooth gradient over the dither, so its base reads as a blurred band, not a print.
  6. **Slanted base** (first P7-fix-d brief, item 1): unchanged. The last opaque row is 655 at 10% of the width, 668 at the centre and 665 at 90%.
  7. **Nod sign** (first P7-fix-d brief, item 4): unchanged. The indicator sits at +2 px (down) at rest, but −6 px (up) with the pointer above the eye, though both lift the chin.
  8. Small: the `pointermove` listener that `ec1fb5a` adds at import is never removed when the stage does not mount (the still layout).
- The P7-fix-d brief below is rewritten to cover these. The live holding page still has the old poster; do not redeploy `holding` until P7-fix-d is done.
- Process: every brief now reaches `main` in the builder's setup step (a fast-forward of Claude's branch), so the builder always works from the plan Claude reviews against.

**Review of P7-fix-d (`09b9e81` – `842bfef`, 3 Dec 2026): done, with one carry-over.** Fresh install: `npm ci` and `npm run verify` pass (294 checks, 351 s). GitHub checks are green on `842bfef`. All five commits carry the noreply author, and Claude's brief reached `main` through the fast-forward in the setup step. The commit messages have no bodies, so the removal of the "abrupt" base sub-check in `posterEdges` is not explained in its commit; the new per-file foot check covers the same defect more directly. Browser pass at 1440×900, 1024×768, 390×844, 375×667, 390×844 at DPR 3, and 1440 reduced at DPR 1 and 2, scrolling forward and back; plus the hero while the scan loads, and the holding page at 1440 and 390. No page errors.
- (1) Lossless posters: accepted. All six poster files decode to the four inks only, with binary alpha. Together they are 95.5 KB, down from 661.7 KB; the 540 px master is 17.1 KB.
- (2) Printed edge: accepted. The base is flat, and the sides and foot dissolve in ordered dots, with no blurred band. The holding page keeps its tone (head box 179.2 at 1440 and 178.2 at 390, against 179.3 and 178.2 before), and the chest still meets the floor.
- (3) One file per still box: accepted. The still widths are 324 px (viewports 420 px and wider), 270 px (310–419), 216 px (256–309, and the Experience portrait at 900 px and wider), and the 540 px master below 256 px. Every still portrait 200 px or wider is exactly 1:1 with `pixelated`: 0% off-ink in the face at 1440, 1024, 390 and 375, and clean 2×2 and 3×3 cells at DPR 2 and 3. The loading poster is chosen by CSS width: 0.97–1.29× its box at 1024, 1440, 1920 and 2560, at DPR 1 and 2.
- (4) Nod sign: accepted. −2 px at rest, −8 px with the pointer above the eye, +8 px below it.
- (5) Opening listener: accepted. In the still layout, the only `pointermove` listener left on `window` is the stage's own, which is tied to its abort signal.
- Mutation-tested by Claude: re-encoding `bust-still-324.webp` lossily fails the file check and the face check (100% off-ink); removing `image-rendering: pixelated` fails every native-portrait check; the old nod formula fails the rest dial. 25 failures in all, and the tree restored afterwards.
- Carry-over, in P7-fix-e: **desktop's first paint is the still layout.** The prerendered `.film` has no `data-stage`, and `configure()` sets `still` before it sets `loading`, so until the stage starts, desktop paints the still layout with a 324×420 dock. The picture's media queries have already chosen the motion file, and the still rule turns on `pixelated`, so the 540 px print is squeezed 1.67× by nearest neighbour into a blocky checkerboard. With the landing module delayed 2 s, the visitor sees that for 2 s; on a normal local load it lasts about 120–180 ms, then the dock jumps to 558×723. In that window the Portrait effect also adds a still source: each of 9 test loads at 1024, 1440 and 1920 downloaded `bust-still-324.webp` (two also `bust-still-216.webp`) and threw it away. The layout jump predates P7-fix-d; the blocky first paint and the extra downloads are new.
- The owner can redeploy `holding` now: it reads only `bust-fallback.webp`, which P7-fix-e does not change.

**Review of P7-fix-e (`eec9278` – `b87757d`, 4 Dec 2026): done.** Fresh install: `npm ci` and `npm run verify` pass (304 checks, 355 s). GitHub checks are green on `b87757d`. The four commits touch only the files the phase owns and carry the noreply author. Their messages again have no bodies; no check was removed or weakened, so nothing needed explaining. Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling the whole page forward and back, plus a browser reload at 1800 px scroll: no page errors, no sideways scroll, and the reload restores the scroll position and the live stage.
- (1) One motion query: accepted. `motionQuery` is exported from `src/stage/Stage.ts` and used by `HeroSlot.tsx` and the pre-paint script. `router.tsx` already imported `Stage.ts` statically, so the main bundle is unchanged.
- (2) Motion layout from the first frame: accepted. With the landing module delayed 2 s, at 900 ms the 1440×900 hero is `data-stage="loading"`, its dock is 558×723 at (441, 114), it shows the 540 px print (0.97× its box) with `image-rendering: auto`, and the dock does not move when the stage reaches "on". At 1024 and 1920 the gate measures the same (1.29× and 1.05×). With JavaScript off, the hero shows `bust-still-324.webp` 1:1 and pixelated.
- (3) No still downloads in motion mode: accepted. No `bust-still-*` request on 9 cold loads in the gate, or in Claude's pass at 1440 and 1024. The still layout still takes the native file (324 at 1440 reduced, 270 at 390).
- (4) Checks: accepted. Mutation-tested by Claude: with the pre-paint script removed, the first-paint check fails (a 324×420 dock, pixelated). Putting back the old Portrait selection does not fail the no-waste check, because the pre-paint script already marks the film as loading. Item 3 is a second guard, not the cause of the fix, which is fine.
- Notes, carried into P12a (it owns `src/stage/**` and the poster markup):
  1. **Size jump at the reveal.** The loading poster sits in the 558×723 dock (chin to crown about 420 px at 1440×900). The live print is placed by the layout function, larger and cut by the viewport bottom (about 520 px). When the stage reaches "on", the poster's opacity goes to 0 and the larger print comes in under the scan band, so on a slow connection the figure visibly grows by about 1.25× and its shoulders widen. This was already the case after P7-fix-d. Either draw the loading poster at the live print's size and position, or make the reveal start from the poster's box.
  2. **The readout before the module runs** says "Heading 000° · at rest" while the poster shows the head at 36°. Prerender the rest heading, or the loading readout.
  3. Small, already accepted in P7-fix-d: portraits under 200 px (Education 96 px, the Aside chip 24 px, Experience 88 px at 390) load the 540 px master.

**Review of C2 (`480741f` – `b5c9ef6`, 4 Dec 2026): done, with one carry-over.** Fresh install: `npm ci` and `npm run verify` pass (304 checks, 366 s). GitHub checks are green on `b5c9ef6`. The seven commits carry the noreply author. Six of the seven messages have a body that says what and why (`480741f` has none), including the change to the motion-query guard in `template-check.mjs`. Claude's brief reached `main` through the fast-forward. Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling forward and back, plus the hero with the module delayed 2 s, a reload at 1800 px, and a direct case visit with a client-side return to `/`, at 1440 and 390: no page errors and no sideways scroll.
- (1) Lighthouse: accepted. Every score is 93 or better; the mobile MIDI case rose from 89 to 93. Inlining the stylesheet adds 57,362 bytes of CSS (about 11 KB gzip) to each case page's HTML, uncached. That's acceptable at six pages. But the commit's reason, that the title and question "paint on the first response", is not true: see the carry-over.
- (2) Keyboard and NVDA: accepted. Neither readout is a live region, so nothing is announced unasked; Replay is a native button with a visible focus ring.
- (3) Contrast beside the print: accepted. The lowest ratio is 5.82:1 (the Seeking line, the print source and the readout), and the print never sits under a glyph at rest or at either turn limit.
- (4) Budgets: accepted. `public/media/` is 1,760,288 bytes, 1,554,416 of them `bust.bin`. A cold phone visit fell from 364,318 to 350,791 bytes.
- (5) Stage out of the entry chunk: accepted. Measured by Claude: entry 317,497 bytes (102,819 gzip), stage chunk 34,810 (14,307 gzip), as reported. The phone and the reduced-motion desktop never request `Stage-*.js`, the motion desktop does, and a client-side return from a case to `/` loads it and reaches "on" with the dock at 558×723. `motionQuery` is still one copy, now in `src/stage/query.ts`. The P7-fix-e first paint is unchanged: at 900 ms with the module delayed, the dock is 558×723 at (441, 114), not pixelated, and it does not move at "on". The parked-cursor capture moved into `router.tsx` and is released at `load` or when the engine takes it.
- (6) Check: accepted. It finds the stage chunk by the module only it contains (`src/stage/engine/mesh.ts`), so a static import moves the mesh into the entry, and the phone and reduced-motion visits then request it and fail.
- (7) The C2 block in PRD-v3 §10: accepted. The C block is kept.
- Carry-over, in C2-fix (it predates C2): **case pages hide their text until the script runs.** In `src/index.css`, `.mask-rise > span` starts at `translateY(105%)` and the `.rise` items are hidden, until `CasePage` adds `.is-in`. Only `(scripting: none)` and reduced motion show them at rest. With the module delayed 5 s at 390×844, `/work/midi-composer` and `/work/th-intensity` show the eyebrow and the cover but not the title, the question, the stack or the whole case body. `/`, `/cv` and the 404 hide nothing. The module is `fetchpriority="low"`, so on a slow phone this is what the MS/PhD reader sees first. It breaks the AGENTS.md rule that text is always readable.

**Review of C2-fix (`7355e3d` – `e61168d`, 5 Dec 2026): done.** Fresh install: `npm ci` and `npm run verify` pass (318 checks, 381 s). GitHub checks are red on `a619945` and green on `e61168d`. The shelf sampler stopped on the inert dive preview on GitHub's slow renderer, and `e61168d` follows the real destination title instead. The 1.5 s direct-visit window and the three-transform rule are unchanged, so the check was not weakened. All three commits carry the noreply author and have message bodies that say what and why.
- (1) Visible until the script can animate it: accepted. The hidden starting state now lives only in `@starting-style` under `.page.is-in`. `CasePage` adds `.is-in` only when a case mounts on the client, so a direct visit hydrates the prerendered article and never runs the entrance. Two files outside the owned list changed, and both were needed. `src/main.tsx` used `createRoot` on case pages, which threw away the prerendered article and remounted it: that was a visible → hidden step of its own. `src/components/SignalReadout.tsx` faded its three readings in on every mount; it now does so only on a client mount. Measured by Claude: with `/assets/*.js` delayed 5 s at 390×844, `/work/midi-composer` and `/work/th-intensity` show the title, question and stack at 1.5 s, with transform `none` and opacity 1. Opening the next case by client-side navigation still plays the rise at 1440, 1024 and 390 (mid-flight `translateY` 54–96 px, ending at `none`), and with reduced motion it does not play. No console errors and no hydration warnings.
- (2) Checks: accepted. `scripts/verify-case.mjs` covers every case at 390 and 1440 before JavaScript, samples the direct-visit title every frame, and checks the shelf rise. Mutation test by Claude: with `src/index.css` put back to `2f24fe7`, it fails at `390 /work/midi-composer before JavaScript`.
- Seen in passing, not a defect of this phase: the Syllabus cover at 1440 shows "bus parser" cut at the left edge of its pill. It looks the same on a direct visit, so it belongs to the cover art from P11a. Note it for C or P8.

**Review of P12a (`f7fba04` – `3e627e0`, 5 Dec 2026): done with carry-over.** All seven commits carry the noreply author and have message bodies that say what and why. They touch only the files the phase owns: `src/prerender.tsx` holds the pre-paint script, and the one change to `verify-landing.mjs` adds a Character step to the Measure pin check without changing its assertions. The manifest gains `either` and `ember-tide`. No prompt text or template code is in the tree. GitHub is green on `3e627e0`. **The gate is not stable:** on a clean install `npm run verify` failed (292 passes, then `verify-character`), and `verify-character` alone then passed, passed, failed. Both failures were "Character file requested twice: poster-540.webp" at 1024×768 DPR 2.
- (0) The clip: as Claude measured it (808×1108, 24 fps, 5.04 s, AAC, watermark lower right, dark red backdrop). The chroma matte's lowest consecutive head-and-shoulder IoU is reported as 99.37% at the sampled rate. Accepted.
- (1) `scripts/character.mjs`: accepted. Measured by Claude: all five files are lossless with binary alpha, and 0 opaque pixels are off-ink. Sun is 0.10–0.16% of figure pixels. 65,645 bytes in all. The idle is 61 frames at 12 fps ping-ponged into a 10 s loop with no seam. The idle frames read well, and the posters are printed from frame 0 (head turned, like the Specimen at rest).
- (2) One print engine: accepted in structure: the same context, rAF loop and composite pass, a lazy atlas, wake and ring on both, lamp and band on the Specimen only, and the readout "Character · idle". **Not accepted in print quality:** the atlas is printed for the 1440×900 dock, and every smaller dock decimates it. At 1024×768 the Arrive face breaks into hard paper stripes, and in the Experience plate and the Aside dock the face cannot be read. Carried into P12a-fix item 2.
- (3) The switch: accepted. Two buttons with `aria-pressed`, keyboard operable, focus outline visible, 26 px tall targets, lime only on the active state (paper while the header is over Measure), in the phone menu, hidden without scripting. A reload with Character saved shows the Character poster at 900 ms with the module delayed 2 s, with no Specimen flash. **But every switch re-requests the poster** (33 fetches in 41 switches at 1024 DPR 2 under `vite preview`), which is what makes the gate flaky. Carried into P12a-fix item 1.
- (4) Where each model shows: Measure is always the Specimen, and the print returns to the Character above it, at 1440 and 1024. Accepted. The still layout shows the chosen poster 1:1 and pixelated at 390, 375 and 1440 reduced, with the new alt "Pixel-printed cartoon portrait of Zhuoxi Chen" after hydration. Accepted, except that it also fetches `poster-540.webp` (P12a-fix item 1). **At 1440×900 the Character covers copy in the Aside dock** (the end of "Holdout and validation scores answer different" and the "mini-rag" link), which the Specimen leaves clear. Carried into P12a-fix item 3.
- (5) The P7-fix-e notes: accepted. The prerendered readout is "Heading 036° · at rest", and the reveal starts in the poster's box and eases to the live framing.
- (6) Checks: accepted except for the flaky request check. They cover purity, 4 px runs, the first painted dock, the Measure hand-off, lazy requests and native still posters.
- **Correction (6 Dec 2026).** The text overlap at about 70% of the page is not in the Aside dock and not the Character's alone. It is the travel from the shelf's sheet stamp to the Experience plate, and the Specimen covers the same copy. This review checked docks at rest only. A sweep by Claude on `3e627e0` at 1% scroll steps found three places where the Specimen covers painted copy, all between rooms: shelf stamp → Experience plate (69–70% at 1440×900, 67–68% at 1024×768: the last sheet's metric, the "Also" row with `mini-rag ↗`, and "Reading the evidence"); Experience plate → Education seal (83–85% and 83–84%: the plate caption "PLATE 07 / 07 — UC San Diego Mentor Collective"); and Education → Aside (91% at 1024×768: "IBM · Deep Learning & Neural Networks with Keras"). This predates P12a. It is fixed in P12a-fix item 3R.
- For the owner: with the Character showing, the caption still says "Fig. 1 — Zhuoxi Chen, head study · HALFTONE PRINT · FINAL BUST", because you decided that copy never changes between the two models. If you want a Character caption, say so and it goes into P12b.

**Review of P12a-fix (`2a59b86` – `4262554`, pushed 6 Dec 2026; reviewed 7 Dec): done with carry-over.** All four commits carry the noreply author and say what and why. They touch only the phase's files. **GitHub is red on `4262554`.** The first run failed `verify-landing` at two timing checks ("untouched yaw at +2s and +6s" and "12-move wake") with a median frame of 411 ms, against 178–285 ms on the last green runs. A re-run passed both but timed out waiting for the live shelf. Locally, `verify-landing` timed out at the same place twice in a row. `verify-character` and `verify-case` pass; `verify-rooms` passes its clearance sweeps.
- **Regression (3R, `3d7d3ff`): a deep entry drops the whole landing to the still layout.** At 1440×900 with motion allowed, opening `/#specimens` fell back to the still layout 8 times in 8, and scrolling to the shelf before the page settled did so 6 times in 8. `3e627e0`, `2a59b86` and `b40a6e7` never did (0 of 8, 0 of 4, 0 of 4); `3d7d3ff` did (4 of 4 and 2 of 4). Only entries that land on the shelf do it: `/#proof`, `/#experience`, `/#education`, `/#aside` and `/#contact` stayed live (3 of 3 each). The draw throws "Incomplete stage framebuffer" from the print's `size()` (`src/stage/engine/gl.ts`), and `try { draw(time); } catch { stop(); }` in `src/stage/Stage.ts` turns that one exception into the still layout for the rest of the visit. The pins then log 30 "attribute d/cx/cy: Expected number, NaN" errors. A shared link to `#specimens` would show every visitor the still site. This is what times out `shelfTitles` in `verify-landing`.
- **Fragile timing checks (older than this phase).** The wake decays by elapsed time (`2**(-dt/halfLife)` in `src/stage/engine/trail.ts`), but "12-move wake" reads `wakeMax` from the last drawn frame, which can be 400 ms stale on a slow runner (healed 0.059 against ≤ 0.05). "Untouched yaw" takes its 2 s sample at the first frame after 2 s (2.37 s on GitHub) and then asks for a fixed rise of 0.02 between the two samples. The last green run passed it by 0.001. Both checks must read what they claim to measure; the thresholds stay.
- (1) Requests: accepted in the motion layout. **Not accepted in the still layout:** with the Character saved, the hidden Specimen `<img>` is `display:none` but its `<picture data-portrait="specimen">` stays laid out at the full poster height. The Character lands below it, over the proof list: at 390×844 the mount is at y 333, the Character at y 683 and the proof list at y 755; at 1440×900 reduced, the Character is at y 841 and the proof list at y 913. `3e627e0` put the Character at the mount's own y. The clearance check sweeps only the motion layout, so it missed this.
- (2) Print at the shown grid: accepted for Arrive, the plate and the Aside dock. The 1024×768 Experience plate reads as a pixel face. `idle.webp` grew from 59,708 to 761,548 bytes (tone and alpha instead of inks). That is within the 1.5 MB Character budget and is fetched only when the Character is chosen. Accepted. **Not accepted at the two smallest marks:** at 4 CSS px cells, the 44×57 sheet stamp is 11 cells wide and the 96 px Education seal is 24, and both show a blob where the Specimen shows a face. The seal also shows the whole figure, not the head box.
- (3R) Copy clear of the figure: accepted. The figure no longer flies between rooms. Claude's sweep of the motion layout at 1% steps, both models, at 1440×900 and 1024×768, finds no copy under the figure (its only hits were the dial readout changing value mid-measure, and the Character inside its own stamp dock). Codex's sweep: 3,972 settled positions at three sizes, and it fails on `3e627e0` at all three handoffs.
- (4) Checks: accepted, except that the clearance sweep must also cover the still layout (P12a-fix-b item 3). **It is also too slow for the gate:** `verify-rooms` took 2,761 s here (with other browsers running), because the sweep waits a fixed 1.2 s at each of about 3,990 stops, three at a time. That wait was Claude's wording in the resume brief. GitHub has not reached `verify-rooms` yet, because `verify-landing` fails first. P12a-fix-b item 5 keeps the coverage and waits only until the dock has settled.

**Review of P12a-fix-b (`324a647` – `87b18f7`, pushed 7 Dec 2026; reviewed 8 Dec on `f0a4c04`): done.** Nine commits, all with the noreply author, each saying what and why, touching only the phase's files. **GitHub is green** on `87b18f7` and on the docs commit `f0a4c04` (the red run on `a1936eb` was fixed by `462887f` and `87b18f7`). Fresh clone: `npm ci` and `npm run verify` pass, 416 checks in 1,161 s run on one machine while Claude's browser pass ran beside it.
- (1) Deep entry keeps the stage: accepted. At 1440×900 with motion, `/#specimens` opened directly ended at `data-stage="on"` 3 of 3 times with the Specimen and 2 of 2 with the Character, and scrolling to the shelf straight after load stayed live; no console errors, no NaN from the pins. (A first try in a hidden browser pane sat at `loading` for over 4 s, because a background page draws at about 600 ms a frame; shown, it settled within 5 s. Not a defect.) The gate's own 10-visit deep-entry runs pass at both sizes.
- (2) Fresh frames: accepted. `untouched yaw` sampled at 2,100 ms and 6,116 ms of elapsed time; `12-move wake` and the breath check pass locally and on GitHub.
- (3) The Character's still layout: accepted. With reduced motion, the hidden Specimen `<picture>` and `<img>` are 0×0, and the Character sits exactly in the mount box: y 333 at 390×844 (was 683) and y 421 at 1440×900 (was 841). It no longer touches the proof list.
- (4) The stamp and the seal: accepted. Both print with 2 CSS px cells and frame the head and shoulders; the stamp reads as a pixel face at 1440 and 1024, and the seal reads as a head once settled. **Note carried into P12b:** after a jump scroll to Education with the Character, the seal was still a sparse scatter of cells 2.5 s later at both sizes and had resolved by 10 s. Measure the seal's settle time after a jump (both models) and fix it if it is over 1.2 s, since that is also the clearance sweep's cap.
- (5) Gate time: accepted. Six clearance shards on separate runners; the slowest job (landing) took 468 s and the whole run about 8 minutes, inside the 15-minute target.
- (6) Checks: accepted.

**Review of P12b (`308b25c` – `e070c44`, pushed 8 Dec 2026; reviewed 12 Dec on DC-Gaming): done with carry-over.** Eight commits, all with the noreply author, one per brief item plus one check fix, touching only the phase's files (`src/stage/engine/layout.ts` and `src/stage/sources.ts` are inside `src/stage/**`). No new dependency and no Scrolltide text in the tree. **GitHub is green on `e070c44`** (13 min 45 s); it was red on `24c0e9c` and `e070c44` fixed it by sampling the lens readout after the parked print settles, with the threshold unchanged. Locally on DC-Gaming, a fresh `npm ci` and `npm run verify` on `e070c44` passed every check it reached (402, no failure) before Claude stopped it in the clearance sweeps; the pre-push gate for this docs commit then ran the full `npm run verify` on the same code. Browser pass by Claude on a local build at 1440×900 and 1024×768 in both models, 390×844 and 1440 with reduced motion in both models, with Playwright and the app's browser pane, and the still layout compared with `340a58a`. No page errors anywhere.
- (1) Dot-matrix name: accepted. Both words paint as paper dots on their canvas at 1440 and 1024, cell 5 CSS px at 1440 (the 4 px floor holds); the spans hide only after the paint. With the pointer parked over "Chen", the lime dots stay within the 6% cap, and the eyebrow turns paper while the name is lit, so the hero keeps its lime budget. Lime dots are also the largest, so they are 14.8% of the lit ink pixels at 1440. That reads as a highlight on one stroke and is fine. The dots near the top left of the "Z" are Newsreader's own serif, not a stray mark.
- (2) Model card: accepted in the motion layout. The four rows come from `content.ts`, are real text before hydration, and the gate's clearance checks pass with the card's new box. **Not accepted in the still layout:** the card is 216 px tall where the definition was 85 px, so everything under it moves down 131 px. At 1440×900 with reduced motion the hero poster box now runs from y 553 to 973, past the 900 px fold (on `340a58a` it was 421 – 841, all in the first screen), and the lede moves from y 1250 to 1382. At 390×844 the poster still fits (465 – 815) but "Zhuoxi" now starts at x 78 instead of the column edge at 22, because `.name-left .name-type { margin-left:auto }` applies in the still layout too.
- (3) Readout and pick: accepted. At rest it reads 1.00 for the shown model in both models. Six presses at 1440 each ran a visible 1.2 s inference with the button disabled, then gave "Kept Specimen" three times, "Picked Character", "Kept Character" and "Picked Specimen", saving `portrait-model` only on a change. On a phone the pick is instant and announced. Small: the Output value wraps after the middle dot at every size ("p(specimen) 1.00 ·" / "p(character) 0.00"), which leaves the dot hanging at the end of a line.
- (4) Lens: accepted in behaviour. In both models the lens shows only the other model inside a paper ring, the readout moves to 0.93 / 0.07 at 1440 and 0.92 / 0.08 at 1024, and the other model is fetched only on the first entry into the dock. **Cost:** `characterShare()` in `src/stage/print.ts` reads back the whole drawing buffer (2138×1350 RGBA, 11.5 MB at 1440×900) every 120 ms and loops over every pixel in JavaScript. With the lens parked on the head, the page read back 160.7 MB in 5 s; with the pointer off the figure, it read back nothing. That stalls the GPU about eight times a second, only to print two decimals. Note for the owner: the first lens on a Specimen visit fetches the Character's `idle.webp` (761,548 bytes); on a Character visit it fetches `bust.bin` (about 1.55 MB). The brief allowed both.
- (5) Ghost: accepted on tones, resolution and the still fallback (16×21, two greens, nearest neighbour, static under reduced motion and on phones). **Not accepted as composed:** it is sized and placed from the dock, not from the live print. At 1440×900 the ghost is 560×735 at (440, 108), so its foot is at y 843 while the print runs to the floor at 900; at 1024×768 its foot is at 715 against 768. The photo's lighter shoulder rows end in a hard horizontal edge across the chest, so in both models the figure appears to stand in front of a pale stepped box. At 1024 single lighter blocks also float alone above the head (around x 408 – 487, y 195 – 245) and look like a rendering fault. At 390 the ghost runs 3 px past the poster box and shows as a pale strip under the printed base. The pass also draws on the GPU and then reads its 16×21 result back with `readPixels` every 180 ms. That is cheap in bytes, but it is one more GPU stall, for 336 values the CPU can compute directly.
- (6) Seal settle time: accepted on the gate's new check (`9f49176`, both models, both sizes, ≤ 1.2 s). Not re-timed by hand.
- (7) Checks: accepted. Each new check names what it measures. None covers the ghost's place against the print, the still layout's fold, or the lens's readback cost. P12b-fix adds those.
- Seen after the review: the pre-push gate for this docs commit failed once at "reload reduced motion" (7520 → 5421) on the same code, then passed 12 of 12 alone. P12b-fix item 6 finds the cause.
- Carry-over: P12b-fix (brief below).

**Review of P12b-fix (`b147328` – `9985b2f`, pushed 12 Dec 2026; reviewed the same day on DC-Gaming): done with carry-over.** Seven commits, all with the noreply author, one per brief item. They touch only the phase's files: the `readout` block of `content.ts`, `landing-reload.ts`, `Stage.ts`, `ghost.ts`, `print.ts`, `stage.css` and `verify-hero.mjs`. No new dependency, no Scrolltide text. **GitHub is green on `9985b2f`** (12 min 28 s, inside the 15 min cap). Claude built locally (`check`, `lint` and `build` pass) and ran a browser pass with Playwright on SwiftShader and on the Intel UHD GPU (ANGLE D3D11), at 1440×900 and 1024×768 in both models, then 1440×900 and 1024×768 with reduced motion and 390×844, each in both models, scrolling the page forward and back. It compared against a build of `564e13b` (the same `src/` as `e070c44`). No page errors anywhere. Codex's phase report was not in front of Claude, so item 3's own frame times and item 6's stated cause are not checked here; Claude's own measurements are below.
- (1) Ghost placement: accepted. In the motion layout at 1440×900 the ghost is 560×735 at (440, 165): its foot is on the floor at 900, its top is above the printed crown (170), and it is centred on the head at x 720. At 1024×768 it is 416×546 at (304, 222), with its foot at 768 and the crown at 251. Both models match. The lighter rows now run down to the floor, so they read as a stepped shadow of the shoulders rather than a box behind the chest. In 25 samples over 5 s, both sizes and both models, there are no lone blocks. In the still layout the ghost's foot sits on the poster's last ink (1440: 814 against an 841 box) and it is centred on the poster. Note: the still layout's `--matte` values in `stage.css` (27/32, 23/26 and 18/20 px per poster width and model) were measured by hand from today's posters. If a poster is re-encoded they must be measured again; the new still-placement check catches a mismatch at 1440, 1024 and 390.
- (2) CPU ghost: accepted. `ghost.ts` has no WebGL left, and it draws only while Arrive is on screen. With the pointer parked off the figure there are 0 `readPixels` calls in 5 s, where `e070c44` made 28.
- (3) Cheaper lens: **cost accepted, but the readout is not correct during dissolves.** On the Intel GPU at 1440×900, with the lens parked for 5 s: `e070c44` had a 16.7 ms median frame and a 33.3 ms 95th percentile, with 65 reads (197 MB). `9985b2f` has a 16.7 ms median and a 16.7 ms 95th percentile, with 37 reads of 64×64 (0.6 MB). Parked values: p(specimen) 0.93–0.94 with the Specimen and p(character) 0.94–0.95 with the Character at 1440; 0.92 and 0.93 at 1024. These are within ±0.02 of `e070c44`. **Not accepted:** with the lens parked on the head, scrolling down 1,400 px and back to the top makes the print dissolve back in, and during that the readout flips to the model that is not shown. With the Character, it writes p(character) 0.00–0.01 for 0.3–0.7 s on the Intel GPU and about 1.8 s on SwiftShader. At the same moments `e070c44` writes 0.97 and then 0.95. Claude's reading of the cause: `blitFramebuffer(…, LINEAR)` from the full buffer to 64×64 takes about four texels from each 22×14 px bin. That is point sampling, not an area average. While the print is a sparse scatter, the taps outside the lens mostly miss ink but the lens interior is dense, so the share inside the lens goes to 1.
- (4) Still layout in the first screen: accepted. The card moved to a right-hand column at (1127, 96), 255×216. With reduced motion the poster box is at y 421–841 at 1440×900 (the same as `340a58a`) and at 334–754 at 1024×768. At 390×844 it is at 465–815. "Zhuoxi" starts at the eyebrow's x at all three sizes (58, 41, 22). The card is the topmost hero block at every size and holds the hero's first focus stop, so the visual order and the DOM order agree.
- (5) Output lines: accepted. It shows two lines in every layout, with no "·", and each value is still one `textContent` write.
- (6) Reduced-motion reload: accepted on evidence. Claude's reload run at 6× CPU throttling passed 20 of 20 on `9985b2f`. It also passed 10 of 10 on `e070c44`, so that harness does not reproduce the original failure. The fix keeps scroll restoration manual for one task after `pageshow`, which fits the symptom (the browser applying its own offset late).
- (7) Checks: accepted. Each new check names what it measures. The readback check counts the calls and their sizes, but nothing checks the readout while the print changes. P12b-fix-b adds that.
- Carry-over: P12b-fix-b (brief below).
- Added after Codex's P12b-fix report reached Claude: in headed Chrome 158 on the Intel UHD GPU (driver 32.0.101.5763, ANGLE D3D11), 10 s at 1440×900, a parked lens adds 0.0 ms to the median frame in both models, and the Specimen's 95th percentile drops from 20.8 to 8.5 ms. Item 6's cause: Chrome applied its own saved offset after the `pageshow` handlers had switched restoration back to automatic, so the page jumped from 7520 to 5840 with its height unchanged, and the React restore usually corrected it. At 6× CPU throttling that jump happened in 20 of 20 runs before the fix and 0 of 20 after. Item 6 is accepted on that cause.

**Review of P12b-fix-b (`4c18efa` – `e4b4ab4`, pushed 12 Dec 2026; reviewed the same day on DC-Gaming): done.** Two commits, both with the noreply author, one per item. They touch only `src/stage/print.ts` and `scripts/verify-hero.mjs`; `Stage.ts` did not need to change. No new dependency. **GitHub is green on `e4b4ab4`** (14 min 4 s, inside the 15 min cap). Claude built locally (`check`, `lint` and `build` pass) and reran its P12b-fix tests on the Intel UHD GPU (ANGLE D3D11) and on SwiftShader, at 1440×900 and 1024×768 in both models. No page errors. Codex's P12b-fix-b report was not in front of Claude.
- (1) Area average: accepted. A box-filter pass copies the composite into a texture and averages every drawing-buffer pixel of each of the 64×64 bins, with the lens circle tested per pixel. It keeps two bytes per mean for sparse ink and reads back 64×64 asynchronously, as before. With the lens parked: p(specimen) 0.93–0.94 at 1440 and 0.92 at 1024; p(character) 0.95 at 1440 and 0.93 at 1024. These are the same as `e070c44`. **Scroll return** (lens parked, 1,400 px down and back): the readout no longer names the hidden model. With the Character on the GPU it writes 0.00 only at 48 ms, while the Specimen is still the printed model at the handoff, then 0.99, 0.97, 0.94 and 0.95 by 611 ms. Without a GPU the shown model's value stays at 0.93–1.00 throughout. **Opening reveal** (pointer on the head at load): the shown model's value goes from 1.00 down to its parked value, in both models and on both renderers. **Cost** on the Intel GPU at 1440×900, 5 s: pointer off the figure 16.7 ms median, 16.7 ms 95th percentile, 0 reads; lens parked 16.7 and 16.8 ms, 38 reads of 64×64 (0.6 MB). The rest of the hero is unchanged: the lens looks the same, and the still layout's positions are the same as on `9985b2f`.
- (2) Check: accepted. In `?debug` only, each asynchronous result is compared with a full-buffer share of the frame it was queued on, through the opening reveal and the scroll return, at both sizes and in both models. The check requires ±0.05 against that reference and that the shown model's value never drops below 0.5.

**Review of P12c (`ce3b8b0` – `79085d5`, pushed 12 Dec 2026; reviewed 13 Dec 2026 on DC-Gaming): done with carry-over.** Seven commits, one per item, all with the noreply author. They stay inside the files the brief gave: `src/stage/**`, the `forwardPass` block and `arrival.replayLabel` in `content.ts`, `scripts/verify-pass.mjs` (landing shard), one rule in `template-check.mjs`, and in the other checks only the init script that marks the pass as seen. `HeroSlot.tsx` did not need to change. No new dependency, one WebGL context, one loop. **GitHub is green on `79085d5`** (14 min 14 s). Claude built locally and tested it on the Intel UHD GPU (ANGLE D3D11) at 1440×900 and 1024×768 in both models, frozen at twelve times and live. No page errors. Codex's P12c report was not in front of Claude.
- (1) Timeline, trigger, Skip and Replay: accepted. Live, the pass starts 320–475 ms after navigation and lasts 2,628 ms (Specimen) and 2,279 ms (Character) by wall clock. The status line reads Input, Conv 1–3, Flatten, Output · Character, then Output · Specimen for Specimen visitors. A reload in the same tab does not play it. Skip, Escape, a wheel tick, a click on the figure and the header switch each reach rest 74–99 ms later, with the flag still "seen" and the switch, scroll and lens then working as usual. Replay plays the pass again; its label returns to "Replay the opening".
- (2) Input and rush: accepted. 336 solid blocks, NEAREST and `texelFetch` only, in the four inks. They lift off and leave by 0.80 s. The keep rectangles hold them off every counted text box at both sizes, including the half-screen blocks at 0.7 s.
- (3) Feature maps and flatten: accepted. Three real 3×3 convolutions of `character/poster-540.webp` (64×84, 32×42 and 16×21 cells), with a horizontal edge, a vertical edge and a centre-surround kernel, each written in `features.ts` with its name. The gate compares them with a CPU computation to within 1/255. Conv 3 has exactly 336 cells, as many as the ghost, so the flatten column has one cell per input block. Owner's call, not a defect: at about 1.5 px a cell, the finished column reads as a hairline.
- (4) Output: accepted. The column opens onto the Character's rest cells; for Specimen visitors the switch dissolve then lands on today's rest frame. The readout holds its starting value until 1.85 s, reads p(character) 1.00 while the cartoon is printed, then moves to p(specimen) 1.00, and always sums to 1.00. The canvas is never blank at the handoff to rest.
- (5) Assets and frame budget: accepted. A Specimen first load fetches `poster-540.webp` once, after `bust.bin`. A Character first load fetches exactly what a load without the pass fetches. On the Intel UHD GPU every pass frame has a median of 16.7 ms and a 95th percentile of 16.7–16.8 ms; the worst single frame is 33.4 ms (Character, once).
- (6) Fallbacks: accepted. At 390×844, with reduced motion, at 540 px tall, on `/#specimens`, on a reload at Experience and on Back from a case page, no pass plays, no flag is written and `poster-540.webp` is not fetched.
- (7) Checks: accepted. `verify-pass.mjs` covers every check the brief lists.
- The dock is empty for about 30 ms at 0.78–0.80 s, between the last block leaving and Conv 1 arriving. The brief timed it that way; it is accepted.
- Carry-over: the landing shard is the gate's bottleneck. On GitHub it took 13 min 58 s on `79085d5`, but 14 min 45 s and 17 min 54 s on the two docs-only pushes before P12c, with the same code. The next phase moves `verify-pass` (or `verify-hero`) into its own shard so the gate stays under 15 minutes.

## P12c — The forward pass

The landing's opening becomes one pass through a small convolutional network, as decision 5 of "P12 — One person, two models" asks: the ghost goes in, its pixels rush at the viewer, three feature maps of the cartoon recede, they flatten into one column, and the column becomes the pixel cartoon and then the dithered bust. This brief quotes no licensed numbers. The builder reads the Scrolltide prompts through its own MCP and writes its own code. Claude's design decisions (12 Dec 2026) are marked; the owner can overrule any of them before or after the build.

```text
You are the builder. Phase: P12c — the forward pass.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h instead. Never use a pre-P12-H clone: `git cat-file -t ac78d13` must fail.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Brief P12c: the forward pass")
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then, in docs/UPGRADE-PLAN.md, "P12 — One person, two models" (decisions 1, 2 and 5), the P12b brief, and the reviews of P12b, P12b-fix and P12b-fix-b.
- Read these Scrolltide prompts in full through the Scrolltide MCP (or from vendor/scrolltide/ after `npm run scrolltide:sync` if the MCP is not available to you): valente (points that assemble into a portrait), handfast (halftone dots that dissolve and pour), mull (one set of dots morphing between shapes). Take the mechanisms and their numbers. Write our own code. Never paste prompt text or template code into a tracked file.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name. You may push after each item if the gate passes; Claude reviews the phase once item 7 is pushed.

Files you own: src/stage/** (new: src/stage/pass.ts for the timeline, and the passes it needs in src/stage/engine/); src/components/HeroSlot.tsx (the status line and the Replay/Skip button only); a new forwardPass block and the arrival.replayLabel string in src/content.ts; the status-line rules in src/stage/stage.css; a new scripts/verify-pass.mjs, run by scripts/verify.mjs in the "landing" shard; one new rule in scripts/template-check.mjs (item 7); and, in the other check scripts, only the one-line init script that marks the pass as seen (item 7). Touch nothing else. If something else must change, stop and ask.

HOLDS (do not change): everything P12b, P12b-fix and P12b-fix-b hold and accepted; the four inks and the palette; the portrait alt text; "Measure always uses the Specimen"; the header switch and the saved choice in localStorage "portrait-model"; one WebGL context on the landing; one requestAnimationFrame loop; no new dependencies; per-frame work writes canvas, uniforms or styles, never React state; at most four lime elements per viewport; the still-layout rules in AGENTS.md §3; the ghost photo rule (item 2); every existing check, except the one change item 7 allows.

THE PASS IN ONE PARAGRAPH (Claude's decision; the owner's decision 5 sets the order)
About 2.6 s, once per visit, on the landing's first full load in the motion layout. It replaces today's poster-to-print reveal and the intro scan band on that load, and nothing else. The copy, the header, the CV link and the model card are on screen and usable from the first frame and never move; the pass draws only in the existing print canvas, under the copy, through the same text clearances the print uses. The status line under the dial names each beat as it plays. The pass ends on the visitor's chosen model at its rest place, exactly the frame today's reveal ends on. It never plays on phones, with reduced motion, in the still layout, on a deep entry or a restored scroll position, or after the visitor has seen it once in this tab.

DO (one commit per item, in this order)

1. Timeline, trigger, Skip and Replay.
   - src/stage/pass.ts owns a timeline on wall-clock time (performance.now), not on frame count: on a slow renderer it drops frames and still ends on time. Beats, in seconds from the start (Claude's decision):
       0.00–0.30  input      the ghost lights up in place
       0.30–0.80  rush       its pixels lift off and fly at the viewer
       0.80–1.50  conv       three feature maps appear in turn and recede
       1.50–1.85  flatten    the last map collapses into one column of cells
       1.85–2.25  output     the column opens into the pixel cartoon at its rest place
       2.25–2.60  output     the cartoon dissolves into the dithered bust (Specimen visitors only)
     A Character visitor's pass ends at 2.25 s, on the live Character print.
   - It plays only if all of these hold: the motion layout (src/stage/query.ts motionQuery), WebGL ready, a full page load (not a client-side return and not a resumed stage), the page at the top with no hash and no restored scroll position, the document visible, and sessionStorage "forward-pass" unset. Write sessionStorage "forward-pass" = "seen" when the pass starts. If the stage is not ready to start within 3 s of navigation start, or a pass program has not finished compiling (use KHR_parallel_shader_compile where present; never block on a compile), do not play it, do not mark it seen, and run today's reveal instead.
   - Never blocks anything: no scroll lock, no pointer-events on overlays, no focus moves, no inert. Every link and button in the header and the hero is hit-testable and works at every moment of the pass.
   - Skip: while the pass plays, the existing Replay button reads "Skip" (aria-label "Skip the opening"). Pressing it, pressing Escape, any wheel or scroll, a pointerdown on the figure, the header switch or the pick all end the pass: within 200 ms the print reaches the rest frame through a short dissolve, with no flash of the poster. The control those inputs belong to then works as usual: the switch switches, the pick picks, the scroll scrolls.
   - Replay: after the pass, or on any later load, the button reads "Replay" again. In the motion layout it now plays the forward pass (any time, ignoring sessionStorage). Its aria-label becomes "Replay the opening".
   - The status line ([data-heading]) shows the beat while the pass plays, then returns to today's heading text. It is not a live region; nothing is announced.
   - New copy, all in a forwardPass block in content.ts (Claude's decision): skip "Skip", skipLabel "Skip the opening", input "Input · 16×21", conv (n) "Conv " + n + " · 3×3", flatten "Flatten", output (model) "Output · " + models[model]. arrival.replayLabel becomes "Replay the opening". No other new copy. If you need any, stop and ask.
   - ?debug hooks: ?debug&pass plays the pass on load whatever sessionStorage says; ?debug&pass=<seconds> freezes it at that time (for screenshot oracles); window.__stage.pass() returns {time, beat, skipped, done}. No hooks outside ?debug.

2. Input and rush: the ghost leaves as particles (valente mechanism, run outward).
   - Photo rule (AGENTS.md §3; Claude's decision on how it applies): the input is public/media/ghost.png as a 16×21 texture with NEAREST filtering, read with texelFetch only. One particle per source pixel: 336 particles, each a solid square block with one ink. Each block's ink is the source gray quantised to the four inks. Nothing in the pass ever shows the photo at more than 16×21 or with any in-between tone, and nothing samples it with filtering.
   - 0.00–0.30: the ghost layer (today's two-green blocks behind the figure, in place) takes the four inks, block by block, in a quick sweep. The poster fades out under it over the same 0.3 s.
   - 0.30–0.80: the blocks lift off the plane and fly toward the camera with perspective (they grow as they come), with a small radial spread and a stagger by distance from the face centre. Each block leaves the frame or passes the near plane by 0.80; none is left on screen. No motion blur, no glow, no lime.
   - Text clearance: the print's existing keep rectangles mask the particles, so no ink ever sits under a counted text box.

3. Feature maps and flatten: real convolutions of the cartoon.
   - The maps are honest (Claude's decision, so the "Conv" labels are true): the source is one still of the Character, character/poster-540.webp, drawn into a texture. Conv 1 is a 3×3 kernel over the cartoon's luminance, followed by ReLU; conv 2 is 2×2 max-pool, then a second 3×3 kernel and ReLU; conv 3 is the same again. Pick three fixed kernels (for example a horizontal edge, a vertical edge and a centre-surround); write them in the code, with a comment naming each. Compute them on the GPU, once per pass, into three small targets (about 64, 32 and 16 cells across).
   - Each map is drawn as a flat plane printed in the print's own cells and inks (activation → the four-ink ordered dither), centred on the figure's axis at the head's size. Conv 1 appears at 0.80, conv 2 at 1.00, conv 3 at 1.20. Each new map comes in at the front; the earlier ones recede (smaller, higher, a slight tilt, and stepping down to the two deeper inks), like looking down the network.
   - 1.50–1.85 flatten (mull mechanism: the same cells, a new shape): the conv 3 cells slide, in raster order, into one vertical column on the figure's axis. Conv 1 and conv 2 fade out as it happens.

4. Output: the cartoon, then the bust.
   - 1.85–2.25: the column's cells fly out to the Character print's cells at its rest place, using the Character quantiser and palette, so the last frame of this beat is the Character's rest frame. Specimen visitors see it printed from poster-540.webp. Character visitors see their live Character print, and the idle loop starts from there.
   - 2.25–2.60 (Specimen visitors only): the cartoon dissolves into the bust through the path the header switch already uses, ending on today's rest frame, head pose and light.
   - The readout keeps its meaning (the share of the printed figure in each model): during input, rush, conv and flatten, neither model is printed, so it holds its starting value; while the cartoon is printed it reads p(character) 1.00; through the dissolve it moves to p(specimen) 1.00. Same write path, at most 10 writes a second.
   - Nothing about the rest state changes: the head follows the pointer, the lens, the wake and the click ring all work as today once the pass ends or is skipped.

5. Assets and first paint.
   - A Specimen visitor's first load may now also fetch character/poster-540.webp (2.7 KB), once, after the chosen model's own files, and only when the pass will play. This replaces, for that one file, the P12a-fix rule that a page load fetches only the chosen model (Claude's decision). Nothing else new is fetched: no idle sheet, no turn sheet, no other model's mesh.
   - The poster still paints first, exactly as today (P7-fix-e). The pass starts from the poster frame, never from an empty dock.
   - Frame budget: on a hardware GPU at 1440×900, every frame of the pass has a median of at most 16.7 ms and a 95th percentile of at most 25 ms. Report both, with the GPU named, along with the time from navigation start to the pass's first frame.

6. Fallbacks.
   - Reduced motion, viewports under 900 px or under 560 px tall, the still layout, no WebGL, touch-only phones: no pass, and nothing fetched for it. The still layout is unchanged.
   - Deep entry (/#specimens, /#education, …), a reload part-way down the page, a back/forward return and a client-side return from a case page: no pass, no flag written; the landing restores exactly as today.
   - A lost WebGL context mid-pass: the stage's existing recovery runs and the pass is treated as skipped.
   - With JavaScript off the page is today's.

7. Checks. All existing checks stay green. The one allowed change to existing checks (say why in the commit): every page an existing check opens on the landing gets an init script that sets sessionStorage "forward-pass" = "seen", so those checks keep testing today's reveal and rest state. Add scripts/verify-pass.mjs (landing shard), and show that each check fails when its fix is undone (say how):
   - once: at 1440×900 and 1024×768, both models, a fresh context plays the pass; window.__stage.pass() runs through the beats in order (Character: without the last); it ends within 2.75 s of starting by wall clock, also on SwiftShader; sessionStorage is "seen"; a reload in the same context does not play it.
   - never: 390×844, 1440 with reduced motion, /#specimens, a reload at the Experience position, a return from /work/<slug> by the Back button: no pass, no flag, and no request for character/poster-540.webp.
   - usable: at 0.5 s and 1.5 s into the pass, the header links, the CV link, the pick button and the Skip button are each the element at their own centre (elementFromPoint), and clicking the CV link navigates to /cv at once.
   - skip: Skip, Escape and one wheel tick each reach the rest frame within 200 ms (the print equals a rest-frame reference within the tolerance the existing pose checks use), the flag stays "seen", and Replay plays the pass again.
   - clearance: at ten times through the pass, no ink under any counted text box (reuse the existing clearance sampler).
   - photo: frozen at 0.2 s and 0.5 s, every drawn input block is a single ink from the four, and the number of particles is 336. A code check in scripts/template-check.mjs: ghost.png is only ever sampled with texelFetch.
   - honest maps: in ?debug, the three activation maps read back match a CPU computation of the documented kernels on poster-540.webp to within 1/255.
   - output: the last frame of the output beat equals the Character's rest frame; the Specimen's pass ends on today's rest frame; the readout follows item 4 and always sums to 1.00.
   - fetch: a Specimen first load requests character/poster-540.webp exactly once; a Character first load requests nothing new.
   - lime: at most four lime elements per viewport at ten times through the pass.
   - still one WebGL context and one requestAnimationFrame loop.
   - the gate still finishes within 15 minutes on GitHub.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push.
- Browser pass at 1440×900 and 1024×768 in both models: the whole pass (a frame per beat), a skip by each input, a Replay, and the rest frame after; then 390×844 and 1440 with reduced motion in both models (no pass). Scroll the whole page forward and back after the pass. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4), including the change to existing checks.
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the frame times from item 5 (with the GPU named), the time to the first frame of the pass, the three kernels you chose, and any copy you needed that is not in this brief (do not invent it: stop and ask).
```

## P12b-fix-b — The lens readout through dissolves

This brief quotes no licensed numbers.

```text
You are the builder. Phase: P12b-fix-b — the lens readout through dissolves.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h instead. Never use a pre-P12-H clone: `git cat-file -t ac78d13` must fail.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Review P12b-fix and brief P12b-fix-b")
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then "Review of P12b-fix" in docs/UPGRADE-PLAN.md. No Scrolltide prompt is needed.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name.

Files you own: the lens share in src/stage/print.ts (characterShare, its targets and buffers); src/stage/Stage.ts, only to keep the loop running while a read is pending; the ?debug hooks that expose the share; scripts/verify-hero.mjs. Touch nothing else. If something else must change, stop and ask.

HOLDS (do not change): everything P12b-fix holds and accepted; the readout's meaning (the share of printed figure cells inside the lens that show the other model), two decimals summing to 1.00, at most 10 writes a second; no readback larger than 64×64 outside ?debug, and no CPU stall waiting for one; 0 readbacks with the pointer off the figure; the lens's look, size, spring and lazy fetch; every existing check.

CONTEXT (measured by Claude on 9985b2f; see "Review of P12b-fix")
- With the lens parked on the head, scroll down 1,400 px and back to the top. While the print dissolves back in, the readout flips to the model that is not shown. Character: p(character) 0.00–0.01 for 0.3–0.7 s (Intel UHD, D3D11) and about 1.8 s (SwiftShader). e070c44, which read the full buffer, writes 0.97 then 0.95 at the same moments.
- Likely cause: blitFramebuffer(LINEAR) from the full buffer to 64×64 takes about four texels per 22×14 px bin. It point-samples. A sparse print outside the lens is mostly missed, while the lens interior is dense.

DO (one commit per item)

1. Make the reduction an area average.
   - Every one of the (at most) 64×64 bins must hold the mean ink alpha of all the drawing-buffer pixels it covers. Use, for example, a box-filter pass, successive halving passes, or a texture copy with generateMipmap. Your choice; say which in the commit, and why it is cheap.
   - Keep the readback asynchronous (PIXEL_PACK_BUFFER and a fence, as now). If the stage would stop its loop while a read is pending, keep it running until the read lands, or drop the read and measure on the next frame, so the shown value never stays stale while the print is still.
   - Parked values stay within ±0.02 of e070c44's (0.93/0.07 Specimen at 1440, 0.92/0.08 at 1024).
   - Cost: with the lens parked at 1440×900 on a hardware GPU (name it), the median frame time is no more than 1 ms above the pointer-off-figure median. Report both.

2. Check. Add to verify-hero, and show that it fails on 9985b2f (say how):
   - In ?debug, expose a full-buffer reference share computed the old way (debug only, never in a normal load) for the same frame as each new measurement.
   - At 1440×900 and 1024×768, both models: park the lens on the head, scroll down 1,400 px and back to the top, and record every measurement over the next 2.5 s. Every value is within ±0.05 of the reference for its frame, and the shown model's probability never drops below 0.5.
   - The same rule holds through the opening reveal, with the pointer already on the head at load.
   - The existing readback check still passes.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push.
- Browser pass at 1440×900 and 1024×768, both models: the lens parked through a scroll down and back, and through the opening reveal. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus the frame times from item 1 (with the GPU named), and the before and after from item 2.
```

## P12b-fix — The ghost as a layer, the still hero in the first screen, a cheaper lens

This brief quotes no licensed numbers. Claude's design decisions (12 Dec 2026) are marked; the owner can overrule any of them.

```text
You are the builder. Phase: P12b-fix — the ghost as a layer, the still hero in the first screen, a cheaper lens.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h instead. Never use a pre-P12-H clone: `git cat-file -t ac78d13` must fail.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Review P12b and brief P12b-fix")
- Run: npm ci
- No media changes in this phase, so npm run materials:sync is not needed.
- Read AGENTS.md first; it wins over this prompt. Then the P12b brief and "Review of P12b" in docs/UPGRADE-PLAN.md. No Scrolltide prompt is needed. If you reopen dither-ripple or lantern for reference, take mechanisms only and never paste their text or code.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name.

Files you own: src/stage/engine/ghost.ts and its hook-up in src/stage/print.ts and src/stage/Stage.ts; the lens share in src/stage/print.ts (characterShare) and its caller; the ghost markup in src/components/HeroSlot.tsx; the hero, model-card, name and ghost rules in src/stage/stage.css and src/index.css; src/components/DotWord.tsx (layout only, not the lighting); the readout block of src/content.ts; scripts/verify-hero.mjs; for item 6 only, src/lib/landing-reload.ts and the restore path it drives. Touch nothing else. If something else must change, stop and ask.

HOLDS (do not change): everything P12b's HOLDS list names; the name lighting and its 6% lime cap; the pick's behaviour and strings; the lens's look, size, spring and lazy fetch; the ghost's 16×21 resolution, nearest-neighbour blocks, two tones (#175236 and #1f5c3e) and slow waves; the motion layout's card position; every existing check, unchanged unless an item below says otherwise (and then say why in the commit).

CONTEXT (measured by Claude on e070c44; see "Review of P12b")
- Ghost, motion layout: sized and placed from the Arrive dock. 1440×900: 560×735 at (440,108), foot at y 843 while the print reaches the floor at 900. 1024×768: foot at 715 against 768. The lighter shoulder rows end in a hard horizontal edge across the chest, so the figure seems to stand in front of a pale stepped box (both models). At 1024, single lighter blocks float alone above the head.
- Ghost, still layout: at 390×844 it overhangs the poster box by 3 px and shows a pale strip under the printed base.
- Ghost cost: drawn by a WebGL pass and read back with readPixels (16×21) every 180 ms.
- Lens cost: characterShare() reads back the whole drawing buffer (11.5 MB at 1440×900) every 120 ms and loops over it in JavaScript: 160.7 MB read back in 5 s with the lens parked on the head.
- Still layout: the model card is 216 px tall where the definition was 85 px. At 1440×900 with reduced motion the hero poster box is at y 553–973, past the fold (340a58a: 421–841). At 390×844, .name-left .name-type { margin-left:auto } moves "Zhuoxi" from the column edge (x 22) to x 78.
- Output row: wraps after the middle dot at every size, leaving "·" at the end of a line.

DO (one commit per item, in this order)

1. The ghost stands behind the print, not behind the dock. (Claude's decision.)
   - Motion layout: place it from the live print's framing, the same numbers heroLayout gives the print. Its bottom row sits on the viewport floor, like the chest. The block size is the smallest whole number of CSS px for which the 21 rows reach from the floor to at least the top of the printed crown, and never less than (dock height / 21). It is centred on the head's x. It follows the layout on resize and stays still as the head turns. Where the reveal starts from the poster's box (P12a), the ghost may start there too and ease to its place with the print.
   - Still layout: its bottom row sits on the poster's printed base (the poster's last opaque row at the shown size, not the box bottom). It is centred on the poster and never wider than the poster box plus one block on each side.
   - No lone blocks: in every frame, every lighter block has at least one lighter neighbour above, below, left or right. Waves and single-block steps may only change blocks next to another lighter block. The photo's own outline at rest is unchanged.
   - Nothing else about the look changes: two tones, nearest neighbour, 16×21, contrast under every text box as in P12b.

2. A cheaper ghost. (Claude's decision; it replaces P12b's "drawn in the stage's WebGL context", which was Claude's wording.)
   - Compute the 336 block tones on the CPU from ghost.png, read once into an ImageData, and write them into the existing 16×21 2D canvas. Keep the same cadence (no more than every 180 ms), driven by the stage's one clock. Remove the ghost's WebGL program, framebuffer, texture and readPixels.
   - No work while the stage is idle, off-screen, or scrolled past Arrive.

3. A cheaper lens readout.
   - The readout's meaning stays as P12b defined it: the share of printed figure cells inside the lens that show the other model. Two decimals, summing to 1.00, written at most 10 times a second.
   - It must not read back the full drawing buffer. Either compute it from data you already have on the CPU (the lens circle against the print's coverage at cell resolution), or read back at most one small low-resolution target, no more than 64×64 texels, no more than 10 times a second. Your choice. Say which in the commit.
   - At the same parked lens position the value stays within ±0.02 of e070c44's.
   - Measure in a normal (headed) Chrome window with hardware WebGL at 1440×900: median and 95th-percentile frame time over 10 s with the pointer parked off the figure, and with the lens parked on the head, before and after. Target: parking the lens adds no more than 1 ms to the median. Report the GPU and driver Chrome used (chrome://gpu).

4. The still layout's hero fits the first screen again.
   - At 1440×900 and 1024×768 with reduced motion, and at 390×844, in both models: the whole hero poster box is inside the first viewport (its bottom ≤ the viewport height), as on 340a58a. The four card rows stay, with their copy unchanged.
   - Desktop still layout (900 px and wider): Claude's suggestion is to put the card in the empty right column above the portrait, so the name and portrait return to their 340a58a positions (±8 px). Any layout that meets the rule above, keeps every text box clear of the poster and keeps contrast is fine.
   - The visual order and the keyboard order agree in the still layout. The motion layout is unchanged.
   - Name alignment: in the still layout, "Zhuoxi" starts at the eyebrow's x at every width (390: x 22 again). The motion layout keeps margin-left:auto.

5. The Output row on two lines.
   - Show "p(specimen) 1.00" and "p(character) 0.00" as two lines in every layout, with no visible separator at a line end. Screen readers still hear both values in one row. Strings stay in the readout block of content.ts; the writes stay textContent, at most 10 a second; the sum rule holds.

6. The reduced-motion reload lands short (intermittent).
   - On DC-Gaming, the pre-push gate for Claude's docs commit (same code as e070c44) failed "reload reduced motion: saved active preference and restored still position (7520 → 5421)". It passed on GitHub, in Claude's earlier full local run, and 12 of 12 times run alone, so it happens only under load. Landing 2,099 px short is not a timing tolerance: something restores the position before the still layout reaches its full height, or moves the page after the restore.
   - Find the cause (log the saved record, scrollHeight and the restore time under CPU throttling, for example CDP Emulation.setCPUThrottlingRate 6), and fix it in the restore. The check and its ±2 px stay as they are.
   - Prove it: with 6× CPU throttling, the scenario passes 20 of 20 times. Show how often it failed before the fix under the same throttling.

7. Checks. All existing checks stay green. Add these, and show that each fails when its fix is undone (say how):
   - ghost place, motion layout, 1440×900 and 1024×768, both models: the ghost's bottom edge is within 1 px of the viewport bottom; its block size is ≥ dock height / 21; its top edge is at or above the top of the printed crown (use the stage's placement data).
   - ghost place, still layout, 1440 reduced and 390, both models: the ghost's bottom edge is within one block of the poster's last opaque row and not below it.
   - lone blocks: 25 samples of the ghost canvas over 5 s at 1440×900: no lighter block without a lighter 4-neighbour.
   - readback: wrap WebGL2RenderingContext.prototype.readPixels in an init script, without ?debug. With the pointer parked off the figure for 3 s: 0 calls. With the lens parked on the head for 3 s: no call larger than 64×64, and the readout still passes P12b's lens check.
   - still fold: the rule in item 4 at the three sizes and both models, plus "Zhuoxi" at the eyebrow's x in the still layout.
   - Output row: two lines, no line ends with "·".
   - The gate still finishes within 15 minutes on GitHub.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, both models: the hero at rest (the ghost against the floor, no lone blocks), the lens on the face, the still hero in the first screen, the Output row. Scroll the whole page forward and back. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4), including any check you change.
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus the frame times from item 3 (before and after, with the GPU named), and the cause found in item 6.
```

## C2-fix — Case pages readable before the script runs

```text
You are the builder. Phase: C2-fix — Case pages readable before the script runs.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main (never an old clone).
- Run: git pull --rebase   (main must include b5c9ef6)
- Run: git fetch origin claude/determined-newton-81x328
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's C2 review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- No media changes in this phase, so npm run materials:sync is not needed.
- Read AGENTS.md first; it wins over this prompt.
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: the reveal rules for .rise and .mask-rise in src/index.css, the reveal in src/components/CasePage.tsx, and the case checks in scripts/verify-landing.mjs (or a new scripts/verify-case.mjs that scripts/verify.mjs runs). Touch nothing else. If something else must change, stop and ask.

CONTEXT (measured by Claude on b5c9ef6)
- In src/index.css, .mask-rise > span starts at translateY(105%) inside an overflow:hidden h1, and the .page .rise items start hidden. They show only when CasePage adds .is-in to .page. Only (scripting: none) and prefers-reduced-motion show them at rest.
- The module script is fetchpriority="low". With /assets/*.js delayed 5 s at 390×844, /work/midi-composer and /work/th-intensity paint the header, "All work", the eyebrow and the cover box, but not the title, the question, the stack or the case body (div.case-body). /, /cv and the 404 hide nothing.
- AGENTS.md: text is always readable and never depends on the motion.

DO (one commit per item, in this order)

1. Visible until the script can animate it. Prerendered case text is visible at rest, from the first paint, whether or not the script has arrived. The rise still plays when a case opens by client-side navigation (from the shelf, the index or a case link), as today.
   - A direct visit (the prerendered HTML, then hydration) must never hide text that is already on screen: no visible → hidden → rise. On a direct visit, show the text at rest and skip the rise.
   - No hydration mismatch warning in the console.
   - (scripting: none) and reduced motion stay as they are.

2. Checks:
   - With /assets/*.js delayed 5 s, at 390×844 and 1440×900, for every /work/<slug>: before the module runs, the h1 text, the question, the stack and the first heading of the case body are inside the viewport or below the fold in normal flow, with opacity 1 and no transform that moves them out of their clip box.
   - On a direct visit with no delay, sample the h1 over the first 1.5 s (every animation frame, through requestAnimationFrame in the page): it is never moved out of its clip box.
   - Client-side navigation from the shelf to a case still plays the rise: the title's transform changes over at least 3 sampled frames and ends at none.
   - The archive round trip, reduced motion and no-JS checks stay green, unchanged.
   - Show that the first check fails on b5c9ef6's CSS (say how).

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, on / and on two case pages (direct visit, and opened from the shelf), scrolling forward and back; plus 390 with the module delayed 5 s, screenshotted at 1.5 s. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4), including any check you change.
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5.
```

## C2 — QA re-run after the bust

```text
You are the builder. Phase: C2 — QA re-run after the bust.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main (never an old clone).
- Run: git pull --rebase   (main must include b87757d)
- Run: git fetch origin claude/determined-newton-81x328
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's P7-fix-e review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- No media changes in this phase, so npm run materials:sync is not needed.
- Read AGENTS.md first; it wins over this prompt. Then docs/PRD-v3.md §7 and §10 (the "Phase C audit · 1 Dec 2026" block is your baseline).
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: whatever you fix, listed in your report. Item 5 touches src/router.tsx, a new src/stage/query.ts and the files that import motionQuery (src/stage/Stage.ts, src/components/HeroSlot.tsx, src/prerender.tsx). Do not change the print, the motion, the posters or any locked constant. If a fix would, stop and ask.

CONTEXT (measured by Claude on b87757d)
- Phase C ran on 1 Dec, before the bust. Since then the landing gained the WebGL2 stage, the posters, the dial, Replay and the loading readout.
- The entry chunk dist/assets/index-*.js is 351,760 bytes (116,012 gzip), up from 320,824 (104,253 gzip) after C.
- src/router.tsx imports mountStage from src/stage/Stage.ts statically, so the whole stage engine (about 72 KB of TypeScript in src/stage/) is in the entry chunk. Phones and reduced-motion visitors download it and never run it.
- public/media/ is 1,760,288 bytes against the 25,000,000 budget. The budget rule from C is in scripts/template-check.mjs and stays.

DO (one commit per item, in this order)

1. Lighthouse, mobile and desktop, on the built site served locally (npm run build, then npm run preview) for /, /work/midi-composer and /cv, a fresh Chrome profile per run. Use the same Lighthouse version as in §10 if you can and say which you used. Fix anything below 90 for performance, accessibility or best practices that our code caused. Desktop / now runs WebGL: if headless Chrome falls back to software WebGL, say so and also run it once in a normal Chrome window.

2. Keyboard and screen reader, on what is new since C: Replay (a real button, focus visible, hidden in the still layout), the dial and the "Heading NNN° · at rest" readout, and the "Loading scan · NN%" readout. A screen reader must not announce every percent or every heading change: if either is in a live region, make it announce at most the start and the end, or take it out of the live region and keep a static label. Re-check the skip link, the six pins, the index, the shelf (Enter / Esc) and a case page. Use NVDA or VoiceOver and say which.

3. Contrast beside the live print. At 1440×900 and 1024×768 with the stage on, measure each resting text colour on its real rendered background, sampled from a screenshot under the glyphs: the name halves, the eyebrow, the italic role line, the lede, "Seeking…", the caption, the readout and Replay. Do it at the rest pose and with the head at both turn limits (pointer at the far left and far right). List each pair and its lowest ratio. Fix anything under 4.5:1 for body text or 3:1 for large type without moving the figure (the keep-outs from P7-fix-a are the tool).

4. Budgets: report the public/media/ total and the five largest files, and the bytes a first desktop visit and a first phone visit download for / (all requests, from the browser's network log).

5. Stage engine out of the entry chunk. Move motionQuery to a new src/stage/query.ts (still the one copy) and import it from there in Stage.ts, HeroSlot.tsx and prerender.tsx. In src/router.tsx, load src/stage/Stage.ts with a dynamic import, only when the landing mounts and motionQuery matches with WebGL2 present; otherwise never fetch it. Keep the P7-fix-e first paint exactly as it is (the pre-paint script still marks the film loading; the stage still reaches "on" with the dock unmoved), the reload restore and the parked-cursor hold. Report the entry chunk and the new stage chunk sizes, before and after, raw and gzip. Do not raise chunkSizeWarningLimit.

6. Checks, in scripts/verify-archive-bundle.mjs or verify-landing:
   - At 390×844 and at 1440×900 with reduced motion, loading / requests no stage chunk (find it by a module that only the stage has).
   - The P7-fix-e first-paint and no-waste checks and every existing check stay green, unchanged.
   - Show that the new check fails when the static import is put back (say how).

7. Add a "Phase C2 audit · <date>" block under the C block in docs/PRD-v3.md §10, with the scores, ratios and sizes, before and after. Leave the C block as it is.

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling the whole page forward and back. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4), including any check you change.
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5.
```

## P12b — The instrument hero

The Arrive room becomes an instrument for the two models. This brief quotes no licensed numbers: the builder reads the Scrolltide prompts through its own MCP and writes its own code. Claude's design decisions (8 Dec 2026) are marked; the owner can overrule any of them before or after the build.

```text
You are the builder. Phase: P12b — the instrument hero.

SETUP (do this first)
- Work only in C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h, on main. (The old pre-P12-H clone has been deleted.)
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must contain Claude's commit "Review P12a-fix-b and brief P12b")
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then "P12 — One person, two models" (decision 3) and the P12a-fix-b review in docs/UPGRADE-PLAN.md, and PRD-v3 §3.1.
- Read these Scrolltide prompts in full through the Scrolltide MCP (or vendor/scrolltide/ where present): umbra (dot lighting near the cursor), either (the pick), lantern and dither-lens (the lens), dither-ripple (the ghost's waves). Take the mechanisms and their numbers. Write our own code. Never paste prompt text or template code into a tracked file.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name.

Files you own: src/components/DotWord.tsx (new), src/lib/dotfont.ts (new), src/components/HeroSlot.tsx, src/stage/** (including model.ts for the pick and a ghost pass in src/stage/engine), the hero rules in src/index.css (.arrival, .definition, .name-left, .name-right, .name-type and new model-card rules), the arrival block and new modelCard and readout blocks in src/content.ts, and new checks in scripts/verify-landing.mjs or a new scripts/verify-hero.mjs that scripts/verify.mjs runs (in the "landing" shard). Touch nothing else. If something else must change, stop and ask.

HOLDS (do not change): the portrait alt text; the four inks and the palette; "Measure always uses the Specimen"; the Specimen/Character switch in the header and the saved choice in localStorage "portrait-model"; the head motion, wake, click ring, lamp, scan band and dial; the name clearance from the head; one WebGL context on the landing; one requestAnimationFrame loop; no new dependencies; the still layout rules in AGENTS.md §3.

DO (one commit per item, in this order)

1. Dot-matrix name.
   - "Zhuoxi" and "Chen" (.name-type, already aria-hidden; the sr-only h1 stays) are printed as a dot matrix in the print's language: round paper dots on the bottle green, on a square cell that scales with the type (about 1/14 of the cap height; never under 4 CSS px).
   - src/lib/dotfont.ts rasterises the name in Newsreader after document.fonts.ready into an offscreen canvas and samples coverage per cell; dot radius follows sqrt(coverage). src/components/DotWord.tsx draws the dots on one 2D canvas per word. Not WebGL.
   - Lighting (Umbra mechanism): near the pointer, dots swell and brighten; the closest few turn lime; at most 6% of the name's dots are lime at once. Moving the pointer leaves a wake with the same 0.55 s half-life as the figure's wake. With the pointer still and the lighting settled, the name draws nothing (no work per frame).
   - Lime budget: the name's lime appears only while the pointer is near the name, which never coincides with a CTA hover, so the hero keeps at most four lime elements per viewport. Prove it with the pointer parked over "Chen".
   - At rest the name must read as the name: dot ink against the green at least 3:1 (large type).
   - Progressive enhancement: the spans stay visible until the canvas has painted, then become visually hidden. No JavaScript: the text as today. Still layout and reduced motion: dots drawn once, no lighting.

2. Model card in place of the definition.
   - The top-left ".definition" (word, part of speech, gloss) becomes a model card under the existing lime rule. Mono labels, serif values, the same column width.
   - Exact copy (Claude's decision; every value is already in content.ts, so nothing new is claimed). New labels go into a modelCard block in content.ts:
       title: "Model card"
       "Model"       → person.fullName           ("Zhuoxi (Derrick) Chen")
       "Trained on"  → person.affiliation + " · " + person.subhead   ("UC San Diego · Cognitive science and applied math.")
       "Task"        → arrival.gloss
       "Output"      → the readout from item 3
   - Keep arrival.word and arrival.part in content.ts (other pages may use them), but the hero no longer shows them.
   - Real DOM text, readable before the script runs, at least 4.5:1, clear of the figure at every size (the existing clearance checks must keep passing with the card's new box).

3. Live readout and "let the model pick".
   - The "Output" row reads "p(specimen) 1.00 · p(character) 0.00" (strings in a readout block in content.ts). The two values are the share of the printed figure the visitor sees in each model right now: 1.00 / 0.00 for the chosen model at rest; while the lens (item 4) is over the figure, the share of printed figure cells inside the lens moves to the other model. Two decimals, always summing to 1.00. Write textContent directly, at most 10 times a second; never React state per frame.
   - A real <button> "Let the model pick" sits beside it (Claude's decision on the behaviour, from the either. mechanism): on press, the readout runs a visible 1.2 s "inference" (the values tick and converge), then a uniform random pick (crypto.getRandomValues) chooses a model. If the pick differs from the current model, it switches through the same path as the header switch (saved to localStorage, same transition, same poster rules). If it is the same, nothing switches. An aria-live="polite" region announces "Picked Character" / "Kept Specimen" (copy in content.ts). The button is disabled for the 1.2 s.
   - Still layout and reduced motion: no ticking; the pick happens at once and is announced the same way. The readout shows the shown model's 1.00.
   - Measure still uses the Specimen whatever was picked.

4. Cursor lens (Lantern and Dither Lens mechanisms).
   - In the Arrive dock only, in the motion layout, with (hover: hover) and (pointer: fine): when the pointer is over the figure's head box, a round lens follows it on a spring that settles within about 0.25 s. Inside the lens the figure prints in the other model; outside it is unchanged. Radius about 13% of the dock width; a thin paper ring marks the edge (no lime).
   - Both models are drawn in the existing WebGL context, in the same pass, with a circular mask. The two heads register: the other model is placed by its head box so the head centre and height match.
   - Inside the lens the Specimen shows its current pose; the Character shows its current idle frame.
   - The other model's assets load on the first pointerenter of the Arrive dock, never on page load; the lens appears only once they are ready. This keeps item 1 of P12a-fix: a page load fetches only the chosen model; the lens fetches the other model at most once per visit.
   - The lens fades out when the pointer leaves the head box, when Measure begins, and when the page scrolls past Arrive. Never on touch, in the still layout or with reduced motion.

5. Ghost layer (Dither Ripple mechanism).
   - Behind everything in Arrive (name, figure and copy), public/media/ghost.png (16×21) is drawn as large square blocks, nearest-neighbour only, one block per source pixel, centred behind the figure at the dock's height. Never smooth it, never upscale it any other way, never show more than its 16×21 resolution (AGENTS.md §3 photo rule).
   - Tones: only the bottle green and one green a little lighter, so every text box over it keeps its contrast (body text at least 4.5:1, measured over the lightest ghost block under it).
   - Motion: slow waves move through the block tones, with occasional single blocks stepping a tone. Drawn in the stage's WebGL context as a background pass. No work when the stage is idle off-screen.
   - Still layout, reduced motion and phones: drawn once, static, same tones (a CSS background with image-rendering: pixelated is fine).

6. Carry-over from the P12a-fix-b review: the seal's settle time.
   - After a jump scroll to Education with the Character, Claude saw the 96 px seal still as a sparse scatter of cells 2.5 s later (1440×900 and 1024×768); it had resolved by 10 s. Measure, in both models, the time from a jump scroll (location.hash = '#education', then scrollIntoView of the seal) until the seal's print stops changing. If it is over 1.2 s, find why and fix it. Add the measurement as a check (≤ 1.2 s, both models, both sizes).

7. Checks. All existing checks stay green and unchanged. Add (each must fail when its fix is undone; say how):
   - name: at 1440×900 and 1024×768 the two canvases paint; dot cell ≥ 4 CSS px; the spans are visually hidden only after the paint; with the pointer parked over "Chen", lime dots ≤ 6% of the name's dots and lime elements in the viewport ≤ 4; with the pointer still for 1 s, the name canvases are not redrawn.
   - card: the four rows render from content.ts, readable without JavaScript, contrast ≥ 4.5:1 over the ghost, and no counted text box intersects the figure (both models, the existing sizes).
   - readout: values sum to 1.00 at every sample; 1.00 for the chosen model at rest; with the lens parked on the head, the other model's value is above 0.
   - pick: 20 presses with a seeded crypto stub give both outcomes; a different pick switches the model, saves it and announces it; the same pick announces "Kept"; Measure still renders the Specimen pins after a Character pick.
   - lens: inside the lens only the other model's inks, outside only the chosen model's; the other model's files are requested 0 times before the first pointerenter and at most once after; no lens on touch emulation, in the still layout or with reduced motion.
   - ghost: the drawn blocks are at least (dock height / 21) CSS px; no in-between tones; still one WebGL context on the landing.
   - the gate still finishes within 15 minutes on GitHub.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, both models: the hero at rest; the pointer over "Chen"; the lens on the face in both models; the readout mid-inference and after; a pick that switches and one that keeps; the ghost behind the figure; the still layout hero. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4). Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the lens and ghost cost per frame (median frame time before and after at 1440×900), the bytes the lens fetches, and any copy you needed that is not in this brief (do not invent it: stop and ask).
```

## P12a-fix-b — Main green again, the Character's still layout, the smallest marks

```text
You are the builder. Phase: P12a-fix-b — main green again, the Character's still layout, the smallest marks.

SETUP (do this first)
- Work only in C:\Users\chenz\Desktop\Github\zhuoxichen09-post-p12h on DC-WORKING, on main. Never use C:\Users\chenz\Desktop\Github\zhuoxichen09.github.io (a pre-P12-H clone).
- Run: git status --short   (must be empty; if not, stop and ask)
- Run: git pull --rebase   (main must be at 4262554)
- Run: git fetch origin claude/festive-galileo-vpv4rh
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's P12a-fix review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then the P12a-fix review in docs/UPGRADE-PLAN.md.
- git pull --rebase again before every push. Never force-push, never --no-verify. Stage files by name.

Files you own: the P12a-fix files (scripts/character.mjs, public/media/character/** and public/media/character.json, src/stage/**, the switch in src/components/Header.tsx, the Portrait component and poster markup in src/components/HeroSlot.tsx and the room components, the models block in src/content.ts, the pre-paint script, scripts/verify-character.mjs, scripts/verify-rooms.mjs), plus how the "untouched yaw" and "12-move wake" checks in scripts/verify-landing.mjs take their samples. Do not change any threshold. Touch nothing else. If something else must change, stop and ask.

CONTEXT: the P12a-fix review in docs/UPGRADE-PLAN.md (7 Dec 2026). GitHub is red on main; AGENTS.md says that comes first. Items 1 and 2 are that fix; push them as soon as they pass, before items 3 and 4.

DO (one commit per item, in this order)

1. A deep entry keeps the stage (regression from 3d7d3ff).
   - Opening /#specimens, or scrolling to the shelf before the page settles, throws "Incomplete stage framebuffer" from the print's size() and the draw loop's catch turns it into the still layout for the whole visit. Find why the framebuffer is sized while its dock has no size, and fix that cause (for example, measure the dock before the canvas moves into it, and skip resizing to an empty size).
   - One failed frame must not end the stage for the visit. Keep the still layout for real failures (no WebGL2, a lost context that does not restore, a failed load), and say how you tell them apart.
   - No "NaN" errors from the pins or leaders.
   - Check (in verify-landing or verify-rooms): at 1440×900 and 1024×768, both models, 10 visits each to /#proof, /#specimens, /#experience, /#education, /#aside and /#contact, plus 10 visits that scroll to the shelf runway straight after page.goto without waiting: every visit ends with the film in data-stage="on", the shelf live, and no console error. Show that it fails on 4262554 (Claude saw 8 of 8 still on /#specimens and 6 of 8 on the early scroll at 1440×900).

2. The two timing checks read fresh frames. The thresholds stay as they are.
   - "12-move wake": the wake decays by elapsed time, but the check reads wakeMax from the last drawn frame, which on a slow GPU can be 400 ms old. Read it from a frame drawn after the deadline (sweepEnd + 2500 ms), and record that frame's time in the message.
   - "Untouched yaw at +2s and +6s": the 2 s sample is the first frame after 2 s (2.37 s on GitHub), but the check asks for a fixed rise of 0.02. Compare each sample with the breath curve at that sample's own elapsed time (the same curve and tolerance that "return after 3.4 s and follow the 22 s breath" uses), and keep the rise check for samples within 50 ms of 2 s and 6 s.
   - Prove it at slow frames: with CDP Emulation.setCPUThrottlingRate at 4 (or whatever gives a median frame of at least 400 ms on your PC), both checks pass 5 runs out of 5. Show that each still fails when its own fault is put in (for example, stop the wake from decaying; freeze the breath).
   - Push items 1 and 2 as soon as npm run verify passes. Report the GitHub run.

3. The Character's still layout in the Specimen's box (regression from 2a59b86).
   - With the Character chosen, the hidden Specimen <picture> keeps the full poster height and pushes the Character onto the proof list (390×844: Character at y 683, proof list at y 755; 1440×900 reduced: 841 and 913). The model that is not shown must take no layout space. The model that is shown sits exactly where the Specimen poster sits on 3e627e0.
   - Keep item 1 of P12a-fix: the still layout fetches only the poster it shows; a model change fetches the other model's poster at most once.
   - Check: in the still layout at 390×844, 375×812 and 1440×900 reduced, DPR 1, 2 and 3, both models, in every room: the shown portrait's box equals its dock's box within 1 px, the hidden model's box has zero height, and no portrait box intersects a counted text or link box. Add the still layout (390×844 and 1440×900 reduced, both models) to the clearance sweep, top to bottom. Show that both checks fail on 4262554.

4. The Character legible at the stamp and the seal.
   - At 4 CSS px cells, the 44×57 sheet stamp is 11 cells wide and the 96 px Education seal 24, and both show a blob. Claude's decision: in any dock narrower than 160 CSS px, the Character prints with 2 CSS px cells. Everything else holds: four inks, binary alpha, sun at most 1% of figure cells, area-sampled tone on the shown grid.
   - Frame the Character in those docks by the head box, as the Specimen is (head and shoulders, not the whole figure).
   - Check: in the stamp and the seal at 1440×900 and 1024×768, run lengths are 2 CSS px, and the 8×8-cell tone comparison from P12a-fix item 2 passes at that grid. In every other dock, cells stay 4 CSS px.

5. A gate that finishes in reasonable time.
   - The clearance sweep waits a fixed 1.2 s at each of about 3,990 stops (Claude's wording in the resume brief); verify-rooms took 2,761 s in Claude's container. Keep every stop, size, model and direction. At each stop, wait until the dock has settled (its position and scale move less than 0.1 CSS px between two consecutive drawn frames, read from the stage probe), with 1.2 s as the cap, not a fixed wait.
   - Target: npm run verify finishes within 15 minutes on GitHub. Report verify-rooms' time on your PC and on GitHub, and the number of stops that hit the 1.2 s cap.
   - Show that the settled sweep still fails on 3e627e0 at the three handoffs.

6. All existing checks stay green, unchanged apart from the sampling in item 2 and the settle wait in item 5. Show that each new check fails when its fix is undone (say how). verify-character still passes 10 out of 10 on a clean install; report the times.

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on the item 2 push and on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, in both models, scrolling the whole page forward and back. Include: /#specimens opened directly at 1440 in both models; the 390 and 1440-reduced hero in both models; close-ups of the stamp and the seal in both models. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the cause found in item 1 and how real failures still reach the still layout, the slow-frame runs from item 2, the gate times from item 5, and the Character file sizes if they change.
```

## P12a-fix (resume) — item 3 rewritten: copy clear of the figure at every scroll position

Codex built items 1 and 2, then stopped at item 3 (as the brief asked) because the Specimen failed the new text check at 1440×900. Claude reproduced it on `3e627e0`: the fault is the figure's travel between rooms, in both models. AGENTS.md §3 ("no copy may sit behind the figure") outranks PRD-v3 §3.5–3.6 ("travels to the rail", "shrinks into the Education seal"), so Claude's decision below replaces those lines, and PRD-v3 is amended to match.

```text
You are the builder. Phase: P12a-fix (resume): finish items 3 and 4. Items 1 and 2 are already committed on your local main.

SETUP (do this first, in the same clone as before, on main)
- Run: git status
  You should have local commits a0940a7 (item 1) and 8dd61d7 (item 2) on top of e3ea725, and an uncommitted text-clearance check. If not, stop and ask.
- Run: git stash push -m p12a-fix-clearance
- Run: git fetch origin claude/festive-galileo-vpv4rh
- Run: git rebase FETCH_HEAD
  This puts Claude's docs-only commit (this resume brief, the review correction, PRD-v3 §3.5–3.6) under your two commits. If there is a conflict, run git rebase --abort and stop and ask.
- Run: git stash pop
- Run: npm ci
- Read AGENTS.md first; it wins over this prompt. Then "P12a-fix (resume)" and the correction in the P12a review in docs/UPGRADE-PLAN.md, and PRD-v3 §3.5–3.6.
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: the P12a-fix files (src/stage/**, the room components' dock and poster markup, scripts/verify-character.mjs or scripts/verify-rooms.mjs for the new check, and the rest listed in P12a-fix). Do not move, restyle or hide any copy. Touch nothing else. If something else must change, stop and ask.

WHAT CLAUDE FOUND (3e627e0, 6 Dec 2026; a sweep at 1% scroll steps, Specimen)
- Shelf stamp → Experience plate: 69–70% of the page at 1440×900, 67–68% at 1024×768. The figure flies across the last sheet's metric ("Invalid text, rejected uploads and successful extraction"), the "Also" row (mini-rag ↗, "Local embeddings and a small language model.") and "Reading the evidence". The Character covers the same copy.
- Experience plate → Education seal: 83–85% at 1440×900, 83–84% at 1024×768. The figure lags out of the bottom of the plate as the plate releases and covers the caption "PLATE 07 / 07 — UC San Diego Mentor Collective".
- Education → Aside: 91% at 1024×768. The shrinking figure crosses "IBM · Deep Learning & Neural Networks with Keras".
- Arrive, Measure and every dock at rest are clear. Do not change Arrive or Measure.
- Not a hit: at 29–31% at 1440×900 the hero's lines sit at opacity 0 under the specimen sheet. Text that is not painted must not count.

DO (one commit per item, in this order)

3R. Copy clear of the figure, both models, at every scroll position.
   Claude's decision (6 Dec 2026):
   - The figure no longer flies across the page between rooms. Between two docks it dissolves out inside the box it leaves and dissolves in inside the box it enters, with the existing print dissolve, scrubbed by scroll rather than timed. If the visitor stops mid-scroll, the figure is half-dissolved inside a box, never over copy.
     - Shelf → Experience: it fades out inside the sheet stamp over the last part of the runway, then fades in inside the Experience plate as the plate comes on screen. Inside the plate it may settle from 92% to 100% scale with the Vesper damping (λ 14 for position and scale, λ 9 for rotation), so the weight stays.
     - Experience → Education: it fades out inside the plate and fades in inside the seal.
     - Education → Aside → Letter: the same rule.
   - In every room dock the print is clipped to the dock's box and moves with the box on the same frame. When a sticky plate releases and scrolls away, the print leaves with it. The springs act inside the box only; they never leave the print behind its box.
   - A flight may stay only where its whole path is clear at 1440×900, 1024×768 and 1920×1080 in both models, as the check below proves. Say which flights, if any, you kept.
   - Also frame the Character so its hair and hoodie stay inside each dock box (the original item 3).
   - Reduced motion and the still layout are unchanged (no travel there already).

   Check (replaces the "dock at rest" check of the original item 3; keep it in your new clearance check):
   - Sweep the landing at 1440×900, 1024×768 and 1920×1080, in both models, top to bottom and back to top, in steps of at most 1% of the scroll height, plus steps of 0.25% across each handoff range. At each step wait at least 1.2 s for the springs to settle, then measure on the composited frame.
   - Text counts if it is painted: the product of opacity up its ancestor chain is above 0.05 and its visibility is visible. Use Range.getClientRects() on text nodes, plus link boxes. Header text is out of scope. Decorative text that is aria-hidden and has a DOM equivalent (the Letter wordmark) is exempt.
   - A step fails if 6 or more pixels inside a counted box change when the stage canvas is hidden (or an equivalent measurement of opaque figure cells against the boxes).
   - Show that the check fails on 3e627e0 at each place Claude found, for both models, and passes after your fix.

4. All existing checks stay green, unchanged (the item 2 checks included). Show that each new check fails when its fix is undone (say how). verify-character still passes 10/10 in a row on a clean install with all items in place; report the times.

ACCEPTANCE
- npm run verify passes on a clean install, and verify-character passes 10/10 in a row. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, in both models, scrolling the whole page forward and back. Include frames at the three handoffs, stopped mid-scroll, in both models, and the close-ups from the original acceptance (1024 Arrive face, Experience plate, Aside dock). Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the methods chosen in items 1 and 2, which flights (if any) you kept and why, the 10-run results, and the Character file sizes.
```

## P12a-fix — A stable gate, a Character printed at every dock, copy clear of the Character

Item 3 below is replaced by item 3R in "P12a-fix (resume)" above.

```text
You are the builder. Phase: P12a-fix — A stable gate, a Character printed at every dock, copy clear of the Character.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main, on the owner's PC (item 2 re-runs scripts/character.mjs, so it needs the private materials and ffmpeg).
- Run: git pull --rebase   (main must include 3e627e0)
- Run: git fetch origin claude/vibrant-franklin-ipe35i
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's P12a review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- Run: npm run materials:sync
- Read AGENTS.md first; it wins over this prompt. Then the P12a review in docs/UPGRADE-PLAN.md.
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: the same files as P12a (scripts/character.mjs, public/media/character/** and public/media/character.json, src/stage/**, the switch in src/components/Header.tsx, the Portrait component and poster markup in src/components/HeroSlot.tsx and the room components, the models block in src/content.ts, the pre-paint script, scripts/verify-character.mjs), plus a new text-clearance check in scripts/verify-character.mjs or scripts/verify-rooms.mjs. Touch nothing else. If something else must change, stop and ask.

CONTEXT (measured by Claude on 3e627e0, 5 Dec 2026)
- The gate is flaky. On a clean install, npm run verify failed 1 time in 1, and verify-character alone failed 1 time in 3, always at "Character file requested twice: /media/character/poster-540.webp" in the 1024×768 DPR 2 run. GitHub passed by luck.
- The cause is real waste, not only a test race. Every model change swaps the hero <picture>'s src and srcset. Over 41 switches back to Character at 1024×768 DPR 2 under vite preview (which sends Cache-Control: no-cache), poster-540.webp was fetched 33 times (Chrome DevTools initiator "other"). In the still layout the Character also fetches poster-540.webp next to the poster it shows: at 390×844 it fetches 270 and 540, and at 1440 reduced 324, 540 and 216.
- The atlas is printed once, at one texel per cell for the 1440×900 dock (172×223). Every smaller dock decimates it in the shader ("skip source cells ... nearest texel of the same Bayer rank"). Taking every n-th cell of a dither is not a dither at the new grid. At 1024×768 the Arrive face breaks into hard paper stripes: a solid column down the cheek and rows across the face. In the Experience plate and the Aside dock the face cannot be read. The Character also ignores the plate's framing (rect with clip: null), so the plate shows the whole bust small, where the Specimen fills the plate with the head.
- At 1440×900, in the Aside dock at about 70% of the page, the Character's hair covers the end of "Holdout and validation scores answer different" and the "mini-rag" link. The Specimen in the same dock leaves both clear. The cartoon's hair and hoodie are wider than the bust's in the same head box. AGENTS.md: no copy may sit behind the figure.

DO (one commit per item, in this order)

1. Each Character file once, and a stable check.
   - Changing the model must not re-request any poster (Character or Specimen). For example, keep the poster element's sources fixed while the stage is on, or keep one poster element per model and switch which one shows with the html[data-model] attribute. Your choice; say which.
   - The still layout fetches only the poster it shows (no extra poster-540.webp).
   - Keep the check's rule ("each Character file is requested once"); do not relax it. Add a stress case to verify-character: at 1024×768 DPR 2, 20 Specimen ↔ Character switches with 60–260 ms between them. Each Character file and each Specimen poster is requested at most once.
   - Run verify-character 10 times in a row on a clean install and report the pass count (it must be 10/10) and the times.

2. Print the Character at the grid it is shown at.
   - Quantise on the screen's cell grid at every dock, not by decimating a print made for one dock. You may change P12a's "pre-quantised frames" to this: ship the frames as lossless tone + binary alpha (for example luminance in one channel and alpha in another, prepared by scripts/character.mjs with the same matte, crop, edge fades and tone curve), and run the existing 4×4 ordered threshold and sun rule in the composite pass, per screen cell, after area-sampling the tone over the cell's footprint. Any other method that prints at the shown grid is fine; say which you chose.
   - Every displayed figure pixel is still one of the four inks, cells are still 4 CSS px, sun ≤ 1% of figure cells, and alpha is binary. The posters stay printed per still width, as now.
   - In the docks smaller than Arrive (the plate, the Aside dock, the Letter), frame the Character by the same head box and clip as the Specimen, so the face is as large as the Specimen's face there.
   - Budget: the Character files together still ≤ 1.5 MB.
   - Check: at 1440×900 and 1024×768, in Arrive and in every room dock where the Character shows, compare the displayed print to a reference made by quantising the same source frame at that dock's cell grid. Over 8×8-cell blocks, the mean tone (deep = 0, ink = 0.5, paper = 1) differs from the reference by at most 0.08, and no block differs by more than 0.2. Show that the check fails on 3e627e0's decimation at 1024×768.

3. Copy clear of the Character.
   - In every dock and at 1440×900, 1024×768 and 1920×1080, no opaque Character cell lies over any visible text or link box in the landing, measured on the composited frame against the text's client rects (Range.getClientRects() on text nodes, plus link boxes), with the dock at rest. Fix it in the Character's framing (head box, clip or scale), not by moving copy.
   - Add the same check for the Specimen. If the Specimen fails it anywhere, stop and report where, with a screenshot, before you change the Specimen.
   - Show that the Character check fails on 3e627e0 at 1440×900 in the Aside dock.

4. All existing checks stay green, unchanged. Show that each new check fails when its fix is undone (say how).

ACCEPTANCE
- npm run verify passes on a clean install, and verify-character passes 10/10 in a row. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, in both models, scrolling the whole page forward and back. Include close-ups of the 1024 Arrive face, the Experience plate and the Aside dock in both models. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the method chosen in items 1 and 2, the 10-run results, and the Character file sizes.
```

## P12a — Two models: the Character and the switch

```text
You are the builder. Phase: P12a — Two models: the Character and the switch.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main, on the owner's PC (this phase needs the private materials and ffmpeg).
- Run: git pull --rebase   (main must include C2-fix, marked done by Claude in docs/UPGRADE-PLAN.md)
- If Claude has given you a branch name to fast-forward, run: git fetch origin <that branch> && git merge --ff-only FETCH_HEAD. If it is not a fast-forward, stop and ask.
- Run: npm ci
- Run: npm run materials:sync
- Check that materials/kling/character-idle.mp4 exists. If it does not, stop and tell the owner to add it to site-materials (docs/OWNER-MATERIALS.md §3c).
- Read AGENTS.md first; it wins over this prompt. Then the P12 section of docs/UPGRADE-PLAN.md (the owner's decisions) and docs/PRD-v3.md §4 and §7.
- Read these Scrolltide prompts in full through the Scrolltide MCP (search_library, then get_prompt): "either." (the character's idle and head follow, and how it is cut and sequenced) and "Ember & Tide" (the two-state switch and its icon). Take the mechanisms and their numbers. Write our own code. Never paste their code or text into a tracked file. Add their slugs to vendor/scrolltide/manifest.json with usedIn "P12a".
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: scripts/character.mjs (new), public/media/character/** and public/media/character.json (new), src/stage/**, the switch in src/components/Header.tsx, the Portrait component and poster markup in src/components/HeroSlot.tsx and the room components, the models block and new readout strings in src/content.ts, the pre-paint script, vendor/scrolltide/manifest.json, and new checks in scripts/verify-landing.mjs (or a new scripts/verify-character.mjs that scripts/verify.mjs runs). Touch nothing else. If something else must change, stop and ask.

WHAT THE OWNER DECIDED (2 Dec 2026; do not reopen)
- One site, two models. A header switch chooses how the owner appears: Specimen (the 3D scan as today's four-ink Bayer print; the default) or Character (his Kling cartoon as a fixed-palette pixel print). Copy, structure and links never change between the two.
- Measure always uses the Specimen, because the six pins ride the scan.
- The palette does not change: bottle green #175236, deep ink #0d3523, paper #e9e3d0, sun #d7f264 (INKS in src/stage/).
- No photo of the owner anywhere. The cartoon and the scan print are allowed.
- Until materials/kling/character-turn.mp4 exists, the Character idles (the idle clip loops). Once it exists, it follows the cursor.

DO (one commit per item, in this order)

0. Look at the clip first. Report its size, length, frame rate, where the KlingAI watermark is, and whether the background is one flat colour. Save three frame grabs outside the repo and list their paths.
   - Flat background: key it out in step 1.
   - Not flat: you may use a local, open-source matting tool on the owner's PC (no network API, nothing added to package.json; say which tool and version). The matte must be stable: the alpha masks of consecutive frames must overlap by at least 97% (intersection over union), measured on the head and shoulders. If no tool reaches that, stop and ask: the owner can re-make the clip on flat blue, as in §3c.

1. scripts/character.mjs (ffmpeg, run on the owner's PC; like scripts/pack-bust.mjs it reads materials/ and writes public/media/):
   - Crop off the watermark, drop the audio, cut the head and shoulders to the 540:700 portrait frame used by the bust (same head height and chin line as the Specimen poster at rest, within 3%), and remove the background.
   - Quantise every frame to the four inks as a pixel print: one cell is 4 CSS px at the motion dock size; within a cell the colour is flat. Map tone to ink by luminance with a 4×4 ordered (Bayer) threshold on the cell grid, so it reads as pixels, not as the Specimen's 1 px dots. Alpha is binary. Sun may cover at most 1% of the figure's cells.
   - Choose a seamless loop of the idle (no visible jump at the seam; if the clip has none, ping-pong it) and say how long it is and at what frame rate you sample it (8–12 fps reads as pixel animation; say which you chose and why).
   - Write the frames as lossless WebP (one sprite sheet, or a few), plus posters printed by the same quantiser at the still widths from P7-fix-d (216, 270, 324 and the 540 master), each 1:1 in its box like the Specimen's. Write public/media/character.json with the frame size, cell, frame count, fps, loop, head box and "turn": false.
   - If materials/kling/character-turn.mp4 exists, also write the turn frames indexed by yaw and set "turn": true. If not, skip that part without failing.
   - Budget: all Character files together at most 1.5 MB; every file within the PRD-v3 §4 limits. Every opaque pixel is one of the four inks (check it like the P7-fix-d poster check).

2. One print engine, two quantisers. In src/stage/, the Character is drawn by the same stage and print pass as the Specimen (no second WebGL context, no second rAF loop). Draw the pre-quantised frames with nearest-neighbour sampling, so cells stay sharp at DPR 1, 2 and 3. Keep the Specimen exactly as it is when it is chosen.
   - Lamp and scan band: Specimen only. The visitor wake and click ring: on both, if they live in the print pass; otherwise Specimen only. Say which.
   - Character with "turn": false: the idle loops; the pointer does not move the head. With "turn": true: the cursor picks the turn frame with the same follow, hold and return-to-rest timing as the Specimen's yaw (P7-fix-c), mapped to the clip's yaw range.
   - The dial and readout: with the Character, show its own readout string from content.ts (for example "Character · idle"), not a heading.
   - Load nothing of the Character until it is chosen, then load it once.

3. The switch (the Ember & Tide mechanism for the icon and the change between states).
   - Two states, labelled from content.ts: "Specimen" and "Character". It is a real control: either two buttons with aria-pressed or a radio group, keyboard operable, focus visible, at least 24×24 px targets. Lime only on the active state, and the lime budget (4 per viewport) still holds.
   - Placement: in the header on desktop; on phones, inside the menu.
   - The choice persists in localStorage. A pre-paint step (next to the P7-fix-e one) applies it to the document before first paint, so a reload with Character chosen never flashes the Specimen. Without JavaScript the switch is not shown and the Specimen is.
   - Changing the model in motion mode dissolves from one print to the other with the existing dissolve (450 ms). With reduced motion it swaps at once.

4. Where each model shows.
   - Arrive, the rooms and the Letter show the chosen model.
   - Measure always shows the Specimen: with the Character chosen, the print dissolves to the Specimen before the first pin appears, and back to the Character when you scroll back above Measure. Pins and leaders still ride the scan within 1.5 px.
   - Still layout (phones, reduced motion, no WebGL): the chosen model's poster, native 1:1 with pixelated rendering, in the same boxes and sizes as the Specimen's. No animation.
   - Alt text: the Specimen keeps "Two-tone dotted portrait of Zhuoxi Chen". The Character's alt is a new string in content.ts; use "Pixel-printed cartoon portrait of Zhuoxi Chen" and list it in your report so the owner can change it.

5. Two notes carried from the P7-fix-e review (you own these files now):
   - The size jump at the reveal: the loading poster sits in the dock at about 420 px chin to crown at 1440×900, the live print at about 520 px and cut by the viewport bottom. Make the loading poster match the live print's size and position (within 2%), or make the reveal start from the poster's box. Same for the Character's poster.
   - Before the module runs, the readout says "Heading 000° · at rest" while the poster shows 36°. Prerender the rest heading (or the loading readout).

6. Checks:
   - Character purity: in Character mode at 1440×900 and 1024×768, every figure pixel on the composited frame is one of the four inks, cells are 4 CSS px (measure run lengths), sun ≤ 1% of figure cells.
   - The switch: keyboard toggles it; aria-pressed (or aria-checked) follows; a reload keeps the choice, and a screenshot taken at first paint after reload with Character chosen shows no Specimen pixels in the dock.
   - Measure: with the Character chosen, the first pin appears only over the Specimen, and the pin corner checks still hold.
   - Lazy load: with the Specimen chosen, no request for /media/character*. With the Character chosen, each Character file is requested once.
   - Still layout: with the Character chosen, at 1440 reduced, 390, 375 and DPR 2 and 3, every Character poster 200 px or wider is 1:1 and pixelated, and its face has 0% off-ink pixels.
   - Budget: the Character files total ≤ 1.5 MB.
   - All existing checks stay green, unchanged. Show that each new check fails when its fix is undone (say how).

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, in both models, scrolling the whole page forward and back; plus the switch mid-dissolve and a reload with the Character chosen. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5, plus: the clip facts from step 0, the matting tool if any, the loop length and fps, the Character file sizes, and the Character alt text for the owner.
```

## P7-fix-e — First paint in the motion layout

```text
You are the builder. Phase: P7-fix-e — First paint in the motion layout.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main (never an old clone).
- Run: git pull --rebase   (main must include 842bfef)
- Run: git fetch origin claude/compassionate-cerf-62xa01
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's P7-fix-d review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- No poster or mesh changes in this phase, so npm run materials:sync is not needed.
- Read AGENTS.md first; it wins over this prompt.
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: the pre-paint step (in src/lib/landing-reload.ts and src/prerender.tsx, or a new inline script that scripts/build.mjs emits next to reloadScript); the selectors that switch between the still and motion layouts in src/stage/stage.css and src/index.css; the motion query and the start of configure() in src/stage/Stage.ts; the Portrait component and the poster media queries in src/components/HeroSlot.tsx; the first-paint checks in scripts/verify-landing.mjs. Touch nothing else. If something else must change, stop and ask.

CONTEXT (measured by Claude on 842bfef)
- The prerendered <div class="film"> has no data-stage. Until the stage starts, every viewport paints the still layout, so on desktop the Arrive dock is 324×420.
- The hero <picture> chooses its file by media query, so at 1440×900 it already shows bust-fallback.webp (540 px). The still rule sets image-rendering: pixelated, so the 540 px print is squeezed 1.67× by nearest neighbour into a blocky checkerboard on the face.
- With the landing module delayed by 2 s (Playwright route on /assets/*.js, page.goto with waitUntil 'commit', screenshot at 900 ms), the visitor sees that for 2 s. On a normal local load it lasts about 120–180 ms. Then the dock jumps to min(62svh, 41vw), 558×723 at 1440×900. The module script is fetchpriority="low", so on a slow connection this is the first hero a visitor sees.
- configure() in src/stage/Stage.ts calls stop(), which sets data-stage="still", then awaits still.load() and makePrint() before it sets "loading". That is the window.
- During it, the Portrait effect sees a 324 px box in a stage that is not live, and adds a still <source>. On 9 of 9 desktop loads (1024, 1440 and 1920) the page downloaded bust-still-324.webp, and on 2 of them also bust-still-216.webp, and then discarded them.

DO (one commit per item, in this order)

1. One motion query. Keep the motion media query string in one place and use it in Stage.ts, HeroSlot.tsx and the pre-paint step. No second copy.

2. Paint the motion layout from the first frame.
   - Add a synchronous step to the prerendered landing that runs before first paint. When the motion query matches and WebGL2RenderingContext exists, it marks the film as motion-pending (for example data-stage="loading", or a new attribute that the motion layout rules also accept). Keep the existing reload restore working.
   - configure() must not drop a motion-pending film back to "still" on its way to "loading". It falls back to "still" only as now: the motion query stops matching, WebGL2 or the print fails, or the mesh fails.
   - With JavaScript off, the page keeps the still layout. Add (scripting: enabled) to the motion sources in the picture, so that with (scripting: none) a still source is chosen.

3. No still downloads in motion mode. The Portrait effect must not choose a still width while the film is motion-pending, loading or on.

4. Checks, in verify-landing:
   - First paint with the module delayed: at 1024×768, 1440×900 and 1920×1080, route /assets/*.js with a 2 s delay, goto with waitUntil 'commit', and wait for the hero to decode. Before the module runs: the Arrive dock box equals the motion dock within 1 px, the hero raster is 0.95–1.35× its CSS width, and computed image-rendering is not pixelated. Once the stage reaches "on", the dock box has moved by at most 1 px.
   - No waste: over 3 loads each at 1024×768, 1440×900 and 1920×1080 in motion mode, no request for /media/bust-still-*.webp.
   - JavaScript off (javaScriptEnabled: false) at 1440×900: the hero shows a still file exactly 1:1 in its box, with pixelated rendering.
   - The P7-fix-d still-layout checks (reduced motion, 390, 375, DPR 2 and 3, lost context, no WebGL) stay green, unchanged.
   - Show that each new check fails when its fix is undone (say how).

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling the whole page forward and back; plus 1440×900 with the module delayed 2 s, screenshotted at 900 ms. Screenshots outside the repo, paths listed.
- Commit messages say what changed and why (AGENTS.md §4), including any check you change or remove.
- Do not deploy. Claude reviews.
- Report per AGENTS.md §5.
```

## P7-fix-d — Lossless posters at 1 CSS px, a printed edge, nod sign

```text
You are the builder. Phase: P7-fix-d — Lossless posters at 1 CSS px, a printed edge, nod sign.

SETUP (do this first)
- Work in the fresh clone made after P12-H, on main (never an old clone).
- Run: git pull --rebase   (main must include df5e9c7)
- Run: git fetch origin claude/compassionate-cerf-62xa01
- Run: git merge --ff-only FETCH_HEAD
  This brings Claude's review and this brief (docs only) onto main. If it is not a fast-forward, stop and ask.
- Run: npm ci
- Run: npm run materials:sync   (items 1–3 re-render every poster from the private mesh with scripts/pack-bust.mjs)
- Read AGENTS.md first; it wins over this prompt.
- git pull --rebase again before every push. Never force-push, never --no-verify.

Files you own: src/stage/poster.ts; the poster step of scripts/pack-bust.mjs; public/media/bust-fallback*.webp and new public/media/bust-still-*.webp and bust-motion-*.webp; the Portrait component in src/components/HeroSlot.tsx; the poster preload in scripts/build.mjs; the rules that size still portraits in src/stage/stage.css, src/stage/rooms.css and src/index.css; the nod-indicator line and the opening pointer listener in src/stage/Stage.ts; the poster, still-portrait and rest-dial checks in scripts/verify-landing.mjs; the floor check in scripts/verify-holding.mjs. Do not change the holding tone in src/holding/main.ts. Touch nothing else. If something else must change, stop and ask.

CONTEXT (measured by Claude on df5e9c7)
- The posters are lossy. printPoster encodes WebP at quality 0.96. 40% of opaque pixels are more than 12 RGB units from every ink in INKS (12% more than 30). The live print has none. In Chromium, canvas.toDataURL('image/webp', 1) is lossless: the 540 master, snapped to the inks, came out at 16.8 KB with no pixel changed.
- The owner's print cell is 1 CSS px. The live print keeps it at DPR 2 (cellPx = round(cellCss · dpr)). bust-fallback-680 and -1020.webp are printed with 1 device px cells (0.5 and 0.33 CSS px), so at DPR 2 and 3 the still hero is finer than the live print.
- The hero srcset has sizes="min(78vw, 340px)". Phones get no 1:1 file: 390×844 draws the 340 file into a 304 px box (1.12×), 375×667 into 293 px (1.16×), and 390 at DPR 3 draws the 1020 file into 912 device px. Each aliases into grey in-between colours and a grid on the cheek. The still check accepts any ratio from 0.95 to 1.7, so it passes.
- In motion mode the dock is min(62svh, 41vw) (558×723 at 1440×900), but sizes still says 340 px, so while the scan loads, the 340 file is stretched 1.64×.
- The Letter and room portraits (FilmStill) use bust-fallback.webp at 1.5–1.8× down in the still layout (360 px wide at 1440 reduced), with the slanted base and square side cuts.
- 0388b93's CSS mask fades the still hero with a smooth gradient over the dither, so its base reads as a blurred band.
- The poster base is slanted: in the 540 master, the last opaque row is 655 at 10% of the width, 668 at the centre and 665 at 90%.
- The nod indicator sits at +2 px (down) at REST and at −6 px (up) with the pointer above the eye. Both lift the chin.
- The holding page's tone is accepted as it is (head box mean 179 at 1440×900). Keep it.

DO (one commit per item, in this order)

1. Lossless posters. printPoster returns a lossless file: toDataURL('image/webp', 1), or PNG if the WebP has no VP8L chunk. Every opaque pixel is exactly one of the four INKS, and alpha is only 0 or 255. No new dependency. Check, in the gate: decode every poster file in public/media and assert 0 off-ink opaque pixels and no alpha other than 0 and 255. Report the bytes before and after.

2. A printed edge, baked into the poster.
   - First cut the base flat: over the columns that are opaque 24 px above their own lowest opaque row, take the highest of those lowest rows and clear every row below it.
   - Then dissolve the outer 8% of the width on each side and the bottom 6% of the figure with the print's 4×4 ordered threshold: keep a pixel only where its Bayer threshold is below the fade value. The edge stays four-ink, with binary alpha.
   - Remove the CSS mask and the 93% crop that 0388b93 added.
   - Checks: in every poster file, each column that is opaque 24 rows above the cut ends at or above the cut row; item 1's check still passes; verify-holding stays green, and on the holding page at the five desktop sizes, the lowest printed dot in the middle 40% of the box is within 4 px of the floor.
   - Report the holding head-box mean (Claude measured 179 at 1440×900 on df5e9c7), with holding screenshots at 1440 and 390 before and after.

3. One file per still box, at 1 CSS px cells.
   - In the still layout (reduced motion, under 900 px, no WebGL, lost context), give every portrait that is at least 200 CSS px wide (the Arrive hero, the Letter and any room portrait of that size) a fixed CSS width from a set of at most three (for example 340 px where it fits and 280 px otherwise), with the height from 540:700. List the widths and which viewports use each.
   - Render one poster per width with the same program, at that exact size and with 1 CSS px cells, as public/media/bust-still-<width>.webp. Show it with image-rendering: pixelated, and with width and height attributes equal to the file. No srcset density variants: at DPR 2 and 3 each cell becomes 2×2 or 3×3 device px, as in the live print.
   - Motion mode: the hero poster is a placeholder until the scan prints. Choose its file by CSS width, not by device pixels (for example a <picture> with media queries; w descriptors multiply by the DPR). Use at most three files printed with 1 CSS px cells (bust-fallback.webp plus bust-motion-<width>.webp). At 1024×768, 1440×900, 1920×1080 and 2560×1440, the file is 0.95–1.35× its CSS box width. Make the preload in scripts/build.mjs match.
   - Delete bust-fallback-340, -680 and -1020.webp. Portraits under 200 px wide keep bust-fallback.webp.
   - Replace the 0.95–1.7 rule. Check at 1440 reduced, 1024 reduced, 390×844, 375×667 and 390×844 at DPR 3: every visible portrait at least 200 CSS px wide decodes to exactly its CSS box (measure the decoded resource, as now) and has computed image-rendering "pixelated"; at DPR 1, a screenshot of its face has at most 1% off-ink pixels. In motion mode, with bust.bin blocked so the scan stays loading, check the four desktop sizes above at DPR 1 and 2. The blocked-poster checks still pass.
   - Media stays within budget. Report the bytes of every poster file.

4. Nod indicator sign. Chin up moves the indicator up in every case: translateY(round(8 · (pointerNod − lift · arrive) / 0.16)) or equivalent. At REST it sits at translateY(−2px): round the magnitude, then apply the sign. Update the rest-dial check to expect −2 px. Add one check that the pointer above the eye gives a negative offset and the pointer below it a positive one.

5. Opening pointer listener. The pointermove listener that ec1fb5a adds at import must be removed when the stage will not mount (the still layout, no WebGL), not only inside mountStage. Say in the report how you verified this.

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push. Each new or changed check fails when its fix is undone (say how).
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, scrolling the whole page forward and back; plus 390×844 at DPR 3, the hero while the scan loads at 1440×900, and the holding page at 1440 and 390. Screenshots outside the repo, paths listed. Include close-ups of the still hero and the Letter at 1440 reduced and at 390.
- Do not deploy. Claude reviews, then the owner redeploys holding.
- Report per AGENTS.md §5.
```

## P7-fix-c — Stone eyes, the statue rest pose, the wake and ring in normal use

```text
You are the builder. Read AGENTS.md first; it wins over this prompt. Work on main in the fresh clone made after P12-H (never an old clone). git pull --rebase before you start and before every push. Never force-push, never --no-verify. Start only after P12-0-fix has pushed: you regenerate public/media/bust-fallback.webp, which the holding page also prints.

Files you own: src/stage/**, public/media/bust.json, public/media/bust-fallback.webp, scripts/bust-meta.mjs, scripts/pack-bust.mjs (the poster pose only), the arrival block of src/content.ts, the stage checks in scripts/verify-landing.mjs, one forbidden-symbol rule in scripts/template-check.mjs, and the blur line and its comment in prepareToneSource in src/holding/main.ts (item 2 only). Touch nothing else. If something else must change, stop and ask.

CONTEXT (measured by Claude on f2485e4 at 1440×900)
- The owner saw the dark irises and withdrew them: the eyes must be blank stone, like a marble statue. This removes the one exception to "no substitute face in code". Nothing may paint pupils, irises, catch-lights or eye outlines, now or later.
- The owner wants the rest pose of a classical statue (Michelangelo's David is the reference: head turned well to one side, chest square, the neck carrying the turn, chin level or slightly lifted, a slight head tilt). Do not copy any artwork. The pose comes only from our own deform of our own mesh.
- In src/stage/Stage.ts, pointer left gives negative yaw, and the face turns to the viewer's left (verified: pointer at x=0 shows a clean left profile, readout −072°).
- On the plain page (no ?isolate), the wake and click ring left no visible trace in screenshots during a 30-step cursor sweep (y=520, x 420→1020, 20 ms apart) or 150, 300, 500 and 700 ms after a click at (1100, 300). Frames were 118 ms (software WebGL). ringSerial went to 1, so the ring started. The gate proves both only under ?debug&isolate=wake|ring, which freezes the pose and disables the lamp. Nothing yet proves the effects a visitor actually sees.
- On load, idle is true immediately (lastMove = −Infinity), so the ±0.9 sweep starts during the 1.1 s reveal. The readout went 005° → 046° "drifting" in the first 2.2 s.

DO (one commit per item, in this order)

1. Remove the irises completely.
   - Delete the eyes field from public/media/bust.json and the eye-socket finder from scripts/bust-meta.mjs. Keep the scalar "eye" and every other field. bust.json must still pass the loader in src/stage/sources.ts: delete the eyes clause there, nothing else.
   - In src/stage/engine/mesh.ts and shaders.ts, delete uDiscs, uEyeNormals, uEyeSamples, restPoint (if nothing else uses it), the iris loop in sceneFS, the iris branch in compFS and the iris exclusions on rim, spark and scan. The scene target goes back to vec4(tone, 0., 0., 1.). Do not bring back the old sheen in .g.
   - Delete inspectEyes and its calls from scripts/verify-landing.mjs. Replace them with one check at rest and at yaw ±0.8: every texel of the lit scene target has g = 0 and b = 0.
   - In scripts/template-check.mjs, fail if src/stage/** contains any of: uEyeSamples, uDiscs, uEyeNormals, iris, pupil, catchlight (case-insensitive). Say in the commit why: owner decision of 2 Dec 2026.
   - Show the new checks fail: put the iris loop back on a scratch branch you never push, and paste both failures into the report.

2. The statue rest pose.
   - Add REST = { yaw: 0.62, pitch: 0.03, roll: 0.05 } in src/stage/engine/look.ts, in radians, with one comment naming the owner decision. Meaning: the face turned about 36° to the viewer's RIGHT (positive yaw, the opposite side from the pointer-left profile above); the chin lifted slightly (with pitch 0.03 the nose-tip anchor projects HIGHER on screen than at pitch 0; flip the sign in the code if your convention is the other way, not the meaning); the crown tilted slightly toward the viewer's LEFT (the crown point projects further left than at roll 0).
   - Roll is new. Add it to the single rotations table in src/stage/deform.ts as a third entry, rotating the x/y pair about the same nod pivot as pitch, with base 0 (the chest does not roll), applied after yaw and pitch. The GLSL twist and the JS deform must both come from that table, as now; no second copy of the maths. Pass uRoll wherever uPitch goes: the shadow pass, the lit pass, the pins and the probe.
   - Where REST applies: on Arrive only. The pose blends REST → front-on with the same (1 − exit) factor already used for turn and nod, so Measure stays front-on with its ±0.3 yaw and ±0.06 pitch pointer range, and the six pins keep their current checks. The docks (shelf, roles, aside, letter) do not change.
   - Pointer: unchanged formulas. With the pointer active, yaw and pitch follow the pointer as now (the full ±1.25 and ±0.16), and roll eases to 0. Before the first pointer move of the visit, and whenever idle (3.4 s with no move), the targets are REST.
   - Idle: replace the ±0.9 sweep and the ±0.05 nod with a statue's breath around REST: yaw REST.yaw ± 0.05 and pitch REST.pitch ± 0.012, sinusoidal, period 22 s, roll held at REST.roll. Same springs (ω 4.6).
   - Intro: the head stays at REST for the whole reveal and the scan band after it. Pointer moves during the reveal are recorded but take effect only once intro reaches 1. Replay does the same.
   - Readout: in the arrival block of src/content.ts, the idle word changes from "drifting" to "at rest". No other copy changes.
   - Lamp: keep the key light as it is unless the face checks below fail at REST. If they fail, you may move LIGHT.azimuth by up to ±0.3 rad, and nothing else. Report the value and the before and after numbers.
   - Still poster: regenerate public/media/bust-fallback.webp with the same pipeline in scripts/pack-bust.mjs, at REST (yaw, pitch and roll), with the default key light. Same pixel size and transparency as now. If pack-bust needs materials this machine does not have, stop item 2 at this step and report it blocked; do not hand-edit the image. After regenerating, run npm run verify again: verify-holding must still pass, including P12-0-fix's chest-to-floor and shoulder-fade checks, which read the poster at runtime.
   - Holding moiré: the holding page low-passes the poster with blur(1.8px) before it samples 3.6 px cells. That radius was tuned on the old poster (a ~2 px Bayer cell with a ~6 px beat grid). Measure the dot pitch of the new poster (for example the strongest high-frequency FFT peak in a 256 px chest patch) and put the measured number in the comment. Change the radius only if 1440 and 390 screenshots of the holding page show banding on the chest or neck. Include before and after holding screenshots in the report.

3. Prove the wake and the click ring in normal use.
   - First find out why they are invisible on the plain page. Reproduce my sequence above without ?isolate, pointer live and lamp live, and explain the cause in the report in plain words (for example: the trail is written but the pose change rewrites every cell anyway, or the trail decays by wall time and is gone within one 118 ms frame, or the composite drops the ring on a moving figure). Fix the cause, not the measurement.
   - Then add a probe method, available only with ?debug, that renders the current frame twice into an offscreen target, with the same pose, light, time, cell size and keep-outs: once as is, and once with the trail cleared and the ring count set to 0. Return the per-pixel difference. The page must stay on its normal path (no isolate flag, pointer following and lamp on).
   - New checks at 1440×900 on the plain page (/?debug, no isolate):
     a) Wake: settle the pointer at (470,460), wait for REST to be left and the pose to settle, then send the same 12 timestamped moves to x = 974 that wakePrint uses. On the first composited frame after the last move: ≥ 25% of painted pixels within 40 px of the path differ between the two renders, and ≤ 2% beyond 160 px. Then count frames, not milliseconds, until the trail is gone: ≤ 2% differ after 3 s, and report the frame count and the median frame time.
     b) Ring: settle, then click at (1100,300). Over the next 0.9 s, compare the two renders on every frame. In at least one frame, ≥ 20% of painted pixels inside the ring's 28 px band differ, and ≤ 2% of painted pixels outside the band differ. Lime pixels inside the band stay ≤ 2% of the band's painted pixels.
     c) Both with reduced motion: the stage is not mounted, so there is nothing to compare; assert that no canvas exists and that the click does not throw.
   - Keep the existing isolate checks. They test the shader alone; the new ones test what a visitor sees.

4. Checks that the rest pose changes. Update them, do not loosen them:
   - rest dial: needle = round(REST.yaw in degrees) = 36, nod indicator at round(REST.pitch / 0.16 × 8) px, ticks still −72, 0, 72; readout "Heading 036° · at rest".
   - A new check: before any pointer move, and again after 3.4 s idle followed by enough frames to settle (count them and report the count), the rendered yaw, pitch and roll are each within 0.002 rad of REST (allowing for the breath, compare against REST plus the breath at that frame's time).
   - The face checks run at REST: four-ink purity (other ≤ 1%), paper 45 – 72%, deep ≥ 2%, sun ≤ 3% in the face box; head 500 – 540 px chin to crown; no print inside the copy keep-outs; the names at least 16 px clear at 1024, 1280, 1440 and 1920 wide.
   - The rim band check runs at REST and at yaw ±0.8 instead of 0 and ±0.8.
   - Pins: at Measure (front-on) unchanged. Add one corner pair with roll at REST to prove that roll passes through deform to the pins (≤ 1.5 px).
   - Each new or changed check must be shown to fail when its fix is undone (say how, in the report).

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks green on your last push. Any check with a time limit counts frames, or applies its millisecond limit only when the median frame is ≤ 33 ms.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion. Scroll the whole page forward and back. Screenshots outside the repo, paths listed. Include: the rest pose on load; the eyes close-up at REST and at −72° (blank stone, no dark disc); a wake frame and a ring frame from the plain page; the new bust-fallback.webp.
- Do not deploy. Claude reviews, then the owner decides.
- Report per AGENTS.md §5, with the cause you found in item 3.
```

## P12-0-fix — Holding print, missing poster, share image

```text
You are the builder. Read AGENTS.md. Work on main. P12-H must be done and this machine must have a FRESH clone made after the history rewrite (never an old clone: see AGENTS.md and the P12-H report). P7-fix-b may run at the same time: it owns src/stage/**, so do not touch it.

Files you own: holding/, src/holding/**, scripts/verify-holding.mjs, public/og.jpg, new scripts/og.mjs, the "og" script in package.json.

FACTS (measured by Claude on db9d18a)
- public/media/bust-fallback.webp is 540×700. Its lowest opaque row is 643, so the bottom 56 px (8%) are transparent. Its shoulders are opaque at both side edges (alpha 255 at x = 0, 228 at x = 539).
- The holding page (src/holding/main.ts) samples that image at 3.6 CSS px cells inside .portrait. At 1440×900 the box is x 505–935, y 342–900, so the print ends about 45 px above the viewport bottom with a flat edge, and the shoulders stop in vertical cuts at x ≈ 505 and 935.
- bust-fallback.webp is already a fine dot screen. Re-screening it at 3.6 px cells puts a moiré grid on the chest and neck (visible at 1440 and 390).
- If bust-fallback.webp fails, the browser's broken-image icon and the alt text show at the top-left of the portrait box at every size.
- public/og.jpg (1200×630) reads "UC San Diego ? Class of 2027": the middle dot was lost when it was rendered, and no script in the repo can regenerate it.

DO (one commit per item)
1. Chest on the floor. At ≥ 900 px wide, the lowest printed dot sits within 4 px of the viewport bottom at every desktop size verify-holding checks. Find the source's lowest opaque row at runtime (do not hard-code 643) and ignore the empty band when you fit the source into the box. Keep the name gap and no-scroll checks passing. On phones the print fills its box to the box's bottom edge.
2. No box. Fade the print's alpha to zero across the outer part of the box on both sides (a smoothstep over about the outer 12% of the box width), so the shoulders dissolve instead of ending in a vertical cut. The head and neck stay untouched.
3. No moiré. Low-pass the source before it is sampled (for example a canvas filter blur of about one source dot pitch: measure the pitch), so only tone reaches the cells. The face must stay as readable as now: compare 1440 and 390 screenshots before and after.
4. Missing poster. If bust-fallback.webp fails (before or after the script runs), hide the image visually (opacity 0, not display:none or visibility:hidden) so no broken-image icon or stray alt text shows, and keep "Two-tone dotted portrait of Zhuoxi Chen" as the accessible name. The layout box stays.
5. Share image. Add scripts/og.mjs and "og": "node scripts/og.mjs" in package.json. It loads src/content.ts the way scripts/build-holding.mjs does, renders the 1200×630 card in the installed Playwright Chromium with the self-hosted Newsreader and Geist fonts (from node_modules/@fontsource*), and writes public/og.jpg (JPEG, ≤ 120 KB, no metadata). Keep today's layout, colours and lime dot. The kicker reads "UC San Diego · Class of 2027" with a real middle dot. Every string comes from content.ts. No photo, scan or ghost on the card. No new dependency. Not part of npm run verify.
6. Checks in scripts/verify-holding.mjs, at the sizes it already uses:
   - lowest printed dot within 4 px of the viewport bottom at 900×700, 1024×768, 1280×800, 1440×900 and 1920×1080 (read the canvas pixels);
   - mean ink alpha in the outer 6% of the box width is below a quarter of the mean in the central 30%, over the same rows;
   - with bust-fallback.webp blocked: the img has computed opacity 0, its accessible name is unchanged, and there are no page errors.

ACCEPTANCE
- npm run verify passes, and each new check fails when you undo its fix (say how you tried this).
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, with and without the poster. Screenshots outside the repo; list their paths.
- Attach the new og.jpg to the report.
- Do not redeploy. The owner does that after Claude's review.
- Report per AGENTS.md §5.
```

## P7 — Final bust → live dithered bust (failed review; see P7-fix)

**Resumed 2 Dec 2026 (owner decision).** The bust is settled: `head-final-grey.glb` in the private repo `ZhuoxiChen09/site-materials`. Run this on a machine whose git login can read that repo (the owner's PC), or with `MATERIALS_TOKEN` set. Blender 4.x is needed for step 1.

```text
Read AGENTS.md first, then docs/PRD-v3.md §3 (Experience turn), §4 (budgets), §5.2 (preparation) and §11 D2. Then run:

  git pull --rebase
  npm ci
  npm run materials:sync

and read materials/scan/SCAN-NOTES.md (it comes from the private repo). The input is materials/scan/head-final-grey.glb. If it is missing, STOP and tell the owner (see docs/OWNER-MATERIALS.md §1).

FACTS ABOUT THE INPUT (from SCAN-NOTES.md)
- Grey geometry only, no texture. 926,775 verts, 1,853,606 tris, watertight, about 32 MB.
- Metres, Y up, the face points +z, head midline x ≈ 0.063, crown y ≈ 0.973. Head and shoulders in a crew-neck T-shirt.
- The hair is fine strand geometry all round; the back of the head is complete.
- The owner chose every shape on it: a 6% jaw slim, closed lips, levelled shoulders, the hairstyle. Do NOT reshape, mirror, symmetrise or smooth the face or hair beyond what decimation needs. Do NOT invent features.

GOAL
Replace the still with the owner's bust as the stage's print source (PRD-v3 R1): one live, lit mesh printed as halftone dots, turning a few degrees per Experience role, with the six pins riding 3D anchors.

RULES THAT MATTER HERE (AGENTS.md)
- materials/** and every raw mesh stay out of git. Only processed outputs go in public/media/. npm run verify includes verify-public, which fails if a raw file or a byte copy of one would be deployed. Never weaken it.
- three stays 0.187.x. No new runtime dependency. No animation library. One rAF loop; per-frame work writes uniforms and styles, never React state.
- Keep the portrait alt text and the DOM equivalents. Canvases stay aria-hidden.
- Reduced motion, viewports under 900 px and any load failure give the still layout.
- Budgets: bust.bin ≤ 1.8 MB; first load before interaction ≤ 4 MB; any file ≤ 6 MB.

BUILD (one commit per numbered item)
1. scripts/scan/prepare.py (Blender, `blender -b -P scripts/scan/prepare.py -- <in> <out-dir>`):
   - import the GLB; crop at mid-chest (keep the collar for the collar anchors);
   - normalise: chin-to-crown = 1, eye line at y = 0, the face toward −z (rotate 180° about Y; this is a rotation, not a mirror);
   - decimate to 120–180k tris with quadric (Collapse) decimation, preserving boundaries. No voxel remesh, and no smoothing of the hair. Then render a check: the hair clumps and the hairline must still read at print scale. If they don't, raise the triangle count inside the budget;
   - bake AO and cavity into vertex colours;
   - choose six anchor vertices (L/R temple, L/R cheekbone, L/R collar on the T-shirt neckline) and write their positions and normals;
   - export materials/scan/head-clean.ply and materials/scan/anchors.json. Record the exact Blender version in the script header.
2. scripts/pack-bust.mjs (Node, no new dependency):
   - quantise positions to u16 within the bounds; oct-encode normals to i16×2; AO and cavity as u8×2; Morton-sort the triangles; u32 indices; gzip;
   - write public/media/bust.bin (≤ 1.8 MB) and public/media/bust.json (bounds, anchors {p, n}, framing, yaw limits). The back is complete, so the yaw limits are symmetric: start at ±0.5 rad and tune to the Experience turn;
   - render public/media/bust-fallback.webp through the same print look as the still.
3. src/stage/sources.ts gains a mesh source next to the still:
   - load bust.bin with a streamed fetch and progress; use DecompressionStream('gzip') only if the bytes start 1F 8B;
   - render a 2048 shadow map, then the lit figure at ONE PIXEL PER PRINT CELL, then the existing print pass. The print shader is shared, so the bust, the films and the still stay interchangeable;
   - head turn: a vertex-shader twist across the neck band, with the chest taking 0.36 of the turn, clamped to bust.json's yaw limits. The deform constants live in src/stage/deform.ts and are injected into the GLSL string; the JS twin uses the same module.
4. src/stage/anchors.ts: the six pins use the 3D anchors, projected through the same view-projection and the same deform as the mesh. Visibility = smoothstep(0.08, 0.4, n·v). Labels dim to 0.42 and never vanish.
5. Fallbacks and checks:
   - no WebGL2, a mesh failure or a lost context → bust-fallback.webp through the same print (or the 2D fallback). Reduced motion and < 900 px keep the still layout;
   - extend scripts/verify-landing.mjs: bust.bin and bust.json exist and are within budget; the stage reports the mesh source on desktop and the still under reduced motion; the pins stay on their faces during a turn.

ACCEPTANCE
- npm run verify is green locally, and the GitHub checks are green.
- 60 fps on a mid laptop at 1440 (report the measured frame time).
- First load before interaction ≤ 4 MB (report the bytes).
- Pins stay on the same facial points while the head turns.
- The bust reads as the owner: compare it with materials/scan/previews/final-closeup.png. Same jaw, same hair; not mirrored.
- Browser pass per AGENTS.md (1440×900, 1024×768, 390×844, reduced motion), scrolling forward and back. Save screenshots outside the repo and list their paths. Add a short screen recording of the turn if you can.
- Report in the AGENTS.md §5 format. Push to main only; never push materials/.
```

## M — Character by default (owner decision, 15 Dec 2026)

Written 15 Dec 2026, after launch. The owner wants a first visit to open on the **Character** instead of the **Specimen**. The runtime already supports both models everywhere: the opening animation has a Character ending (2.25 s, on the cartoon), the header switch, the readout, the still posters and Measure all handle Character. So this phase changes the default and the checks, not the behaviour.

**What Claude found while writing this (on `cfd7774`):**
- The default is decided in four places, each written as "stored value is `character`, otherwise `specimen`": the pre-paint script in `src/prerender.tsx`, the `sync()` fallback in `src/components/Header.tsx`, `selectedModel()` and the server snapshot of `useModel()` in `src/stage/model.ts`.
- `chooseModel()` stores a choice only when the visitor clicks. Visitors who never clicked have nothing stored, so they get the new default.
- Most landing, pass, hero and stage checks start from a fresh profile and assume the Specimen. They will fail until they say which model they test.
- Measure keeps the bust: the pins sit on the mesh, and `Stage.ts` already shows the bust in Measure whatever model is chosen. That stays.

```text
You are the builder. Phase: M — Character by default. Do not deploy.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09.github.io.)
- Run: git pull --rebase   (main must contain Claude's commit "Brief M: Character by default")
- Run: npm ci
- Read AGENTS.md in full, then docs/UPGRADE-PLAN.md, section "M", in full, then the P12a, P12b and P12c sections for how the two models and the opening work.
- No Scrolltide prompt is needed.

FILES YOU OWN
- src/stage/model.ts, the pre-paint lines in src/prerender.tsx, the sync() fallback in src/components/Header.tsx, the model and pass parts of src/stage/Stage.ts and src/stage/pass.ts only if item 1 needs them.
- Every check script, but only to say which model a check tests and to add the item 2 checks.
- docs/PRD-v3.md: one line where the two models are described.

HOLDS
- Never run the deploy workflow. The live site stays on a73b893 until Claude reviews and the owner asks for a deploy.
- No new dependency. No change to the prints, the motion, the opening's timing, a locked constant or any copy in src/content.ts.
- The portrait alt text stays "Two-tone dotted portrait of Zhuoxi Chen".
- A visitor's stored choice always wins, in both directions.

ITEMS (one commit each; main must not go red: reproduce any CI failure locally before pushing a fix)

1. One default. Add `export const defaultModel: Model = 'character'` in src/stage/model.ts and use it in all four places that decide the default today: the pre-paint script (build it from the constant, not a second literal), the Header sync() fallback, selectedModel() and the useModel() server snapshot. When nothing is stored, or storage throws, the page is Character. A stored 'specimen' gives the Specimen. The prerendered HTML must match a first visit: the header switch has Character pressed before any script runs, and hydration does not flip it. In the still layout (phones, reduced motion, no WebGL2), the first paint shows the Character poster and does not download a Specimen poster as well.

2. Checks for the new default. From a fresh profile with nothing stored, at 1440×900, 1024×768, 390×844 and 1440 with reduced motion:
   - <html data-model="character"> before hydration and after it, and Character pressed in the header;
   - the hero shows the Character print (motion) or the Character poster (still), with no Specimen frame in between;
   - the readout's Output reads p(character) 1.00 and the dial line reads the Character idle text;
   - the automatic opening ends on the cartoon at 2.25 s and the print that follows matches the normal Character rest print;
   - Measure still shows the bust with all six pins, and scrolling back up returns to the Character;
   - a stored 'specimen' still opens on the Specimen, with no Character frame first.
   Prove each new assertion fails when defaultModel is set back to 'specimen'.

3. Existing checks. Every check that tests the Specimen from a fresh profile now pins it with an init script, localStorage.setItem('portrait-model','specimen'), in the same place it already sets the "pass seen" key. Change nothing else in those checks: no threshold, no timing, no sampling. List every check you pinned in the report. A check that cannot pass on either model by pinning alone means the code changed behaviour: stop and ask.

4. Cost of the new first visit. Cold first visit to / at 1440×900 and 390×844, measured the way the L audit did (docs/PRD-v3.md §10, "Phase L audit"): bytes and requests, next to the L numbers. Lighthouse 12.8.2 on /, mobile and desktop, next to L. Performance, accessibility and best practices stay at 90 or above. If the Character makes the bust mesh load earlier than before, say so with numbers. Add a short "Phase M" block under the L audit in §10.

5. docs/PRD-v3.md: where the two models are introduced, add "A first visit opens on the Character; a stored choice wins (owner, 15 Dec 2026)."

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on every push without a rerun, and main was never left red.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion, from a fresh profile: the whole landing forward and back, then the same with 'specimen' stored. Screenshots outside the repo, paths listed.
- Do not deploy. Report per AGENTS.md §5, with the item 3 list and the item 4 numbers. Claude reviews, then the owner asks for the deploy.
```

**After M:** Claude reviews on `main`. The owner then asks for a deploy with target `site`, and Claude runs `scripts/smoke-browsers.mjs` against the live site.

## L-run — one persistent Codex session from L to launch-ready

Written 14 Dec 2026. Codex now has a persistent mode, so the owner asked for one prompt that carries the site from L to the point of launch in a single run. The owner is not adding new materials before launch. They want to see the finished site as a whole first.

**The owner's launch decisions (14 Dec 2026), which settle the three questions in L:**
1. **Aside rooms are hidden while empty.** A room with no items does not render. While all three are empty, the whole Aside section is gone. A room comes back on its own when the owner adds items. This is new item LA below.
2. **No Kling clips.** P8 and P9 wait until after launch. The covers stay the drawn schematics and the figure stays the print.
3. **No email.** `person.email` stays empty. `materials/inbox/contact-email.txt` exists on the owner's PC, left over from before 1 Dec, when the owner removed the address. It is **not** a request to show it. Never read it into the site.

**Who deploys:** Codex stops when the site is launch-ready and leaves a local preview running. Claude reviews. The owner runs the `site` deploy by hand. Codex never runs the deploy workflow.

**How it runs:** stages 0 – 4 in order, with no pause between them unless a stop condition below is met. Each stage ends with a short progress note in the Codex thread (stage, commits, gate result), not a full report. The full AGENTS.md §5 report comes once, at the end. If Claude's review then returns a fix list, it is added below as **L-fix**, and the owner pastes "Continue with L-fix" into the same Codex thread.

```text
You are the builder. Phase: L-run — L, the hidden empty Aside, a self-review and a launch-ready preview, in one persistent session. Do not deploy.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09.github.io.)
- Run: git pull --rebase   (main must contain Claude's commit "Brief L-run: one persistent session from L to launch-ready")
- Run: npm ci
- Read AGENTS.md in full. Then read docs/UPGRADE-PLAN.md: the sections "How Claude reviews a push", "L-run" and "L", all three in full. The L prompt's items 0–7 are part of this run; this prompt says in which order and adds to them. Read docs/PRD-v3.md §3.6 (the Aside plates), §7 and §10, README.md "Deployment", .github/workflows/pages.yml and scripts/verify-public.mjs.
- No Scrolltide prompt is needed.

HOW TO RUN
- Run stages 0 to 4 in order without waiting for me between them. After each stage, write a progress note of three to five lines in this thread (stage, commit hashes, gate result) and carry on.
- One commit per item. Push after each item or a small group of items. The pre-push hook runs the full gate (about 20 minutes): never bypass it, and never push --no-verify.
- Run git pull --rebase before each push. main must never be red on GitHub: if a run goes red, fixing it comes before anything else, and you reproduce the failure locally before pushing the fix.
- Keep a running log outside the repo (for example %TEMP%\l-run\log.md) with every number you measure, so the final report and the §10 audit block use the same figures.

STOP AND ASK ME (and do not guess) only if:
- a fix would change the look, the motion, a claim, a locked constant (AGENTS.md §3) or a dependency rule;
- a check can only pass by weakening it;
- the brief and the PRD disagree in a way this prompt does not settle;
- the same check fails three times in a row after three different fixes.
Write down what is blocked, carry on with whatever does not depend on it, and ask at the end of the stage.
Do NOT stop for: a slow gate, a flaky run you can reproduce and fix, a Lighthouse score you can fix in our own code, or choosing between two equal implementations.

HOLDS (for the whole run)
- Never run the "Deploy site to GitHub Pages" workflow, with either target. The holding page stays live.
- No new dependency. Installing Playwright's Firefox and WebKit browsers (npx playwright install firefox webkit) is allowed; it changes no package file.
- Use nothing from materials/. The owner is not supplying material before launch. Do not process materials/stills, materials/inbox/portrait or anything else there.
- person.email stays ''. materials/inbox/contact-email.txt exists but is NOT a request to show an email (the owner removed it on 1 Dec 2026). Do not open it.
- Every existing check stays. A check that changes because of item LA changes in that commit, and the commit message says why (AGENTS.md §4).
- The owner's real photo never appears; ghost.png (16×21) is the only photo-derived file.

STAGE 0 — A deploy path the gate has tested
Do L item 0 exactly as written in the L prompt (the site target builds without materials, waits for a green "checks" run on the same commit, dry run from a fresh clone, README "Deployment" with launch and rollback).

STAGE 1 — Item LA: hide the empty Aside (owner decision, 14 Dec 2026)
Files you own for this item: src/components/Aside.tsx, src/components/EmptyRoom.tsx (remove it), the Study view in src/router.tsx, the aside and empty-room rules in src/index.css and src/stage/rooms.css, the aside dock handling in src/stage/Stage.ts and src/stage/engine/layout.ts, the aside block and AsideRoom type in src/content.ts, the Aside checks in scripts/verify-rooms.mjs, scripts/verify-character.mjs and scripts/verify-landing.mjs, and the Aside paragraph of docs/PRD-v3.md §3.6.
1. A room with no items does not render: no h3, no empty line, no blank print backs. When no room has items, the whole #aside section does not render: no heading, no lede, no 24 px mark, no [data-dock="aside"]. The prerendered HTML and the live page agree (no hydration mismatch, no flash of the section).
2. Remove the empty-state UI it leaves unused: EmptyRoom.tsx, its CSS, and the `empty` strings and field in content.ts. Keep `aside.lede`, the room titles and the RoomDeck path: they come back as soon as the owner adds an item.
3. The figure and the scroll story without the Aside: the Study frame ends with Education and hands straight to the Letter. The stage skips the missing aside dock with no jump, no console error and no blank band of page. Education is not stretched to fill the gap; check the frame at 1440×900, 1024×768, 390×844 and with reduced motion. The Character's text-clearance sweep still passes over every remaining section.
4. Checks. In the default build, assert that #aside and [data-dock="aside"] are absent and that no "will sit here" text is anywhere in dist. Keep the Aside coverage that exists today (the aside dock, its print, header clearance, the photo stack keys, the room fixtures): run those checks against a build or page that has the browser-only room fixture in scripts/verify-rooms.mjs, so a room with items is still tested end to end. If one of them cannot run on the fixture without a second full build, say so in the report and say how its coverage was kept. Prove each new assertion fails when the section is forced back on.
5. docs/PRD-v3.md §3.6, Aside: replace the three "Empty state" lines with one line: "A room with no items is not shown; while all three are empty, the Aside section is not shown (owner, 14 Dec 2026)." Leave the rest of the section as it is.

STAGE 2 — The final audit
Do L items 1 to 7 exactly as written in the L prompt, on the site as it is after stage 1: Lighthouse (1), keyboard and NVDA (2), contrast (3), budgets (4), scripts/smoke-browsers.mjs in Chromium, Firefox and WebKit (5), content and privacy over dist (6), and the "Phase L audit · <date>" block in docs/PRD-v3.md §10 (7). In item 6, also confirm that dist contains no "will sit here" text and no #aside. In item 2, re-check the tab order from Education to the Letter now that the Aside is gone.

STAGE 3 — Self-review as Claude will review it
Pull main and run npm ci && npm run verify on a clean install. Then do the browser pass from "How Claude reviews a push" at 1440×900, 1024×768, 390×844 and 1440×900 with reduced motion: scroll the whole landing forward and back, then one case, /cv and /nope. Check each of the six review conditions in that section and write them down as pass or fail, with evidence. Fix every fail you can within the HOLDS and STOP rules, then run this stage again. Run it at most three times; whatever still fails after the third run goes in the report as open.

STAGE 4 — Launch-ready, and stop
1. A tour for the owner: build dist and take full-viewport screenshots of every landing beat in order (Arrive, the forward pass at its start, middle and end, Measure, the sheet, the shelf, the index, the dive into one specimen, Experience, Education, the Letter), then one case page, /cv and /nope. Do this at 1440×900 and 390×844. Save them outside the repo as %TEMP%\l-run\tour\<width>\NN-<beat>.png, numbered in scroll order.
2. A local preview the owner can open: serve dist the way Pages serves it (unknown paths answer 404 with 404.html as the body, as in scripts/verify-holding.mjs) at http://localhost:4173, and leave it running. If a small "preview:pages" script in package.json makes this one command, add it in its own commit; otherwise give the exact command in the report.
3. Final check: GitHub "checks" is green on your last push without a rerun, git status is clean, and the holding page is still what https://zhuoxichen09.github.io serves.
4. Write the report per AGENTS.md §5, plus: every number from L items 0–7 next to the C2 numbers, each fix with its before and after, the stage 3 table of six conditions, the tour folder and the preview URL, and a list of anything open or deferred. Then stop. Do not deploy. Claude reviews, then the owner launches.

ACCEPTANCE
- npm run verify passes on a clean install; GitHub checks are green on every push without a rerun, and main was never left red.
- Item LA: no empty room and no empty Aside anywhere in dist, at any size, in any motion mode; the stage and the Study frame have no gap or jump; the Aside checks still run on a room with items.
- L items 0–7 are done as the L prompt asks, with numbers.
- The deploy workflow was not run. person.email is ''. Nothing from materials/ was used.
- The report, the tour screenshots and the running preview are ready for the owner.
```

**After L-run:**
1. The owner tells Claude "L-run is done". Claude reviews on `main` (gate, the four-size browser pass, the tour) and marks L done or writes **L-fix** below.
2. The owner looks at the tour and the local preview, then runs Actions → "Deploy site to GitHub Pages" → Run workflow on `main` → target `site`. The run waits for green checks.
3. The owner tells Claude "launched". Claude runs `scripts/smoke-browsers.mjs` against https://zhuoxichen09.github.io and checks the live site in a browser.
4. If anything is wrong, the owner reruns the workflow with target `holding` to roll back.

## L — Final QA and launch

Written 13 Dec 2026. Every code phase is done (P11c reviewed on `48627b6`). L checks the finished site once more and makes the deploy path safe. Then the owner decides and launches. Codex builds and reports, Claude reviews, and only the owner runs the deploy with target `site`. L replaces the old P10 prompt; P8 and P9 can still follow after launch.

**What Claude found while writing this (on `d587b7b`):**
- **The site deploy would fail.** In `.github/workflows/pages.yml`, the `site` target runs `npm run materials:sync`, and `scripts/materials-sync.mjs` exits with an error when `MATERIALS_TOKEN` is not set. The repository has no Actions secrets (none at repository level, none in the `github-pages` environment).
- **The site needs nothing from `materials/` today.** `materials/kling/` is empty, and every built file is in `public/media/` (2,529,174 bytes against the 25 MB budget). The gate builds without materials. So a deploy that syncs materials would publish a build the gate never tested.
- **Claude's decision, which the owner can overrule:** the `site` deploy builds without materials, exactly as the gate does. P8 and P9 process their clips into `public/media/` on the owner's PC (AGENTS.md §3), so nothing is lost. The alternative is for the owner to add a `MATERIALS_TOKEN` secret and keep the step; say so before Codex starts.
- **Not tested outside Chromium.** Every check and review so far ran in Chromium. Firefox and Safari (WebKit) have never loaded the site.
- **Already right:** the share image (`og.jpg`, the name on green, no photo), `robots.txt` and the sitemap (`/`, six cases, `/cv`). The entry chunk is 329,946 bytes (107,042 gzip).

**The owner's launch decisions** (answered on 14 Dec 2026: the Aside is hidden while empty, no Kling clips, no email; see L-run above):
1. **Aside rooms:** the landing shows the three empty rooms with their `empty` lines ("Photographs will sit here.", and so on). Launch like that, supply items in `materials/inbox/`, or ask for a small phase that hides empty rooms.
2. **Kling clips:** launch without P8 and P9. The covers stay the drawn schematics and the figure stays the print. The clips can follow later.
3. **No email:** `person.email` stays empty, and contact is LinkedIn and GitHub. Supply `materials/inbox/contact-email.txt` if you want one.

```text
You are the builder. Phase: L — final QA and a safe deploy path. Do not deploy.

SETUP (do this first)
- Work in C:\Users\chenz\OneDrive\Desktop\Github\zhuoxichen09.github.io on DC-Gaming, on main. (On DC-WORKING, use C:\Users\chenz\Desktop\Github\zhuoxichen09.github.io.)
- Run: git pull --rebase   (main must contain Claude's commit "Brief L: final QA and launch")
- Run: npm ci
- Read AGENTS.md in full. Then read docs/UPGRADE-PLAN.md, section "L", in full: this prompt is a copy of it, and the notes above it list what Claude found. Read docs/PRD-v3.md §7 and §10 (the C and C2 audit blocks are your baseline), README.md "Deployment", .github/workflows/pages.yml and scripts/verify-public.mjs.
- No Scrolltide prompt is needed.

FILES YOU OWN
- .github/workflows/pages.yml (the site target only), README.md "Deployment", docs/PRD-v3.md §10, a new scripts/smoke-browsers.mjs.
- Any fix the audit needs, listed in your report. If a fix would change the look, the motion, a claim, a locked constant or a dependency rule, stop and ask instead.

HOLDS
- Never run the deploy workflow, and never with target site. The holding target stays the default.
- No new dependency. Installing Playwright's Firefox and WebKit browsers (npx playwright install firefox webkit) is allowed. It changes no package file, and nothing it downloads is committed.
- Every existing check stays as it is.

ITEMS (one commit each; main must not go red: reproduce any CI failure locally before pushing a fix)

0. A deploy path the gate has tested.
   - In pages.yml, the site target no longer runs npm run materials:sync. It builds with npm run build, exactly as the gate does, and still runs verify-public on dist. The holding target is unchanged. Leave materials-sync.mjs itself as it is (owners use it on their own PCs).
   - The site target refuses to build unless the "checks" workflow concluded success on the same commit (query it with the workflow's GITHUB_TOKEN, adding actions: read to the build job's permissions). A red or missing run stops the deploy with a clear message.
   - Dry run on your PC: a fresh clone of main, npm ci, npm run build, node scripts/verify-public.mjs dist. Report dist's total size, its file count and its five largest files.
   - README "Deployment": how to launch (Actions → Deploy site to GitHub Pages → Run workflow on main → target site), that it waits for green checks, and how to roll back (run it again with target holding).

1. Lighthouse, mobile and desktop, on the built site served the way Pages serves it (status 404 with 404.html as the body, as in scripts/verify-holding.mjs), for /, /work/midi-composer, /cv and /nope. Use a fresh Chrome profile per run, and Lighthouse 12.8.2 as in C and C2 if you can (say which version you used). Fix anything below 90 for performance, accessibility or best practices that our code caused. For desktop /, say whether WebGL ran on hardware or in software.

2. Keyboard and screen reader on everything built since C2, in a normal Chrome window with NVDA:
   - Hero: the model card, "Let the model pick", the Output readout, the lens.
   - Opening: the Skip / Replay button and the status line under the dial. Neither the readout nor the status line may announce every change. At most they announce the start and the end; otherwise they hold static text.
   - Case pages: the cover pill, the evidence rail (aria-current), the read-along.
   - The Letter and the 404 page.
   Re-check the skip link, the header switch, the six proof links, the index, the shelf (Enter and Esc) and back. Focus is visible everywhere, including on green. Fix what fails.

3. Contrast on what is new since C2. Sample each resting text colour against its real rendered background, as C2 did:
   - the model card on the hero, at rest and with the head at both turn limits;
   - the status line;
   - the case caption band;
   - the read-along's resting colour;
   - the 404 page's text and link on green;
   - the Letter's copy beside the dotted wordmark.
   List each pair and its lowest ratio. Fix anything under 4.5:1 for body text or 3:1 for large type.

4. Budgets: the public/media total and its five largest files. Bytes and requests for a cold first visit (as in C2) to /, /work/midi-composer and /nope at 1440×900 and 390×844, and the entry chunk raw and gzip, each next to the C2 numbers.

5. Firefox and WebKit. scripts/smoke-browsers.mjs takes a base URL (default: the local Pages-style server) and runs Chromium, Firefox and WebKit, at 1440×900 and 390×844, through /, /work/midi-composer, /cv and /nope:
   - no page errors;
   - the h1 present;
   - on /: six proof links and six specimen links, and the film reaches either "on" or the still layout, never blank;
   - on the case: the title, the Question and the Limits;
   - a screenshot of each.
   It is not part of npm run verify (it stays out of the gate's time). Claude will run it against https://zhuoxichen09.github.io right after launch, so it must work against any base URL. Fix any failure in Firefox or WebKit that our code causes. If one browser cannot run WebGL2, the still layout must show.

6. Content and privacy over the built dist:
   - Every raster image in dist (media, og.jpg, posters, covers): list it with its size, and confirm none shows the owner's real photo. The only photo-derived file is ghost.png at 16×21.
   - No email address appears anywhere in dist. No link points to a private repository, and nothing names a Signalor tenant or shows a customer payload.
   - Every number visible on the landing and the six cases matches src/content.ts exactly (list them with their source).
   - Every external link answers (record the status; LinkedIn may answer 999 to automated requests, which is fine).
   - /cv prints in black and downloads as Zhuoxi-Chen-CV.pdf.
   - The sitemap lists exactly /, the six cases and /cv. robots.txt allows crawling. Every route has its title, description and og.jpg; the 404 is noindex.

7. docs/PRD-v3.md §10: add a "Phase L audit · <date>" block under C2 with the numbers from items 0–6, before and after any fix. Leave the C and C2 blocks as they are.

ACCEPTANCE
- npm run verify passes on a clean install. GitHub checks are green on your last push without a rerun, and main was not left red between pushes.
- Browser pass at 1440×900, 1024×768, 390×844 and 1440 with reduced motion: the whole landing forward and back, one case, /cv, /nope. Screenshots outside the repo, paths listed, including the item 5 screenshots per browser.
- Commit messages say what changed and why (AGENTS.md §4).
- Do not deploy. Claude reviews, then the owner decides and launches.
- Report per AGENTS.md §5, plus every number in items 0–6 and any fix, with its before and after.
```

**After L is marked done:**
1. The owner answers the three launch decisions above.
2. The owner runs Actions → "Deploy site to GitHub Pages" → Run workflow on `main` → target `site`.
3. The owner tells Claude "launched". Claude runs `scripts/smoke-browsers.mjs` against https://zhuoxichen09.github.io and checks the live site in a browser.
4. If anything is wrong, the owner reruns the workflow with target `holding` to roll back.

## P8 — Cover loops (needs `materials/kling/cover-*.mp4`)

Runs in Codex **on the owner's PC**, because `materials/` is not in git. Needs ffmpeg (`winget install Gyan.FFmpeg` on Windows).

```text
You are the builder. Read AGENTS.md, docs/PRD-v3.md §6.3–6.4 and docs/OWNER-MATERIALS.md. Work on main. Check that the six cover MP4s exist in materials/kling/. Process only the ones present and list the missing ones.
Before encoding, look at each clip: if one shows readable text, numbers, a real slide photo, or a visible jump at the loop point, do not use it; list it for the owner to regenerate.

BUILD
1. scripts/media.mjs (ffmpeg). For each cover:
   - 1024² loop MP4: libx264, crf 23, -preset slow, yuv420p, +faststart, no audio, ≤1.2 MB;
   - a 4:5 phone crop MP4, ≤0.7 MB;
   - a first-frame poster WebP;
   - a 112px thumbnail WebP.
   Write them to public/media/.
2. Confirm that the P4 hooks pick them up: the front shelf face plays its loop as a VideoTexture; the phone and reduced-motion plates show posters (paused); thumbnails go in the index row.
3. Only the visible or front video plays. Pause off screen and when the tab is hidden.
4. If P11a is done, confirm the case-page pill plays the same loop (desktop) and shows the poster (still layout).

ACCEPTANCE
- Total cover media ≤ 8 MB. Signalor footage shows no readable text or names. npm run verify passes. Report per AGENTS.md §5 with screenshots of the shelf front face, one phone plate and one case pill.
```

## P9 — Identity clips (needs a D1-approved still + Kling A and E)

Runs in Codex **on the owner's PC**, because `materials/` is not in git. The owner only saves the MP4s; Codex extracts the last frame itself.

```text
You are the builder. Read AGENTS.md and docs/PRD-v3.md §3.3, §3.7, §6.1–6.2. Work on main. Check that the owner has approved a source still in writing (docs/PRD-v3.md §11 or the owner's message). Check for materials/kling/arrive.mp4 and contact.mp4 (turn.mp4 and walk.mp4 are optional). Process only what is present.
If materials/kling/contact-last.png is missing, make it yourself:
  ffmpeg -sseof -0.1 -i materials/kling/contact.mp4 -frames:v 1 -update 1 materials/kling/contact-last.png

BUILD
1. Clip A → a frame sequence (24fps, 1600w WebP desktop, 810×1080 phone crop) via scripts/media.mjs. In P3's sheet beat, drive uFront from −0.25 to 1.25 so the dissolved dots paint back, bottom-up with a ragged edge, into clip A's first frame. Scrub with the Cold Club chaser: step = max(FPS·1.25, |diff|·3.2)·dt.
2. Clip E → contact.mp4 (loop encode settings, no loop), contact-last.webp, and contact-cut.webp (alpha cutout of the last frame; use rembg or Blender compositing and document the tool). P6's hooks then play it once and hold, with the cutout above the wordmark.
3. Optional: track faces in A and E with MediaPipe Face Landmarker into public/media/track-*.json ([x%, y%, scale] per frame) if pins ever ride the film.
4. Everything passes through the print shader (R1).
5. If turn.mp4 (clip D) is present: use it for the Experience figure's turn between roles (PRD-v3 §3.6), scrubbed by the active row instead of the scan bust.

ACCEPTANCE
- No visible seam at the held last frame. Motion media total ≤ 25 MB. npm run verify passes. Report per AGENTS.md §5 with screenshots of the paint-back (three frames) and the held Letter frame.
```

## P10 — QA, performance, accessibility, launch (replaced)

Replaced by phase **C** (QA now) and phase **L** (launch). Phase L = re-run phase C's checks on the finished site, then the owner runs the deploy workflow with target `site`. The original prompt is kept below for reference.

```text
Read AGENTS.md and docs/PRD-v3.md §7 and §10.

DO
1. Run Lighthouse (mobile and desktop) on the built site and fix anything below 90 for performance, accessibility or best practices that your work caused.
2. Keyboard-only pass: skip link, header, pins, index, shelf (Enter/Esc), case page, back. Screen-reader spot check: the figure's alt text, canvases aria-hidden, pins announced as links.
3. Check contrast for every resting text colour.
4. Check the media budget (script it in scripts/template-check.mjs: fail if public/media exceeds the PRD-v3 §4 budget).
5. Check /cv prints in black with the PDF named Zhuoxi-Chen-CV.pdf.
6. Update docs/PRD-v3.md §10 checkboxes. Open a PR "Launch v3".

ACCEPTANCE
- All checks green. A short list of anything deferred, with the reason.
```

---

## Done phases (history)

The prompts below were run and merged. Keep them for context; do not run them again.

## P0 — Baseline (done)

Done in the cloud session on 30 November 2026:

- `claude/funny-einstein-porfec` was merged into `main`. It contains:
  - the step-1 persistent figure (not deployed yet: the Pages workflow is disabled in GitHub Actions; the owner re-enables it when ready);
  - `docs/PRD-v3.md`;
  - the v3 design draft.
- Added `AGENTS.md` and `CLAUDE.md`.
- Added `scripts/verify-landing.mjs`, with `playwright@1.63.0` as a dev dependency.
- `npm run check`, `npm run lint`, `npm run build` and `node scripts/verify-landing.mjs` all pass on `main`.

---

## P1 — Stage and halftone print, Arrive layout

```text
You are working on ZhuoxiChen09/zhuoxichen09.github.io. Read AGENTS.md and follow it exactly. Then read docs/PRD-v3.md §2 (R1, R2), §3.1, §4 and §7. Serve docs/design-review and study /v3/ (hero only) before writing code.

GOAL
Replace today's fixed <img> figure (src/engine/Film.ts) with ONE fixed stage canvas that prints the figure as a two-tone halftone, using the current still public/media/portrait-still.webp as its texture source. Rebuild the Arrive scene to the v3 draft composition.

BUILD
1. src/stage/: Stage.ts (one canvas, position:fixed, aria-hidden, one rAF loop, dpr cap 1.5 desktop / 2 phone), print.ts (the print shader), sources.ts (a "source" interface: still image now; video and mesh later), scenes.ts (scroll progress per scene: p = clamp(-rect.top / (rect.height - innerHeight))).
   - Use three 0.187 (ShaderMaterial + fullscreen quad) or raw WebGL2. No new dependencies.
   - Print pass: paper (#e9e3d0) round dots on transparent so the page's bottle green shows through. Dot radius ∝ sqrt(tone) at cell uCell ≈ 3.6 CSS px. Bayer 4×4 only jitters the threshold. Deep-ink (#0d3523) only in the deepest shadow inside the figure. Lime (#d7f264) only on sparse rim highlights. Uniforms: uCell, uDissolve (0), uFront (unused yet), uWake (pointer wake, 0.55 s half-life), uYaw (fake parallax yaw on a still).
   - Pointer: the head yaws toward the pointer on a critically damped spring (ω 4.6). After 3.4 s idle it drifts on a slow sine. With reduced motion: static, yaw −0.24.
2. Arrive layout (src/components/HeroSlot.tsx + CSS), from the draft:
   - Bust centred at ~62vh.
   - "Zhuoxi" left of the head and "Chen" right of it. The eyebrow sits above "Zhuoxi". Headline + subhead from content.ts go under "Chen", first line italic.
   - Definition block top-left. Lede + seeking + the two CTAs bottom-left.
   - Fig. caption + dial + live heading readout bottom-right.
   Add any new strings (definition word, gloss, figure caption, dial text) to src/content.ts; ask the owner if you need wording beyond what's in the draft. The h1 must still contain "Zhuoxi Chen" for screen readers (visually split is fine; use aria-hidden on the duplicate).
3. Keep the scene registry and ids (arrive, measure, shelf, roles, study, letter). The stage docks into each scene's slot the way Film.ts does today, so later scenes still show the figure (keep today's dock behaviour for scenes not yet redesigned).
4. "Still" mode (phone <900px, reduced motion, WebGL2 unavailable, or context lost): no fixed canvas. Each scene shows the still in flow, printed by a 2D-canvas fallback (see the draft's paintBust) or simply the WebP. Everything in normal flow, as in the draft's .still layout.
5. Remove dead code from Film.ts once the stage replaces it. Keep the arrive/cross <video> hooks inside #portrait-mount so scripts/template-check.mjs keeps passing (or update the checker in the same commit if the stage owns video now; explain why).

ACCEPTANCE
- Desktop 1440 and 1024: the hero matches the draft's first screen. The head follows the pointer. No text overlaps the bust.
- 390 px and reduced motion: in-flow layout; name, lede, CTAs and poster all readable.
- One WebGL context on the landing (check with the browser devtools or by counting canvases).
- npm run check, npm run lint, npm run build and node scripts/verify-landing.mjs all pass.
- Report per AGENTS.md §5 with screenshots at 1440, 1024, 390 and reduced motion.
```

## P2 — Measure: six pins on the figure

```text
Read AGENTS.md (rules) and docs/PRD-v3.md §3.2 and §4 "Pins". P1 must be merged.

GOAL
Arrive and Measure become ONE pinned stage (~420svh total, shared with P3). Over progress 0.08–0.28 the name halves slide to the gutters and fade, and the definition, lede and caption fade. Over 0.24–0.60 six proof readings draw leaders onto points on the figure.

BUILD
1. src/components/Proof.tsx becomes the pin layer:
   - six real <a> from content.proof (same hrefs as now);
   - each shows a mono label, a serif value and a qualifier;
   - labels sit fixed in the left and right gutters (three per side), as in the draft.
2. One <svg> overlay (aria-hidden) draws, per pin: a leader from the label edge (with a 26px horizontal stub) to the anchor, a lime ring (r 5.5, stroke 1.2) and a paper dot (r 1.6). Leaders grow in order during the beat.
3. Anchors: today the source is a still, so anchors are (u,v) in image space. Map them to screen with object-fit/cover math (Katana's coverRect) against the stage's figure rect, then apply the same fake yaw parallax the print uses. Put the anchor list in src/stage/anchors.ts:
   - 66.3% → left temple; 0.637 → left cheekbone; ~58% → left collar;
   - 796 → right temple; 6 → right cheek; 7 → right collar.
   Design the module so P7 can swap in 3D anchors (position + normal → projected, visibility = smoothstep(0.08,0.4,n·v)) without touching Proof.tsx.
4. Labels dim to 42% when their anchor faces away (always 100% on a still). They never disappear.
5. Bottom readout: "Selected evidence · 6 readings · each pin opens its source" (string in content.ts).
6. Still mode: no leaders. The readings render as a 3-column (desktop reduced motion) or 2-column (390) list under the name, as in the draft.

ACCEPTANCE
- Scroll forward and back: the beats are reversible and smooth, with no jumps.
- Every pin is focusable and opens its href.
- verify-landing passes (it checks the six values as links).
- Screenshots at progress 0, 0.3 and 0.6, plus 390 and reduced motion. Report per AGENTS.md §5.
```

## P3 — Measure → Specimens: sheet and dissolve

```text
Read AGENTS.md and docs/PRD-v3.md §3.3. P2 must be merged.

GOAL
The last part of the pinned stage (progress 0.70–1.00): the Specimens section arrives as a paper sheet that slides UP OVER the still-pinned stage (Cold Club), while the figure breaks into its own halftone dots (Grana-style dissolve).

BUILD
1. The Specimens section wrapper gets margin-top:-100svh, a 28px rounded top, z-index above the stage and a soft top shadow. Its own content starts below the curve.
2. As the sheet rises: the stage dims to about 65% brightness and scales to 0.94, and uDissolve goes 0→1 (cell size grows up to 4×, and seeded dots fall 60–480px and drift sideways). Do it all in the print shader with no extra canvas.
3. Reverse scroll reassembles the figure exactly.
4. Leave uFront (paint-back) wired but unused. P9 uses it.
5. Still mode: no overlap. The sheet is just the next section with no negative margin.

ACCEPTANCE
- No content of either section is ever covered while the reader would need it: the pins are gone before the sheet covers them.
- Header tone switches to paper over the sheet (existing behaviour after scrollY>20 stays).
- verify-landing passes. Screenshots at 0.7, 0.85 and 1.0.
```

## P4 — Specimens: the Sable shelf with index, data sheet and scroll runway

```text
Read AGENTS.md and docs/PRD-v3.md §3.4. P3 should be merged; P4 may start in parallel if you avoid touching src/stage beyond reading its public API.

GOAL
Keep the Sable shelf and its dive exactly (Archive.ts constants are LOCKED and checked). Wrap it with:
(a) an always-visible index row;
(b) a data sheet that follows the front item;
(c) a pinned scroll runway, so page scroll chooses the front item.

BUILD
1. Index row under "Selected work": six real <a href="/work/<slug>"> with a 64px cover thumbnail (from src/lib/covers.ts until loops exist), a mono "0N · <first evidence value>" and the title.
   - Hover or focus turns the shelf to that item.
   - A plain left click scrolls to that item's runway point and then runs the existing open/dive.
   - Modified clicks (new tab) behave as plain links.
2. Runway: pin the stage for 6 × 70svh. Front index i = round(p·5). Call the existing engine select(i) and let its spring animate; do NOT change the spring or constants. Page scroll is the single source of truth:
   - wheel over the canvas just scrolls the page (remove the canvas wheel capture);
   - drag, ←/→ and the pager buttons scroll the page to runwayTop + (i+0.5)/6·run.
3. Stage layout, desktop:
   - left ~38%: the data sheet — specimen no. + a small figure stamp (the stage's figure docks here; Vesper dock λ14 position/scale, λ9 rotation), the title with the existing RollText, the Question, two evidence values as text, "Open case →" (link) and "GitHub ↗" as a SIBLING link;
   - right ~62%: the canvas.
   You may change the face-out angle and neighbour tilt so two neighbours show ~55% of their covers. Do NOT change DIVE_AT, DIVE_LEN, CLOSE_END, RING, PULL or the spring.
4. The front case face can take a video texture later (P8). Add the hook now: if /media/cover-<name>.mp4 exists (vite __MEDIA__), use a THREE.VideoTexture on the front face only, otherwise the poster.
5. Return path: opening and closing must land on the same front object at the same runway point (verify-landing checks this).
6. <640px and reduced motion: no WebGL shelf. The index becomes a list, and each specimen is a stacked plate (cover poster 4:5 above the sheet). Links go straight to the case. Pause the archive render loop and videos when the section is off screen.

ACCEPTANCE
- Recruiter test: on arrival at #specimens, all six titles and numbers are readable without interaction.
- Scrolling turns the shelf one item per ~70svh. Back and forward work, and round trips pass in verify-landing.
- npm run check passes unchanged. Report with screenshots at items 1, 3 and 6, plus 390 and reduced motion.
```

## P5 — Experience, Education and Aside rooms

```text
Read AGENTS.md and docs/PRD-v3.md §3.6 carefully, including its "what breaks always readable" list. P1 must be merged.

GOAL
Build three rooms from plain DOM and CSS: an Experience ledger with a sticky figure (Team Roster + Step Path margin rule), an Education diploma plate, and Aside rooms (Photo Stack for Pictures; plain lists for Notes and Lines) with designed EMPTY states.

BUILD
1. Experience:
   - Ledger rows from content.experience: index, org, title, dates (mono, right-aligned), bullets always shown.
   - Active row = the row nearest 40% of viewport height, via IntersectionObserver or scroll math; hover and focus also set it.
   - Org name letter roll: per-letter spans, aria-hidden; full name in aria-label; 0.018s stagger, 0.5s cubic-bezier(.65,0,.35,1), ink → bottle green.
   - A 7px lime square marks the active row.
   - The stage figure docks to a sticky right rail with the caption "PLATE 0N / 07 — <org>". On a row change it turns ~5° and uCell gets +40% for 0.25s.
   - 1px dashed margin rule: 7px dash, 7px gap, kept in px.
2. Education: one plate with a small frontal seal of the figure (does not turn). A dashed line draws once from a 2023 dot to a lime 2027 dot (draw 1.8s; dot pop 0.45s cubic-bezier(.34,1.56,.64,1)). List school, dates, degrees, honors (7 small squares beside the real text), certificates and languages.
3. Aside: extend content.aside types as needed, with NO new items.
   - Pictures: photo stack with caption, count and prev/next buttons always visible.
   - Notes: card list.
   - Lines: quote list with source.
   - Empty states: three blank tilted print backs stamped "NO PRINTS FILED YET" (not interactive); one blank ruled sheet; two blank ruled quote slots — each with the existing `empty` string.
   - Rooms must render real items correctly when the owner adds them. Add one test fixture under scripts/, not in content.ts, to check that.
4. Entrance animations only after hydration and only with motion allowed. Without JS or with reduced motion, all text is visible at rest.
5. 390px: the figure is an 88px sticky stamp that never covers text. Dates stay on the first line. Rooms stack.

ACCEPTANCE
- All seven roles with dates and bullets are readable at rest at 1440, 1024 and 390 and with reduced motion.
- Contrast is ≥4.5:1 for body text in every resting state (no lime text on paper).
- verify-landing passes. Report with screenshots, including the empty Aside.
```

## P6 — Letter: wordmark and held figure

```text
Read AGENTS.md and docs/PRD-v3.md §3.7. P1 must be merged.

GOAL
The contact section, built as the Macaw handoff without the clip (it arrives in P9).

BUILD
1. A full-height bottle-green section. "Zhuoxi" and "Chen" are set huge (~16vw, Newsreader) and part as the section enters, using spring 60/18/0.6 or equivalent damping. The stage figure rises from the bottom edge between the halves and holds at rest.
2. Bottom-left: content.person.contact, then LinkedIn, GitHub, CV and the PDF link (only when __HAS_PDF__). Email only if person.email is set.
3. Bottom-right: a mono caption ("Fig. 3 — …", string in content.ts).
4. Hooks for P9: if /media/contact.mp4 + /media/contact-last.webp + /media/contact-cut.webp exist, play once on entry, hold the last frame, and lay the alpha cutout above the wordmark so the head sits in front of the letters. Otherwise show the print at rest.
5. Still mode: wordmark, then poster, then links, all in flow.

ACCEPTANCE
- All contact links work. Nothing overlaps at 1024 or 390. verify-landing passes. Report with screenshots.
```

## R1 — Refinement of P1 – P6 (from the 30 Nov 2026 review)

P1 – P6 were reviewed on 30 November 2026. All checks passed and the landing matched the draft at 1440, 1024 and 390. One bug (a hover on the project index scrolled the page) was fixed in PR #7 with a regression check. This phase fixes the smaller issues that review found. It needs no owner media and can run before P7 – P10.

```text
Read AGENTS.md and docs/PRD-v3.md. PR #7 (agent/fix-index-hover) must be merged first. Branch: agent/r1-refine. Keep each numbered item a separate commit.

GOAL
Fix the issues found in the P1 – P6 review without changing the design, any claim, any locked constant or any dependency. Where an item adds a check, the check must fail on today's main before your fix and pass after it. Say so in the report.

FIX
1. The name touches the figure at 1024.
   At 1024×768, the "i" of the large "Zhuoxi" touches the portrait's hair. AGENTS.md says no copy may sit behind the figure.
   - Keep a gap of at least 16px between each half of the name and the printed figure, at every width from 900 to 1440.
   - Add a verify-landing check: at 900, 1024, 1280 and 1440 wide (motion on, scroll 0), the bounding boxes of the visible name halves must sit at least 16px clear of the figure's dock rect (data-dock="arrive"). Report the smallest gap at each width.

2. Two titles at once on the shelf sheet.
   When the front project changes, RollText shows the outgoing and incoming titles over each other for most of the 0.5s roll, and a fast scroll through the runway can stack them or briefly show none (seen at 1440: "Leadsheet to audio" drawn over "ImageJ TH intensity").
   - The outgoing title must be clipped out before or while the incoming one rolls in, so at most one title can be read at any moment. If a new change arrives mid-roll, jump the current roll to its end, then start the new one.
   - Keep the per-letter stagger and timing from P4. Reduced motion: no roll, swap instantly (already the rule; confirm it).
   - Add a verify-landing check: scroll the runway from the first to the last project in six quick steps (about 80 ms apart). After each step, sample the sheet h3 and assert that at most one .roll layer has opacity > 0.1 inside the h3's clip box, and that the settled h3 text matches data-front.

3. Hard-coded glyphs in components.
   AGENTS.md: every visitor-facing string lives in src/content.ts. These arrows and marks are still hard-coded:
   - src/components/CasePage.tsx: "←" before ui.allWork, "↗" after case links, "→" after next.title
   - src/components/Experience.tsx: "↗" after role.link.label
   - src/components/NotFound.tsx: "→" after ui.viewWork
   - src/components/RoomDeck.tsx: "←" and "→" pager buttons
   - src/components/Specimens.tsx: "←" and "→" pager buttons, "↗" after also links
   Move them into content.ts. Reuse the existing letter.outbound and letter.download, or add one small `glyph` object (back, forward, outbound) and use it everywhere. Don't change what renders.
   - Extend scripts/template-check.mjs: fail if any .tsx under src/components contains a literal ← → ↗ ↓ outside an import or comment.

4. Lime budget is not checked.
   AGENTS.md allows lime #d7f264 on at most four elements per viewport, and nothing enforces it.
   - Add a verify-landing check at 1440×900 and 390×844: step through the landing one viewport at a time. At each stop, count visible elements whose computed color, background-color, border-color or outline-color is lime, plus SVG nodes whose stroke or fill is lime. Fail above 4 and print the stop and the elements.
   - If it fails today, fix the CSS (prefer dropping lime from decoration over text) and list what you changed.

5. The phone layout lists every project twice.
   In the still layout (under 900px, reduced motion, no WebGL), "Selected work" shows the six-item index and then the six full plates. The index and the plates both link to the case pages, so a phone reader scrolls past every project twice before reaching Experience.
   - In the still layout only, make each index entry a jump link to its plate (#plate-<slug>) rather than to /work/<slug>, so the index works as a table of contents. The plate's cover and title still open the case.
   - Do not change the live (motion) shelf. Update the verify-landing reduced-motion round trip if it relied on index hrefs.
   - Stop and ask the owner if PRD-v3 §3.5 or the v3 draft says the phone index must open cases directly.

6. The arrival check got weaker in P1.
   P1 replaced the template-check rule "only arrival seeks from scroll progress after the reduced-motion guard" with a still-image rule, because no arrival clip exists yet. That's correct for now, but nothing will restore the guard when P9 brings clips back.
   - In scripts/template-check.mjs, add: if src/ contains any `.currentTime =` assignment, the old guarded-scrub pattern must also be present (reduced-motion return before the seek, and exactly one seek site). Leave the P1 still rule in place.
   - Prove it with a throwaway local edit that adds an unguarded seek: the check must fail. Don't commit that edit.

7. Large Archive chunk.
   The build warns that Archive-*.js is 536 kB (135 kB gzip). It is already lazy-loaded, so the main concern is duplication.
   - Confirm three is bundled once (Archive chunk only) and not also in index-*.js. If it is duplicated, fix the import that pulls it into the main chunk.
   - Import only the three modules Archive.ts uses if that is a clean change. Don't raise chunkSizeWarningLimit to silence the warning. If the chunk is still over 500 kB after an honest attempt, say so in the report with the numbers.

8. Browser pass with the AGENTS.md list (1440×900, 1024×768, 390×844, and 1440 with reduced motion), scrolling the whole landing forward and back. Also check at 1440:
   - the figure docking into the Aside header: it must not sit under the fixed header or cover the "Aside" heading;
   - reload part-way down the page: the stage, pins and shelf state match the restored scroll position on the first frame (no flash of the opening).

DO NOT
- Change copy wording, claims, alt text, Archive constants, three's version or dependencies.
- Fill the Aside rooms or add media.
- Touch P7 – P9 hooks except as item 6 says.

ACCEPTANCE
- npm ci, npm run check, npm run lint, npm run build, node scripts/verify-landing.mjs and node scripts/verify-rooms.mjs all pass.
- Each new check (items 1, 2, 3, 4 and 6) is shown failing on main before its fix, or the report explains why it already passes.
- Report in the AGENTS.md §5 format with screenshot paths for 1024 (item 1), the shelf mid-change (item 2) and the phone index (item 5).
```
