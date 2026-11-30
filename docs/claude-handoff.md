# Handoff for Claude — Zhuoxi Chen personal site

> **Superseded for the landing, motion and media by [`PRD-v3.md`](PRD-v3.md)**, on 30 Nov 2026. Agents: read [`../AGENTS.md`](../AGENTS.md) first. This file is kept for history and for the parts PRD-v3 says still stand.


**Date:** 30 November 2026  
**Repo:** `ZhuoxiChen09/zhuoxichen09.github.io`  
**Public URL:** `https://zhuoxichen09.github.io`  
**Owner:** Zhuoxi (Derrick) Chen  
**Read this file first.** It is the product requirements document for the current stage. `docs/PRD.md` is the earlier spec. Where the two disagree about the landing figure, motion, or media, this file wins. Visitor-facing claims stay in `src/content.ts`. If a GitHub README later disagrees with a number, the README wins and `content.ts` is updated.

Do not commit `vendor/scrolltide/`. Do not commit Scrolltide marketing MP4s. Do not add GSAP, Lenis, or `next`. Do not call Kling until the owner approves a still. Do not invent email, metrics, testimonials, or company sites.

---

## 1. What the owner wants

The owner looked at the built site and rejected the way it reads. It still moves section by section: a block, then another block, then another. They want a personal site with the kind of unexpected transitions and scroll-driven motion in the Scrolltide library, and they want their own cartoon in it.

The cartoon path they named is specific. A still of a personal cartoon is generated first. Kling then turns that still into a short MP4. The site plays that footage as part of the page, with scroll as the clock, the way Threshold, Katana, Cold Club, and Macaw do in Scrolltide. The figure is the same person from the first viewport through contact.

The site is still a URL for two readers:

1. A 2027 new-grad recruiter, who should reach a name, a role, a few numbers, two or three projects, and the CV in under a minute.
2. An MS/PhD reader, who should open a case and find a question, a method, evidence, and limits.

Tone stays precise and slightly editorial. Claims carry a number, a method, or a limit. Palette stays bottle green `#175236`, deep ink `#0d3523`, paper `#e9e3d0`, sun `#d7f264`. One accent, on at most four elements in a viewport.

The owner is asking for a harder visual result than the engineering brief Codex was given. Meeting the file layout is not the finish line. A stranger should feel one continuous piece, with the cartoon carrying them from identity into the work, and the words still readable when the film is frozen.

---

## 2. What exists now

Inspected 30 November 2026. `node scripts/template-check.mjs` passed all ten checks. `tsc --noEmit` exited 0.

The app is React 19, Vite, TypeScript, Three `0.187.0`, and `motion`. Routes are `/`, `/work/:slug`, `/cv`, and a 404. GitHub Pages builds `dist/`.

`src/router.tsx` renders one registry, in order: `arrive`, `measure`, `shelf`, `roles`, `study`, `letter`. Aside sits after education, inside the study scene, and its three rooms are empty on purpose. `src/engine/Film.ts` maps scroll to the active scene. On a wide screen with reduced motion off, and only when both clips exist, the arrival block is `250svh`, the name stays stuck, and scroll writes `arrive.currentTime`. At the boundary into Measure, `cross.mp4` plays once. Later scenes can shift the fixed portrait by up to 60 pixels and scale it. On the shelf, and once Aside reaches mid-viewport, the portrait moves off stage and fades to opacity 0. Narrow viewports and `prefers-reduced-motion: reduce` skip the pin. The specimen archive still uses its own wheel, drag, and dive. Archive constants are unchanged: `DIVE_AT = 1.15`, `DIVE_LEN = 1.0`, `CLOSE_END = 1.75`, `RING = 3.6`, `PULL = 0.34`, spring `1 - Math.exp(-dt * 12)`.

Case pages still have Question, Method, Evidence, Limits, and Source. `/cv` is the print résumé. Copy is in `src/content.ts`.

Media resolution is in `vite.config.ts`. For `arrive` and `cross`, `public/media/` wins over `materials/kling/`. A matching `.webp` is the poster. With either clip missing, motion stays off and the page uses a still.

The only portrait on disk is `public/media/portrait-still.webp`, the existing two-tone dotted study. There is no `arrive.mp4`, no `cross.mp4`, and no cartoon still. The live page therefore repeats that dotted portrait beside stacked sections. Scroll does not drive a video.

