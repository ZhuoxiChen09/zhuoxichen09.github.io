# AGENTS.md — rules for every coding agent on this repo

Codex, Cursor, Claude Code and any other agent: read this file first. It sets the rules. The phase prompts in `docs/UPGRADE-PLAN.md` say what to build. If a prompt and this file disagree, this file wins. If the owner's message in the current session disagrees with this file, the owner wins.

## 1. What this repo is

The personal site of **Zhuoxi (Derrick) Chen**, served at https://zhuoxichen09.github.io by GitHub Pages. **The full site launched on 15 Dec 2026.** Deploys are manual only (`.github/workflows/pages.yml`, "Run workflow"). Never run a deploy, with either target, unless the owner asks in your session. It serves two readers:

1. A 2027 new-grad ML / data / backend recruiter, who should reach the name, role, numbers, projects and CV in under a minute.
2. An MS/PhD reader, who opens a case and finds Question, Method, Evidence and Limits.

**Stack:** React 19, Vite, TypeScript, three `0.187.0`, `motion`, Tailwind 4. Routes: `/`, `/work/:slug`, 404. `/cv` and retired cases forward to a section of the home page.

## 2. Which document wins

1. The owner's latest instruction in your session.
2. **This file.**
3. `docs/PRD-v3.md`: the product spec for the landing, motion, media, scan and Kling work.
4. `docs/UPGRADE-PLAN.md`: phases, with one copy-paste prompt per phase.
5. `docs/OWNER-MATERIALS.md`: what the owner supplies and where it goes.
6. `docs/PRD.md`: still authoritative for case-page writing (§6), routes, `/cv`, SEO and content rules. Superseded for the landing, motion and media.
7. `docs/claude-handoff.md` and `docs/prompts/*`: history. Read them for context; do not follow them where they conflict with the files above.

The visual reference is `docs/design-review/v3/index.html`. Serve `docs/design-review/` and open `/v3/`. Match its composition, type scale and beats. Do not copy its throwaway draft code into `src/`.

## 3. Hard rules (never break these)

**Content and claims**
- The owner's real photo is never shown recognisably anywhere (site, share image, docs, repo). It exists only as public/media/ghost.png (16x21). The 3D scan print and the cartoon are allowed.
- Every visitor-facing string lives in `src/content.ts`. Do not hard-code copy in components.
- Do not invent or round claims. 0.663 stays 0.663. Do not add metrics, testimonials, an email address, employers or company sites. Case Limits are mandatory.
- Signalor: no customer data, tenant names, payloads or link to a private repo. ImageJ: no animal-identifying images.
- `person.email` stays empty. The owner removed the address on 1 Dec 2026. A `materials/inbox/contact-email.txt` left on a PC is not a request to show it: only the owner's message in your session can bring an email back.
- Owner decisions, 23 Dec 2026: Measure shows one comparison instead of six readings; the model card and compass are gone; no résumé file or résumé link is published; the Signalor entry stays general and names no internal systems; NoCrastination reads "Led a team of eight students".
- An Aside room with no items is not shown, and the Aside section is not shown while all three are empty (owner, 14 Dec 2026). Rooms fill only from items the owner supplies. Never fill them with stock or generated content.

**Dependencies and engine**
- No GSAP, no Lenis, no `next`. Do not add any animation or smooth-scroll library. Use native scroll, one `requestAnimationFrame` loop and `motion` where it already fits.
- three stays on `0.187.x`.
- **Archive constants are locked** in `src/engine/Archive.ts`: `DIVE_AT = 1.15`, `DIVE_LEN = 1.0`, `CLOSE_END = 1.75`, `RING = 3.6`, `PULL = 0.34`, spring `1 - Math.exp(-dt * 12)`. `scripts/template-check.mjs` enforces them.
- Per-frame animation writes styles, uniforms or canvas directly. Never update React state on every frame.
- One shared halftone print for the figure (PRD-v3 R1). Do not draw a substitute face in code. Do not change the portrait's alt text, "Two-tone dotted portrait of Zhuoxi Chen", unless the owner asks.

**Accessibility and fallbacks**
- Text is always readable: no copy may sit behind the figure or depend on the film to be read.
- `prefers-reduced-motion: reduce`, viewports under 900 px, and missing media all give the in-flow "still" layout: no pin, no scrub, no dissolve, posters only.
- Proof pins, specimen covers and index entries are real `<a>` links. The GitHub link is a sibling of the case link, never nested inside it. Canvases are `aria-hidden` and have DOM equivalents. Focus stays visible.
- Contrast is at least 4.5:1 for body text and 3:1 for large type. Lime `#d7f264` goes on at most four elements per viewport.

