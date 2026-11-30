# Build the landing as one scroll film

You are the implementer. Read this file, then `docs/PRD.md`. On the landing’s motion, this file wins. Copy, routes, case pages, evidence, limits, and `/cv` stay as the PRD specifies.

Do not sign into Scrolltide. Do not call the Scrolltide MCP. Do not paste a Scrolltide template into the app. Do not add GSAP, Lenis, `next`, or another animation library. The app already has React, Vite, TypeScript, Three `0.187.0`, and `motion`. Do not call Kling. Do not generate an image or a video. Do not commit. Do not push. Do not enable GitHub Pages. Do not edit `C:\Users\chenz\.cursor\mcp.json`.

## What is on the page now

`src/router.tsx` renders the landing as seven stacked blocks: hero, proof, specimens, experience, education, aside, contact. Those blocks fade up by 15px or 20px. `src/components/HeroSlot.tsx` leaves `#portrait-mount` empty, `data-portrait="pending"`, and `scripts/template-check.mjs` fails the build unless that node stays self-closing. Aside rooms stay empty. The specimen shelf is the one sequence that is not a section: opening a case dives through the cover and returns to the same object. Leave that dive’s timing alone.

`src/engine/Archive.ts` must keep these constants and the spring: `DIVE_AT = 1.15`, `DIVE_LEN = 1.0`, `CLOSE_END = 1.75`, `RING = 3.6`, `PULL = 0.34`, and `1 - Math.exp(-dt * 12)`. Wheel and drag on the archive canvas keep selecting specimens. Do not bind page scroll to that wheel.

## The film

One cartoon figure is the subject from the first viewport through contact. Scroll position is the clock. Scenes, in order:

1. **Arrive.** Name, school, the two existing CTAs, and the figure. A pinned range of about one and a half viewport heights. While it is pinned, scroll progress sets `video.currentTime` from 0 to the clip duration. The words stay visible the whole time. Nothing autoplays.
2. **Measure.** The six proof numbers, still real links, sit beside the figure like instrument pins. They stay in the DOM.
3. **Shelf.** The existing Three.js archive. The figure steps aside and the shelf occupies the stage. Pointer, keyboard, and wheel on the canvas behave as they do now. This scene is normal document flow, tall enough to use the archive. It is not a pinned scrub.
4. **Roles.** Experience rows as short plates the figure walks past. Org, title, dates, and bullets stay readable. No timeline that hides text.
5. **Study.** Education, same plates, shorter.
6. **Letter.** Contact. The figure holds its last frame. Email, LinkedIn, GitHub, and the CV link sit on that still.

Aside stays after education, rooms still empty, the only sentence in a room the `empty` string already in `aside`.

A small module, `src/engine/Film.ts` or equivalent, maps scroll position to the active scene. It writes `currentTime` only on the arrival clip, and only when `prefers-reduced-motion` is not `reduce`. Transforms and opacity for the other scene changes. Pause the video when the stage is off screen or the tab is hidden.

`prefers-reduced-motion: reduce`, a narrow viewport, or a missing file: no pin, no scrub, poster still, every word in normal flow. Keyboard order does not depend on the film. Case routes keep Question, Method, Evidence, Limits. The dive in `src/App.tsx` stays.

## Media

Look for files, in this order: `public/media/arrive.mp4`, `materials/kling/arrive.mp4`, then the same names for `cross.mp4`. Public wins when both exist. A matching `.webp` is the poster.

- `arrive.mp4` is the arrival scrub, about five to eight seconds. Its last frame is the poster.
- `cross.mp4`, if present, plays once across the boundary from Arrive into Measure, then holds its last frame. It is not a seamless loop.

If either file is missing, build the stage with the poster only. Do not block the build. Do not fetch remote video. Do not put the string `hero.mp4`, `r2.dev`, or `covers.zip` in `src/`. The specimen covers already play `/media/<basename>.mp4` when that file exists. Leave that path alone.

Palette stays bottle green `#175236`, deep ink `#0d3523`, paper `#e9e3d0`, sun `#d7f264`. One accent, on at most four elements in a viewport. The figure, when a still exists, is a head-and-shoulders cartoon on a plain ground: swept hair, direct gaze, those inks. Do not draw a new portrait in code.

## Files

- `src/router.tsx` — landing renders the six scenes from one registry. Copy stays in `src/content.ts`.
- `src/components/HeroSlot.tsx` — `#portrait-mount` holds `<video data-film="arrive">` and the poster `img`. With no mp4, the poster `img` alone.
- `src/index.css` — pin, stage, and plate layout. Drop the requirement that the mount stay an empty rounded well.
- `scripts/template-check.mjs` — replace the checks that require a self-closing `#portrait-mount`, the title `y: 15` / `0.6s` fade, and four `whileInView` / `y: 20` / `0.5s` reveals on Proof, Experience, Education, and Contact. Keep the Three version check, the Archive constants, the header `scrollY > 20` / fixed / pill, the archive canvas wiring, and the forbidden-media check.
- `docs/PRD.md` — rewrite the landing motion in §5 and the Kling shot list in §2 so a later turn does not rebuild the stacked brochure. Add `arrive.mp4` and `cross.mp4`. Leave the six case records and `/cv` as they are.

New checker assertions, all source-level:

- The scene ids `arrive`, `measure`, `shelf`, `roles`, `study`, `letter` appear in that order in one registry.
- `#portrait-mount` contains `data-film="arrive"`.
- `currentTime` is assigned from scroll progress, and that assignment is skipped when reduced motion matches.
- `gsap` and `lenis` appear nowhere under `src/` or in `package.json`.

## Stop

`npm run lint` and `npm run build` exit 0. Open the local preview. Scrub the arrival range forward and back. Open a specimen and return to the same front object. Read `/cv`. Repeat at about 390px wide and with reduced motion. With the film frozen, the name, the six proof numbers, the six specimens, experience, education, and contact are still on the page.