---

## 3. What has not been met

These are the gaps. The next build closes them. It does not restack the brochure, and it does not replace the case writing.

### 3.1 The film is not visible

Desired: one cartoon, scrubbed by scroll, present from the name through contact.  
Current: the scrub code runs only if both MP4s exist. Neither file exists. The page is the dotted still, repeated in Arrive, Measure, Roles, Study, and Letter.

### 3.2 There is no cartoon, and Kling has not been used

Desired: generate a personal cartoon still, get the owner’s approval, then have Kling make the MP4s from that still.  
Current: no cartoon, no Kling task, no clip. The dotted halftone study is standing in.

### 3.3 The transitions are still sectional

Desired: unexpected, authored passages between identity, evidence, work, roles, study, and contact, in the spirit of Scrolltide’s scroll films.  
Current: a sticky arrival range, a one-shot cross clip that cannot play, a 60px drift, and a fade that removes the figure. Between those beats the page is still a vertical stack of sections.

### 3.4 The figure leaves the work

Desired: on the shelf the figure steps aside and stays readable as a presence while the archive is used.  
Current: `[data-offstage]` sets the portrait to `opacity: 0` and shifts it 65 percent. During Selected work the figure is gone.

### 3.5 The proof numbers are a list, not pins on the figure

Desired: the six readings dock onto the figure the way instrument pins sit outside a subject, and each pin remains a real link.  
Current: a two-column definition list with a 5px dot on each card, and a separate portrait beside the list.

### 3.6 Roles and study do not read as a walk

Desired: short plates the same figure walks past, dates and bullets always visible.  
Current: the existing experience and education blocks, with the portrait drifting 60 pixels when motion is on.

### 3.7 Contact does not hold a last frame

Desired: the clip’s final pose stays beside email, LinkedIn, GitHub, and the CV.  
Current: another copy of the dotted still. There is no final frame to hold.

### 3.8 Specimen covers are still schematic drawings

Desired, after the identity film works: short Kling loops on the six covers (`cover-midi`, `cover-imagej`, `cover-leadsheet`, `cover-signalor`, `cover-cells`, `cover-syllabus`).  
Current: `src/lib/covers.ts` draws them. The player in `Specimens.tsx` will use an MP4 if one appears under `/media/`. None have been supplied. This waits until the arrival film is accepted.

### 3.9 Owner inputs still open

- `person.email` in `src/content.ts` is empty. Do not invent an address.
- Aside rooms stay empty until the owner supplies pictures, notes, or lines.
- The local design draft in `docs/design-review/` was never signed off as the cartoon direction.

### 3.10 What was checked, and what was not

Source and the static checker were checked. A browser pass of scrubbing forward and back, opening a specimen and returning to the same object, `/cv`, a 390px width, and reduced motion was not run for this handoff. Do that pass after the next visual change.

---

## 4. Product requirements at this stage

### 4.1 Audiences and success

Same pages, two scans.

**Recruiter, 15–45 seconds.** Name, one-line role, the proof numbers, two or three covers, experience titles and dates, LinkedIn, email, CV. They are never forced through a WebGL tutorial. With motion frozen they still get all of that.

**Committee, 5–15 minutes.** The same opening, then a case with Question, Method, Evidence, Limits, and a source link. MIDI and ImageJ are the two cases a committee is most likely to open.

**Visual success, this stage.** On a desktop with motion allowed and the clips present, scroll is the playhead. One cartoon figure is on screen from Arrive through Letter, including beside the archive. The passages between scenes are designed beats, not a fade-up of the next block. On a phone, under reduced motion, or before the clips exist, the same words are in normal document flow with a poster.

### 4.2 Information architecture

```
/
  #hero            Arrive — name, school, CTAs, figure
  #proof           Measure — six linked readings on the figure
  #specimens       Shelf — archive, figure stepped aside and still visible
  #experience      Roles — plates the figure passes
  #education       Study — shorter plates
  #aside           Empty rooms after education
  #contact         Letter — links on the figure’s final pose

/work                          redirects to /#specimens
/work/midi-composer
/work/leadsheet-to-audio
/work/th-intensity
/work/allen-cell-types
/work/signalor-diagnostics
/work/syllabus-tasks
/cv
/404
```