**Licensed sources and media**
- Scrolltide prompts and template source are **paid and licensed**. Never commit `vendor/scrolltide/**`, never paste template source or prompt text into the repo, and never add Scrolltide marketing MP4s. Implement from the mechanisms described in `docs/PRD-v3.md`.
- Read Scrolltide prompts through the Scrolltide MCP, or from `vendor/scrolltide/` after `npm run scrolltide:sync` (phase S). Read the whole prompt to learn the mechanism and its numbers. Then write our own code. Never paste a prompt's code or text into a tracked file: this repo is public, and the licence forbids redistributing a template "in part".
- `materials/**` is the owner's gitignored drop-off. Its source is the private repo `ZhuoxiChen09/site-materials`: fill it with `npm run materials:sync`. Never commit raw media here. `scripts/verify-public.mjs` (in `npm run verify` and `pages.yml`) fails if a raw file would be deployed. Built media goes to `public/media/` through `scripts/` (ffmpeg / pack-bust), within the PRD-v3 §4 budgets: all motion media ≤ 25 MB, any single file ≤ 6 MB.
- Do not generate images or video, and do not call Kling or any paid API, unless the owner says so in your session. Media is the owner's to produce (see `docs/OWNER-MATERIALS.md`).
- The strings `hero.mp4`, `r2.dev` and `covers.zip` must not appear in `src/`.

## 4. How to work

**Roles**
- **Codex is the builder.** It writes the code, runs the gate and pushes.
- **Claude is the designer and reviewer.** It writes each phase brief in `docs/UPGRADE-PLAN.md`, checks every push in a browser and writes fix lists. It does not write feature code.
- **The owner** supplies media and decisions, and is the only one who can launch.
- Cursor or any other agent works as a builder, under the same rules as Codex.

**One phase at a time.** Do exactly the phase prompt you were given. Do not start the next phase.

**Branch: `main` only**
- Everyone works on `main`. No feature branches and no PRs, unless the owner asks for one.
- Run `git pull --rebase` before you start and again before you push.
- Never force-push `main`. Never rewrite pushed history.
- If two agents work at once, each phase names the files it owns. Do not edit another running phase's files.

**The gate: nothing reaches `main` unless it passes**
- From a clean install, run:
  ```bash
  npm ci
  npm run verify
  ```
  `npm run verify` (added in phase B) runs `check`, `lint`, `build`, `verify-landing`, `verify-rooms`, `verify-archive-bundle`, `verify-holding` (from phase H on) and `verify-public` (no raw material in a deploy folder). Until phase B lands, run `npm run check`, `npm run lint`, `npm run build`, `node scripts/verify-landing.mjs`, `node scripts/verify-rooms.mjs` and `node scripts/verify-archive-bundle.mjs` one by one.
- The pre-push hook from phase B runs the same gate and blocks the push if it fails. Never bypass it. `git push --no-verify` is forbidden.
- GitHub runs the gate again on every push. If it is red on `main`, fixing it comes before any other work.
- Fix the cause of a failure. Never weaken, skip or delete a check to get green. If a check must change because a rule changed, change it in the same commit and say why.

**Commits:** small and logical. One commit per numbered item when a phase lists items. Messages say what changed and why, in plain English.

**Browser pass** for any visual change: desktop 1440×900, 1024×768, phone 390×844, and desktop with reduced motion. Scroll the whole page forward and back. Look at screenshots; don't just trust code. Save screenshots outside the repo and list their paths in the report.

**Review:** after you push a phase, Claude reviews it against the brief. A phase is done only when Claude marks it done in the phase map. Fix lists come back as a short follow-up phase (for example `H-fix`).

**Stop and ask the owner** when:
- a phase needs media that isn't in `materials/` or `public/media/`;
- you would need to change a claim, a locked constant or a dependency rule;
- the brief and the PRD disagree;
- a check can only pass by weakening it.
Work on what you can, and list what is blocked.

## 5. Report format (end of every phase)

```
Phase: <id and name>
Pushed: <commit hashes on main>
Changed: <files and one line each on what and why>
Gate: npm run verify ✓/✗ (each check; paste failures) · GitHub checks ✓/✗
Browser pass: desktop / 1024 / 390 / reduced motion: what you saw, with screenshot paths
Not done / blocked: <items, and what the owner must supply or decide>
```

## 6. Map of the code

- `src/content.ts`: all copy, specimens, proof, experience, education, aside.
- `src/router.tsx`: the landing scene registry, in order `arrive, measure, shelf, roles, study, letter`.
- `src/engine/Film.ts`: today's fixed figure and scene docking. It is replaced by `src/stage/` in phase P1.
- `src/engine/Archive.ts` + `src/components/Specimens.tsx`: the Sable shelf and dive.
- `src/components/*`: the scene components and case pages.
- `scripts/template-check.mjs`: the guard rails. `scripts/build.mjs`: prerender and CV PDF.
- `vite.config.ts`: media resolution (`public/media/` wins over `materials/kling/`).
