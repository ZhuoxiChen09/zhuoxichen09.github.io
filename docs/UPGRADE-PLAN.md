# Upgrade plan: phases and copy-paste prompts

The owner (or a supervising agent) hands **one phase prompt at a time** to Codex, Cursor or Claude Code. Each prompt stands alone. Every agent first reads `AGENTS.md`, which sets the rules, and `docs/PRD-v3.md`, which describes what to build.

**Visual reference:** `docs/design-review/v3/index.html`. Serve it with `npx serve docs/design-review` and open `/v3/`.
**Owner inputs:** `docs/OWNER-MATERIALS.md`.

## Phase map

| Phase | What | Needs from owner | Blocked by |
| --- | --- | --- | --- |
| P0 | Baseline: branches merged, rules, checks | — | **done** (30 Nov 2026) |
| P1 | Stage and halftone print on the still; Arrive layout | — | P0 |
| P2 | Measure: six pins on the figure | — | P1 |
| P3 | Measure → Specimens: sheet and dissolve | — | P2 |
| P4 | Specimens: Sable shelf with index, sheet and runway | — | P3 (can run in parallel with P5 and P6) |
| P5 | Experience, Education and Aside rooms | — | P1 |
| P6 | Letter: wordmark and held figure | — | P1 |
| R1 | Refinement of P1 – P6 from the 30 Nov review | — | PR #7 merged |
| P7 | Phone scan → live dithered bust | `materials/scan/head-raw.glb` | P2 and the owner's scan |
| P8 | Cover loops on the shelf and plates | six Kling cover MP4s | P4 and the owner's clips |
| P9 | Identity clips: paint-back and Letter handoff | D1-approved still + Kling A and E | P3, P6 and the owner's clips |
| P10 | QA, performance, accessibility, launch | — | everything you want shipped |

Run P1 → P2 → P3 → P4 in order. P5 and P6 can follow P1 in parallel, on separate branches. P7 – P9 wait for owner media. R1 (refinement) needs nothing from the owner and can run as soon as PR #7 is merged.

---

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

## P7 — Phone scan → live dithered bust (needs `materials/scan/head-raw.glb`)

```text
Read AGENTS.md and docs/PRD-v3.md §5 and §4. Check that materials/scan/head-raw.glb (or .obj) exists. If not, STOP and tell the owner what is missing (see docs/OWNER-MATERIALS.md).

GOAL
Turn the owner's phone scan into a Heliotrope-style live bust that replaces the still as the stage's source, with the six pins riding 3D anchors.

BUILD
1. scripts/scan/prepare.py (Blender, run with `blender -b -P`):
   - crop at mid-chest;
   - normalise chin-to-crown = 1, eye line y = 0, facing −z;
   - Laplacian or Taubin smooth; voxel remesh ~1.5mm if non-manifold;
   - decimate to 120–180k tris;
   - bake AO + cavity to vertex colours;
   - export materials/scan/head-clean.ply plus the anchor vertex ids you choose: L/R temple, L/R cheekbone, L/R collar.
   Document the exact Blender version used.
2. scripts/pack-bust.mjs:
   - quantise positions to u16 in bounds; oct-encode normals to i16×2; AO + cavity as u8×2; Morton-sort triangles; u32 indices; gzip;
   - output public/media/bust.bin (≤1.8 MB) + public/media/bust.json (bounds, anchors {p, n}, framing, yaw limits);
   - render public/media/bust-fallback.webp.
3. src/stage/sources.ts gains a mesh source. Load bust.bin with streamed fetch and progress, and DecompressionStream('gzip') only if the bytes start 1F 8B.
   Render: a shadow map (2048), the lit figure at ONE PIXEL PER PRINT CELL, then the existing print pass.
   Head turn: a vertex-shader twist across the neck band, with the chest taking 0.36 of the turn. Yaw limits come from bust.json (cap the side where the scan's back is weak).
   The deform constants live in src/stage/deform.ts and are injected into the GLSL string; the JS twin uses the same module.
4. anchors.ts: 3D anchors projected through the same view-projection, with visibility = smoothstep(0.08,0.4,n·v). Labels dim to 0.42, never vanish.
5. Fallbacks: no WebGL2, mesh failure or context loss → bust-fallback.webp through the same print (or the 2D fallback).

ACCEPTANCE
- 60fps on a mid laptop at 1440 (report the measured frame time).
- First load before interaction ≤4 MB.
- Pins stay on the same facial points while the head turns.
- verify-landing passes. Screenshots plus a short screen recording if possible.
```

## P8 — Cover loops (needs `materials/kling/cover-*.mp4`)

```text
Read AGENTS.md, docs/PRD-v3.md §6.3–6.4 and docs/OWNER-MATERIALS.md. Check that the six cover MP4s exist in materials/kling/. Process only the ones present and list the missing ones.

BUILD
1. scripts/media.mjs (ffmpeg). For each cover:
   - 1024² loop MP4: libx264, crf 23, -preset slow, yuv420p, +faststart, no audio, ≤1.2 MB;
   - a 4:5 phone crop MP4, ≤0.7 MB;
   - a first-frame poster WebP;
   - a 112px thumbnail WebP.
   Write them to public/media/.
2. Confirm that the P4 hooks pick them up: the front shelf face plays its loop as a VideoTexture; the phone and reduced-motion plates show posters (paused); thumbnails go in the index row.
3. Only the visible or front video plays. Pause off screen and when the tab is hidden.

ACCEPTANCE
- Total cover media ≤ 8 MB. Signalor footage shows no readable text or names. verify-landing passes.
```

## P9 — Identity clips (needs a D1-approved still + Kling A and E)

```text
Read AGENTS.md and docs/PRD-v3.md §3.3, §3.7, §6.1–6.2. Check for materials/kling/arrive.mp4, contact.mp4 and contact-last.png. Process only what is present.

BUILD
1. Clip A → a frame sequence (24fps, 1600w WebP desktop, 810×1080 phone crop) via scripts/media.mjs. In P3's sheet beat, drive uFront from −0.25 to 1.25 so the dissolved dots paint back, bottom-up with a ragged edge, into clip A's first frame. Scrub with the Cold Club chaser: step = max(FPS·1.25, |diff|·3.2)·dt.
2. Clip E → contact.mp4 (loop encode settings, no loop), contact-last.webp, and contact-cut.webp (alpha cutout of the last frame; use rembg or Blender compositing and document the tool). P6's hooks then play it once and hold, with the cutout above the wordmark.
3. Optional: track faces in A and E with MediaPipe Face Landmarker into public/media/track-*.json ([x%, y%, scale] per frame) if pins ever ride the film.
4. Everything passes through the print shader (R1).

ACCEPTANCE
- No visible seam at the held last frame. Motion media total ≤ 25 MB. verify-landing passes.
```

## P10 — QA, performance, accessibility, launch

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