Nav stays Work, Experience, CV, Contact. Hero CTAs stay “View selected work” and “CV”. No blog, no contact form, no auth, no analytics.

### 4.3 The six scenes

Keep the registry in `src/router.tsx`. Scroll position chooses the scene. Keyboard order follows the DOM and does not depend on the film.

1. **Arrive.** Eyebrow, `Zhuoxi Chen`, headline, support, seeking line, and the two CTAs stay visible for the whole pinned range. The range is about one and a half viewport heights of scroll on a wide screen. That distance maps from 0 to the duration of `arrive.mp4` in both directions. The clip does not autoplay.
2. **Measure.** The six proof values are links drawn as pins outside the figure: a short leader, a label, a number. The values in `src/content.ts` stay exact. Signalor links to `#experience`. Honors links to `#education` as the content file already does.
3. **Shelf.** Normal document flow, tall enough to use the archive. The figure moves to the side and remains visible at a reduced scale. Pointer, wheel, drag, and keyboard on the canvas keep selecting specimens. Page scroll is not bound to that wheel. Opening a cover keeps the current dive and returns to the same front object. Reduced motion goes straight to the case.
4. **Roles.** Seven roles from `content.ts`, each with org, title, dates, and bullets visible. The figure travels past them as the plates move through the viewport. No interaction that hides the text.
5. **Study.** Education in a shorter version of the same passage. Aside follows, rooms still empty, each room showing only its `empty` string.
6. **Letter.** The figure holds the last frame of the crossing clip. Email, LinkedIn, GitHub, CV, and the PDF link sit with that pose.

`prefers-reduced-motion: reduce`, a viewport under 900px wide, or a missing clip: no pin, no scrub, poster, all text in flow. Pause video when the figure is off screen or the tab is hidden.

### 4.4 Motion language to take from Scrolltide

Use these as behavior references. Implement them in the existing stack. Do not paste a template, and do not add its dependencies.

- **Threshold** — scroll drives a video playhead; words stay available while the film moves.
- **Katana** — callouts stay pinned to points in the frame. This is the model for the proof pins.
- **Cold Club** — one character crosses a landing while type moves with the film.
- **Macaw** — a clip ends on its last frame, with a matching still so the join is invisible. This is the model for Letter.
- **Vesper** — the subject stays in the viewport and docks into each scene, including a smaller pose beside the archive.

Leave Valente, Otis, MIRÉ, Rotunda, and a playable world. They hide the CV or blow the Pages budget.

The Yearly Scrolltide plan can open prompts. Open a prompt only to copy a motion curve or a pin geometry. Prefer the description in this file when the prompt would pull in GSAP, Lenis, or a second visual system.

### 4.5 Cartoon and Kling

This is owner media. The site already knows how to consume it. Generate only after the owner says yes to the still.

**Still.** Head and shoulders of Derrick as a cartoon in the site inks, on a plain ground. Keep the swept hair, the eye shape, the face proportions, and the direct gaze. Clean-shaven. No acne, pores, or stubble. Three views if the generator can hold the face. Alt text remains “Two-tone dotted portrait of Zhuoxi Chen” until the owner supplies a new description. Do not draw a substitute face in code.

**Then two Kling tasks, image-to-video from that still.** About 5 seconds, 1080p, one camera move each. Show the owner the model, duration, ratio, and prompt, and wait for approval before submission.

| File | Use |
| --- | --- |
| `arrive.mp4` plus `arrive.webp` (last frame) | Scroll seeks the arrival. 5–8 seconds. He arrives on plain bottle green. |
| `cross.mp4` plus `cross.webp` (held pose) | Plays once from Arrive into Measure. Begins on the arrival pose and settles beside the proof pins. |

Drop files in `public/media/` or `materials/kling/`. Public wins. The build must succeed when both are missing and keep showing `portrait-still.webp`.

Cover loops stay out of this stage. After the owner accepts the arrival film, the existing cover player can take `cover-midi.mp4`, `cover-leadsheet.mp4`, `cover-imagej.mp4`, `cover-cells.mp4`, `cover-signalor.mp4`, and `cover-syllabus.mp4`. Signalor footage contains no customer data and no real PII. ImageJ footage contains no animal-identifying photos.

### 4.6 Work archive and cases

Six covers, in this order: MIDI and audio classification, Leadsheet to audio, ImageJ TH intensity, Allen Cell Types, Signalor diagnostics, Syllabus parser. Spotify KNN and mini-rag stay one-line “also” links. They do not get covers.

Each cover is a link to `/work/[slug]`. Keyboard: focusable, Enter and Space. Title and one-line question on focus or hover. The GitHub control is a nested link with `target=_blank` and `rel=noopener` and does not trigger the dive.

Case template stays shared. Each case has a title, question, method, evidence, limits, and source. Do not round 0.663 to “about 70%.” Do not invent parse accuracy, Allen metrics, or Signalor dashboards. Limits are mandatory. Signalor has no link to a private repo.

Records live in `src/content.ts`. The long form is also in `docs/PRD.md` §6. Do not rewrite those claims as part of the film work.

### 4.7 CV, header, contact

`/cv` prints in black type, without WebGL or video. Download name: `Zhuoxi-Chen-CV.pdf`. High school stays off the landing and may stay on the CV.

Header: wordmark `Zhuoxi Chen`, smaller `Derrick`, links Work, Experience, CV, Contact. Mobile uses one Menu. Skip link to `#main`. The header does not cover specimen labels. Keep the existing behavior that the bar fills after `scrollY > 20` and the desktop nav is a pill.

Contact has no form. Email renders only when `person.email` is set.

### 4.8 Visual and technical constraints

- Fonts stay the self-hosted Geist, Geist Mono, and Newsreader already in the app.
- Transforms and opacity for scene changes. Animations respect `prefers-reduced-motion`.
- Body text on cases stays within about 62 characters. A paragraph longer than two lines is not centered.
- Contrast: 4.5:1 for body, 3:1 for large type.
- Three stays on `0.187.0`. The archive constants and spring in §2 stay.
- `src/` must not contain the strings `hero.mp4`, `r2.dev`, or `covers.zip`.
- Muted, inline video. `preload` stays `none` until motion is actually enabled.
- Preload the arrival clip only. Do not ship a long 4K film to GitHub Pages.
- Unique title and description per route. Canonical URLs. `public/og.jpg` at 1200×630. Sitemap and robots stay.
- Visible focus. Canvas is `aria-hidden`. Labels and proof pins are real links.
- No Signalor customer text, no unpublished animal IDs, no API keys in the repo.

`scripts/template-check.mjs` must keep passing. If a required behavior changes, update the checker in the same change. The checker currently requires the six scene ids in order, an arrival video marked `data-film="arrive"` inside `#portrait-mount`, a single `currentTime` write guarded by reduced motion, no GSAP or Lenis, the header pill, the archive wiring, and the forbidden media strings.

### 4.9 Out of scope

- A game world, a chatbot on the figure, or a particle portrait.
- Chinese locale, a CMS, a blog, a guestbook.
- Pasting a Scrolltide commerce or fashion template over this site.
- Generating the Kling clips without an approved still.
- Filling Aside with invented photographs, quotes, or hobbies.
- Rewriting case evidence to make the film more dramatic.

### 4.10 Order of work

1. Make the figure one persistent stage. On the shelf it steps aside and stays visible. Proof readings become leaders and labels on that figure. Roles and study become a passage the figure moves through, with text always readable. Letter holds the poster until a last frame exists. Do this with the current still so the layout can be judged before any video spend.
2. Browser-check that passage on desktop, at about 390px wide, and with reduced motion. Open one specimen and return to the same front object. Read `/cv`. Confirm the name, six numbers, six specimens, experience, education, and contact are on the page when the film is frozen.
3. Stop for the owner to approve a cartoon still.
4. After approval, run the two Kling shots and drop in `arrive` and `cross`. Confirm scrubbing forward and back, the single play of the crossing, and the held pose at contact.
5. Cover loops are a later approval, after the arrival film is accepted.

### 4.11 Done when

- Desktop scroll with both clips scrubs Arrive, plays Cross once, keeps the figure visible beside the archive, and holds the last pose at contact.
- The six proof numbers are links attached to the figure, and the role text never depends on the film to be read.
- Missing media, a phone, and reduced motion all show the full landing as ordinary text plus a poster.
- `npm run lint` and `npm run build` exit 0.
- No new animation dependency, no change to the archive spring, no rewritten case numbers.
