# PRD v3 — Zhuoxi (Derrick) Chen personal site: one specimen, one film

**Date:** 30 November 2026
**Status:** Draft for owner review. Nothing here is built yet.
**Replaces:** the landing, motion and media sections of `docs/PRD.md` and `docs/claude-handoff.md`. Case-page writing, routes, `/cv`, SEO and the content rules in those files still stand.
**Design draft:** `docs/design-review/v3/index.html`. Open it locally with `npx serve docs/design-review`, or with any static server rooted at `docs/design-review/`. Then go to `/v3/`.
**Sources:** Scrolltide rebuild prompts, read through the Scrolltide MCP on the owner's Yearly plan: Heliotrope, Ondine, Katana, Grana, Cold Club, either., Vesper, Macaw, Threshold, Sable, Clutch, Scroll Index and Quarto. This file describes mechanisms only. No template source is copied into the repo. The local `vendor/scrolltide/` folder on the owner's PC was **not** reachable from the cloud session, so anything in there that differs from the MCP versions has not been read yet. See §12.

---

## 1. What the owner asked for

1. The whole landing should be filled like a Scrolltide template, specifically the Heliotrope frame: a figure in the middle, type wrapped around it, mono callouts on leaders, a figure caption and a dial. It should not be a two-column brochure with a portrait beside each block.
2. Moving between sections should be a Scrolltide-grade transition, not a fade-up of the next block.
3. The selected-work bookshelf needs a better design.
4. The owner will supply a **phone 3D scan** of his head and **Kling AI** clips, and wants exact instructions for what to shoot or generate, and where to put the files.

The readers are the same as before. A 2027 new-grad recruiter needs the name, role, numbers, two or three projects and the CV within a minute. An MS/PhD reader opens a case and finds Question, Method, Evidence and Limits. Everything the film shows must still be on the page as text when the film is frozen.

## 2. The concept

> **The page is one specimen under one instrument.** The subject is the owner's head, printed as a two-tone halftone. Scroll is the instrument's dial: it turns the head, pins readings to it, dissolves it into dots, carries it past the work and the roles, and sets it down beside the contact links.

Two rules make the whole site cohere:

- **R1 — One print shader.** Every pixel of the figure passes through one halftone print: the scan, any Kling footage and the fallback still. It renders paper dots on bottle green, deep-ink shadow and rare lime rim light. Because of this, the scan, the films and the still are interchangeable sources, and the joins between them don't show.
- **R2 — One stage, one clock.** A single fixed WebGL canvas holds the figure for the whole landing. One `requestAnimationFrame` loop reads scroll progress per scene and writes uniforms and styles directly, never React state. No GSAP, Lenis or `next`. Each pinned section's height is its timeline: `p = clamp(-rect.top / (rect.height - innerHeight))`.

### Template map

| Scene | Scrolltide source | Mechanism we take | How we build it |
| --- | --- | --- | --- |
| Arrive | **Heliotrope** | Dithered bust, head follows the cursor, wake of grain, definition, Fig. caption, dial | Raw WebGL2 or three 0.187, custom `bust.bin`, 4×4 Bayer print pass |
| Arrive → Measure | **Heliotrope** pins, **Katana** callouts | Labels fixed in the gutters; only the leader and ring ride a projected 3D anchor | DOM labels plus one SVG; a JS twin of the vertex deform projects the anchors |
| Measure → Specimens | **Cold Club** sheet, **Grana** dissolve | A rounded paper sheet slides over the still-pinned stage while the figure breaks into its own dots | `margin-top:-100svh` sheet; a dissolve uniform in the print pass |
| Specimens | **Sable** shelf and dive, plus **Scroll Index** runway and **Clutch** data sheet | You turn a real shelf and dive through a cover; page scroll picks the front item; the index is always visible | Existing `Archive.ts` (constants locked) bound to a pinned runway; DOM index and sheet |
| Specimens → Roles | **Vesper** dock | The figure shrinks and docks into a DOM slot | Pose function with keyframe, dock and in-flow regimes |
| Experience | **Team Roster** + **Step Path** rule | A ledger beside one sticky portrait; the active row's name rolls letter by letter | DOM + CSS; the scan bust turns about 5° per role |
| Education · Aside | **Step Path** line, **Photo Stack** | A diploma plate with one drawn dashed line; a print pile for Pictures, plain lists for Notes and Lines | DOM + CSS + WAAPI; no extra canvas |
| Letter | **Macaw** handoff | The last frame holds; a matching cutout sits on top; the wordmark parts behind the figure | Held frame plus alpha WebP; spring 60/18/0.6 |

**Considered and rejected:** Grana's full film site (116 MB of frames), Rotunda, Oeuvre and The Long Light (GSAP/Lenis, wrong register), and Quarto as the archive (sequential, too cramped on phones). Valente, Otis and MIRÉ stay out, as before.

---

## 3. Scenes and transitions

Scroll budgets are for a wide screen with motion allowed. Section 7 covers phones and reduced motion.

### 3.1 Arrive (pinned stage, beats 0 – 0.24 of a 420 svh stage)

- **Layout:** the draft hero.
  - The bust sits dead centre, sized to about 62 vh.
  - `Zhuoxi` is set to the left of the head and `Chen` to the right, at about 7.4 vw in Newsreader. *Machine learning / and measurement.* sits under `Chen`, with the first line in italic.
  - Top-left: a lime rule, the definition `meas·ure·ment N.` and one line of gloss.
  - Bottom-left: the support paragraph, the seeking line and the two CTAs ("View selected work ↓", "CV").
  - Bottom-right: `Fig. 1 — Zhuoxi Chen, head study`, a mono source line, the dial and a live `Heading 023° · following you` readout.
- **Behaviour (Heliotrope):**
  - The head yaws toward the pointer on a critically damped spring (ω 4.6). After 3.4 s without pointer movement it falls back to a slow automatic sweep.
  - Cap the yaw to whatever the scan's back can support.
  - The cursor leaves a wake of grain with a 0.55 s half-life. Lime appears only on rim light and wake sparks.
- **Accent budget:** lime on at most four things per viewport (rule, eyebrow, rim light, one CTA hover).

### 3.2 Arrive → Measure (beats 0.08 – 0.60, same pinned stage, no section break)

- **0.08 – 0.28:** the two name halves slide to the gutters and fade. The definition, lede and caption fade out. The head settles to face front.
- **0.24 – 0.60:** six readings draw on one after another, three per side. Each is a DOM link with a mono label, a serif number and a qualifier. Its leader grows from the label edge to a point on the head and ends in a lime ring with a paper dot.
- **Anchors** (model-space points and normals recorded in Blender; see §5.2):

  | Reading | Anchor |
  | --- | --- |
  | 66.3% | left temple |
  | 0.637 | left cheekbone |
  | ~58% | left collar |
  | 796 | right temple |
  | 6 | right cheek |
  | 7 | right collar |

- **Label behaviour:** labels stay fixed in the gutters. Only the leader and ring move as the head turns. When a pin's point faces away, its label dims to a minimum of 84% so the qualifier stays readable. The scroll reveal, leaders and rings keep their original timing and opacity curves (owner, 14 Dec 2026).
- A bottom readout reads `Selected evidence · 6 readings · each pin opens its source`.
- **Links:** unchanged from `content.ts`. Signalor goes to `#experience`, Honors to `#education`, Spotify to the repository.

### 3.3 Measure → Specimens (beats 0.70 – 1.00)

- A paper sheet with a 28 px rounded top slides up over the still-pinned stage (Cold Club). As it rises, the stage dims to about 65% brightness and scales down 6%.
- In the print pass, the figure breaks into its own halftone dots (Grana-style dissolve). The cell size grows, and seeded dots fall and drift, so the head becomes the texture the sheet slides over.
- **Later option, needs the Kling clip A in §6.2:** under the sheet, the dots paint back into the first frame of the clip, bottom-up with a ragged edge.

### 3.4 Specimens: the Sable shelf, driven by an index (owner decision D3: keep Sable, add the index)

The owner prefers Sable's way of choosing a project: a physical shelf you turn and a cover you dive into. The v3 index and data sheet are kept around it. **Page scroll is the single source of truth.** The shelf follows the scroll instead of owning it, which keeps Back, scroll restoration and keyboard native.

- **Index row (live shelf, always visible):** six real `<a href="/work/<slug>">` links under the "Selected work" heading. Each has a 64 px cover thumbnail, a mono specimen number and metric, and the title.
  - Hover or focus turns the shelf to that item.
  - A plain click scrolls to that item's point on the runway and plays the dive. A modified click (new tab) is left alone.
  - In the still layout and before hydration, the same index links to the six plates on this page.
- **Runway:** the section pins for `6 × 70svh`. The front item is `i = round(p · 5)`, where `p` is the runway progress.
  - Between items, the shelf turns with Sable's own spring (`1 - Math.exp(-dt * 12)`), so the shelf never jumps.
  - Wheel over the canvas scrolls the page like anywhere else.
  - Drag, ←/→ and the pager buttons scroll the page to the neighbour's runway midpoint `runwayTop + (i + 0.5)/6 · run`, and the shelf follows.
- **Stage layout, desktop:**
  - **Left, about 38% wide:** the data sheet. It shows the specimen number with a small halftone stamp of the figure (Vesper dock), the title rolling in letter by letter (the existing `RollText`), the Question, the two headline evidence values as text (never bars), "Open case →", and "GitHub ↗" as a sibling link, never nested.
  - **Right, about 62% wide:** the Sable canvas. The front case plays its Kling cover loop as a `VideoTexture` on the face only; the others show their poster texture.
  - A cursor label "Open" over the front case, on fine pointers only.
- **Opening a case:** unchanged from today. Click the front case, its title or "Open case", or press Enter. The shelf parts, the cover dives (`DIVE_AT 1.15`, `DIVE_LEN 1.0`) and the hole opens onto `/work/<slug>`. Esc or Back runs the close (`CLOSE_END 1.75`) and lands on the same front object at the same runway point. **The archive constants in `src/engine/Archive.ts` and the checker stay as they are.**
- **Allowed shelf changes:** face-out angle and neighbour tilt, so two neighbours show about 55% of their covers; colours and labels to match the print; the video texture on the front face; and the scroll binding. **Not allowed:** the dive constants, `RING`, `PULL` or the spring.
- **Still layout (under 900 px, reduced motion, or unavailable WebGL):** the index links to `#plate-<slug>` as a table of contents. Each specimen has a stacked plate with its 4:5 cover poster above the sheet. The cover, title and “Open case” link go straight to the case.
- **Cost:** one extra WebGL context while the section is on screen. Pause its render loop and the cover videos when the section is out of view.


### 3.5 Specimens → Roles (Vesper dock)

- As the runway ends, the figure dissolves out inside the sheet's stamp and dissolves in inside the Experience plate, scrubbed by scroll. It does not fly across the page, because no copy may sit behind the figure (AGENTS.md §3; changed 6 Dec 2026, P12a-fix item 3R). The shelf stays where it is and scrolls away with the page.
- Damping, inside the plate: position and scale use λ 14; rotation uses λ 9, because the rotation lag reads as weight. When the regime changes, it snaps rather than eases. In every room dock the print is clipped to the dock's box and moves with it.

### 3.6 Experience, Education and Aside

Three different rooms, each built from Scrolltide components that are plain DOM and CSS (no WebGL apart from the shared figure). **Text is ink on paper at rest, everywhere.** Hover and scroll only add colour and motion; they never reveal text.

**Experience: a ledger beside the specimen (Team Roster, with a Step Path margin rule)**
- **Desktop:**
  - Left, about 62%: a numbered ledger, one row per role: index `01–07`, org (Newsreader 28 px), title, and dates (mono, right-aligned).
  - Bullets are always shown under the row. The S. Leutgeb row keeps its inline "Read the ImageJ case" link. Mentor Collective has a header row only.
  - Right, about 38%: the halftone figure sits sticky on the rail (top = bar + 24 px), with a plate caption `PLATE 0N / 07 — <org>`.
  - A 1 px dashed rule (7 px dash, 7 px gap, kept in px) runs down the margin between ledger and rail.
- **Active row:** chosen by scroll, as the row nearest 40% of the viewport height. Hover and focus also set it. When it changes:
  - the org name rolls letter by letter from ink to bottle green: a duplicate glyph in an `overflow:hidden` box, 0.018 s stagger, 0.5 s, `cubic-bezier(.65,0,.35,1)`. The full name keeps an `aria-label` and the letter spans are `aria-hidden`;
  - one 7 px lime square marks the row;
  - the figure turns about 5° on its spring, and the print briefly coarsens (`uCell` +40% for 0.25 s) and settles.
- **Entrance:** rows rise 12 px with a 0.035 s stagger, but only after hydration and only with motion allowed. Without JS or with reduced motion, rows are simply there.
- **390 px:** the figure becomes an 88 px sticky stamp in the top-right of the section header, clear of the text. Index and dates go on one mono line above the org. No column is dropped.
- **In:** the figure dissolves out in the archive's sheet stamp and dissolves in on the rail plate, where it settles with the Vesper damping (λ 14 for position and scale, λ 9 for rotation). **Out:** it dissolves out in the plate and in inside the Education seal. Between rooms it never crosses copy (changed 6 Dec 2026, P12a-fix item 3R).

**Education: a diploma plate (a pause)**
- One static plate. The figure appears as a small frontal seal, about 96 px, that does not turn. This is the one quiet beat between two busy sections.
- A dashed line draws once from a `2023` dot to a lime `2027` dot (Step Path: draw 1.8 s, dot pop 0.45 s `cubic-bezier(.34,1.56,.64,1)`).
- Plain list: school, dates, the two degrees, Provost Honors (with 7 small squares beside the real text "seven quarters"), the three IBM certificates and languages.
- **Out:** the seal fades and the Aside rooms rise on the same sheet.

**Aside: three rooms as plates (Photo Stack for Pictures; plain DOM for Notes and Lines)**
- Desktop has three columns; 390 px stacks them. The figure stays out of the rooms, as a 24 px mark in the section label, so the page keeps one WebGL canvas.
- **Pictures:** Photo Stack.
  - A tilted pile of prints. Clicking or Space throws the top print aside and tucks it under (0.72 s, `cubic-bezier(.45,0,.25,1)`). Caption, count (`03 / 09`) and prev/next buttons always sit below the pile.
- **Notes:** an always-readable list of note cards (title, date, a dek of 140 characters max, a faint fold line). Each opens a plain article.
  - Crumple Reveal was rejected here because it hides text inside WebGL.
- **Lines:** a commonplace book of static quotes, each with its source (author, work, year, link). No carousel, no autoplay.
- A room with no items is not shown; while all three are empty, the Aside section is not shown (owner, 14 Dec 2026).
- Rooms fill only from owner material (§6 / `docs/OWNER-MATERIALS.md`). Never invent items.

**What breaks "always readable" (avoid all of these):** content shown only on hover, faint grey resting text, text that starts at opacity 0 without a no-JS and reduced-motion fallback, text drawn inside a canvas, autoplay carousels, white labels over photos, lime text on paper (about 1.1:1 contrast), dates dropped on mobile, and the sticky figure covering text at 390 px.


### 3.7 Letter (Macaw handoff)

- A full-height green frame. `Zhuoxi` and `Chen` are set huge, about 16 vw, and part as the section arrives, while the figure rises from the bottom edge between them.
- The figure holds its last frame. With Kling clip E, that frame is `contact-last.webp` plus an alpha cutout placed by percentages of the frame, so the wordmark can sit **behind** the head with no ghosting. Without it, it is the bust print at rest.
- Bottom-left: contact copy, then LinkedIn, GitHub, CV and the PDF link. Email appears only if `person.email` is set.

---

## 4. Rendering

- **Stage:** one fixed canvas. Use `three` 0.187 with a custom `ShaderMaterial` and render targets, or raw WebGL2 as Heliotrope does; we already ship three. Cap device pixel ratio at 1.5 on the wide stage and 2 elsewhere.
- **Passes (Heliotrope):**
  1. Shadow map from a key light, 2048².
  2. The lit figure, drawn at **one pixel per print cell**. This is what keeps a 180k-triangle head at 60 fps.
  3. A cursor-wake buffer at quarter resolution.
  4. A composite that turns tone into the print: paper dots, deep-ink shadow, lime rim light and sparks.
- **Video and still sources:** these go through pass 4 only, as a texture. That covers Kling clips, the still and frame sequences.
- **Print uniforms:** `uCell` (about 3.6 px), `uDissolve` (0 – 1), `uFront` (paint-back edge, −0.25 – 1.25), `uWake`, `uYaw`, `uPitch`.
- **Pins:** a JS twin of the vertex deform moves each anchor; the same view-projection maps it to CSS pixels. Visibility is `smoothstep(0.08, 0.4, n·v)`. The deform constants live in **one TS module** that is also injected into the GLSL, so the two can never drift.
- **Frame chaser** for any scrubbed sequence (Cold Club): `step = max(FPS·1.25, |diff|·3.2)·dt`. This reads as real footage on small scrolls and catches up on flicks.
- **Budgets:**

  | Item | Limit |
  | --- | --- |
  | `bust.bin` | ≤ 1.8 MB gzipped |
  | Each frame sequence | ≤ 6 MB |
  | Each cover loop | ≤ 1.2 MB (1024², 5 s), ≤ 0.7 MB phone crop |
  | All motion media | ≤ 25 MB |
  | First load before interaction | ≤ 4 MB (bust plus fonts plus JS) |

- **Fallbacks:** if WebGL2 is unavailable, the mesh fails or the context is lost, show the scan print from `bust-fallback.webp` in the still layout. If the print is missing, retain the image's alt text.

## 5. The phone 3D scan (owner capture, then our pipeline)

### 5.1 Capture (owner)

- **App:** Scaniverse (free, iPhone and Android), Polycam, or KIRI Engine. Use **object or photo mode**, not room mode. On an iPhone Pro, photogrammetry mode beats LiDAR for faces.
- **Light:** bright, even and diffuse, such as an overcast window or two lamps either side. No hard shadows, no direct sun.
- **Subject:**
  - Sit on a stool and stay perfectly still, with a neutral face and eyes open, looking at one fixed point.
  - Hair as on the site. Clean-shaven. No glasses or hat. Plain crew-neck top. Ears visible if possible.
- **Operator:** a second person walks two slow full circles around you, one at eye height and one about 30° above looking down. Cover the crown, under the chin and the back of the head. Roughly 150 – 250 photos, or a 60 – 90 s pass in video mode.
- **Export:** GLB or OBJ at the highest quality, mesh only (texture optional).
- **Drop in:** `materials/scan/head-raw.glb` (or `.obj`, plus any `.mtl` and texture). The folder is gitignored, like the rest of `materials/`. *Superseded 2 Dec 2026: the input is now the finished `head-final-grey.glb` (see §11 D2).*
- Also drop 2 – 3 **phone photos** from the front and three-quarter views in the same light at `materials/scan/ref-*.jpg`. They are references for the print and for the Kling stills.

### 5.2 Preparation (us, in Blender with a script)

1. Delete the background and the floor. Crop at mid-chest.
2. Normalise so chin-to-crown = 1 unit, the eye line is at y = 0 and the head faces −z.
3. Apply a light Laplacian or Taubin smooth. Voxel-remesh at about 1.5 mm if the mesh is non-manifold.
4. Decimate to 120 – 180k triangles.
5. Bake ambient occlusion and cavity into vertex colours.
6. Mark six anchor vertices (§3.2) and export their position and normal.
7. Run `scripts/pack-bust.mjs` (new, about 80 lines). It quantises positions to u16, oct-encodes normals to i16×2, stores AO and cavity as u8×2, Morton-sorts the triangles, writes u32 indices and gzips the result to `public/media/bust.bin`. It also writes `public/media/bust.json` with the bounds, anchors, framing and yaw limits.
8. Render one fallback print to `public/media/bust-fallback.webp`.

If the back of the scan has holes, cap the yaw toward that side. Heliotrope caps one side at 1.08 rad for exactly this reason.

## 6. Kling and stills: exact production instructions

**Shared rules for every Kling job:**

- Image-to-video, with the start frame = the approved still. Fixed, locked-off camera.
- Plain flat background in **#175236** bottle green, or plain paper #e9e3d0 where noted.
- No text, no logos, no extra people. Same clothing in every clip.
- Use the highest-quality mode on your plan, 1080p.
- Download the original MP4 and never re-upload a compressed copy. Keep the native fps; we re-encode.
- **Negative prompt for every job:** `text, watermark, logo, extra fingers, distorted face, morphing features, changing hairstyle, glasses, hat, camera shake, zoom, cut, second person, busy background, bokeh lights`

### 6.1 The source still — decision D1

Our print shader makes any likeness two-tone, so the source still decides the *character*, not the colour.

- **D1-A (recommended): photo-real reference.** One clean frontal head-and-shoulders photo of you taken in the §5.1 light, against a plain wall that you later key to #175236. Kling animates real footage of you, and our shader prints it, so it matches the scan exactly. No generator needed.
  - Save as `materials/stills/source-front.png`, at 2048 px or more on the long side.
- **D1-B: cartoon still**, the path in the earlier handoff. Generate it in any image model, Kling's own image tool included, from one of your reference photos.
  - **Prompt:** `Head-and-shoulders portrait of the young man in the reference photo, editorial cartoon illustration, clean confident ink linework with flat two-tone shading, swept-back short black hair, same eye shape and face proportions as the reference, direct calm gaze at the viewer, clean-shaven, smooth skin with no pores or stubble, plain crew-neck t-shirt, centred, shoulders square to camera, solid flat bottle-green background #175236, character limited to cream #e9e3d0 and deep green #0d3523 tones, no text, no border, 3:4 portrait`
  - Generate 6 – 8 and pick one whose likeness you'd sign off. Then generate the **three-quarter left** and **three-quarter right** views by adding `, head turned 35 degrees to his left` (and right), with the chosen image as the reference.
  - Save as `materials/stills/cartoon-front.png`, `cartoon-left.png` and `cartoon-right.png`.
- Either way, **nothing goes to Kling until you approve the still in writing.**

### 6.2 Identity clips (only after D1 is approved)

| ID | File | Ratio · length | Start / end frame | Kling prompt | Used in |
| --- | --- | --- | --- | --- | --- |
| A | `arrive.mp4` | 16:9 · 5 s | start = source still | `The man sits perfectly still, then slowly lifts his chin a few degrees and settles his gaze into the camera, a calm half-breath, subtle natural blink once. Locked-off camera, plain flat bottle-green background, even soft studio light, no camera movement.` | Paint-back under the sheet (§3.3); arrival scrub if wanted |
| C | `walk.mp4` | 16:9 · 5–8 s | start = source still | `The man turns from the camera and walks calmly to the right edge of frame, the plain background slowly darkening to deep green, steady locked-off camera, smooth natural gait, waist-up framing.` | Optional, between Specimens and Roles |
| D | `turn.mp4` | 1:1 · 5 s | start = still looking left (3/4 left) · end = 3/4 right | `The man slowly turns his head from his left to his right in one smooth continuous motion, shoulders and body completely still, eyes leading the turn slightly, neutral expression, locked-off camera, plain flat bottle-green background.` | Only if the scan is not ready: Experience figure turn (§3.6) and Letter gaze |
| E | `contact.mp4` | 16:9 · 5 s | start = source still | `The man looks at the camera and gives a small, warm, closed-mouth smile and a slight nod, then holds perfectly still for the final second, locked-off camera, plain flat bottle-green background, even soft light.` | Letter (§3.7): last frame plus cutout |

- If your Kling version lacks an end-frame option for D, run it with the start frame only, and pick the take whose last second faces three-quarter right.
- **What to send back for each clip:**
  - the MP4 in `materials/kling/`;
  - for E, also a PNG of the exact last frame, `contact-last.png`, which we cut out to alpha.
- **What we do with them:**
  - extract frames;
  - track A and E offline with MediaPipe Face Landmarker, so any pins can ride the film (Ondine-style `track.json`, `[x%, y%, scale]` per frame);
  - encode, then move the results into `public/media/`.

### 6.3 Specimen cover loops (independent of D1)

Start each one from **the existing canvas schematic** for that specimen, which we export to `materials/stills/cover-<name>.png` at 1024×1024. That keeps the loops on-palette and truthful. Run image-to-video at **1:1**, 5 s, start frame = that PNG. Square suits the Sable front face, and the phone plate crops it to 4:5.

| File | Kling prompt (append the shared negative prompt) |
| --- | --- |
| `cover-midi.mp4` | `Abstract piano-roll diagram on deep green: cream note bars scroll slowly from right to left in time, a few bars glow lime as they cross the centre line, flat graphic style, no keyboard, no text, seamless loop, static camera.` |
| `cover-leadsheet.mp4` | `Abstract music diagram on deep green: a single cream melody line gains two softer inner voices beneath it, then the three lines become a gently pulsing audio waveform, flat graphic style, no notation text, seamless loop, static camera.` |
| `cover-imagej.mp4` | `Abstract scientific diagram on deep green: concentric cream contour lines of a brain section breathe slightly, four small square regions of interest draw on one at a time with a lime outline, flat graphic style, no microscope photo, no text, seamless loop, static camera.` |
| `cover-cells.mp4` | `Abstract data visualisation on deep green: hundreds of small cream points drift and slowly gather into three distinct clusters, one cluster lime, flat graphic style, no axes text, seamless loop, static camera.` |
| `cover-signalor.mp4` | `Abstract system diagram on deep green: six thin horizontal lanes with small cream blocks travelling along them at different speeds, one block briefly lime, flat graphic style, no words, no numbers, no logos, seamless loop, static camera.` |
| `cover-syllabus.mp4` | `Abstract document diagram on deep green: a page of cream text bars dissolves into a tidy ranked list of bars, the top bar highlighted lime, flat graphic style, no readable words, seamless loop, static camera.` |

- The Signalor footage must show no customer data, names or readable text. The ImageJ footage must show no real slide photograph.
- **Phone versions:** we crop 4:5 from the square output, so keep the motion centred in the prompt.

### 6.4 Where files go and what we produce

```
materials/                      (gitignored; owner drop-off)
  scan/head-final-grey.glb  ref-*.jpg
  stills/source-front.png | cartoon-*.png   cover-*.png (we export these)
  kling/arrive.mp4  walk.mp4  turn.mp4  contact.mp4  contact-last.png  cover-*.mp4
public/media/                   (built by us, committed)
  bust.bin  bust.json  bust-fallback.webp  ghost.png
  arrive/  d/###.webp  m/###.webp          (frame sequences, 24 fps)
  contact.mp4  contact-last.webp  contact-cut.webp
  cover-<name>.mp4  cover-<name>-m.mp4  cover-<name>.webp  cover-<name>-thumb.webp
  track-arrive.json  track-contact.json
```

**Encoding.** These commands are our recommendations; the Scrolltide prompts ship pre-built assets.

- Frame sequence:
  ```bash
  ffmpeg -i clip.mp4 -vf "fps=24,scale=1600:-2:flags=lanczos" -c:v libwebp -quality 78 -compression_level 6 d/%03d.webp
  ```
  For the phone tier (`m/`), add `crop=ih*3/4:ih` before `scale` and scale to 810.
- Loop MP4:
  ```bash
  ffmpeg -i in.mp4 -an -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -movflags +faststart out.mp4
  ```
  Then take the poster from the first frame and a 112 px thumbnail.
- Scrubbed MP4 (only on the Threshold path): add `-g 1 -keyint_min 1 -sc_threshold 0` and keep it ≤ 1280 wide.

## 7. Phones, reduced motion and the frozen film

The draft implements this as `.still`.

- **When it applies:** below 900 px wide, under `prefers-reduced-motion: reduce`, or when the media for a scene is missing, that scene drops to normal document flow.
- **In that layout:**
  - Name, then figure poster, then the six readings as a 2- or 3-column list, then lede, CTAs and caption.
  - The index row, then each plate stacked with its window above its sheet.
  - The ledger with the figure as a small stamp, which never covers text.
  - The wordmark, poster and links.
- Nothing is pinned, scrubbed or dissolved, and loops stay paused on their posters. Keyboard order follows the DOM.
- On phones the WebGL bust is allowed (one context, dpr ≤ 2) but has no pointer parallax.
- **Frozen-film acceptance:** with motion off, the page still shows the name, the six proof numbers as links, the six specimens as links, all seven roles with dates, education and contact. This was checked by hand with Playwright for the current build; add it to `scripts/` as an automated check.

## 8. Engineering plan

- **New:**
  - `src/stage/` (Stage canvas, print shader, pose regimes, anchor projection, frame chaser);
  - `src/stage/deform.ts` (shared constants);
  - `src/components/SpecimenIndex.tsx` (index row, sheet, runway);
  - `scripts/pack-bust.mjs`;
  - `scripts/media.mjs` (the ffmpeg wrappers above).
- **Changed:**
  - `src/router.tsx`: the registry stays `arrive, measure, shelf, roles, study, letter`; Arrive and Measure share one pinned section.
  - `Proof.tsx` becomes the pin layer.
  - `Specimens.tsx` hosts the index, sheet and runway around the existing canvas.
  - `Film.ts` folds into the stage.
- **Kept:** `src/engine/Archive.ts` with its constants and the checker's archive rule. `src/lib/covers.ts` stays as the poster and fallback source, and exports the cover PNGs.
- **Checker updates in the same commits:**
  - the six scene ids in order;
  - one stage canvas with `aria-hidden` and a text equivalent;
  - pins are `<a>`;
  - no GSAP, Lenis or `next`;
  - the media budget is enforced by file size;
  - the forbidden strings still apply.
- **Unchanged:** content in `src/content.ts`, case pages, `/cv`, the header behaviour (`scrollY > 20`, pill), routes, SEO, the Pages build and the palette.

## 9. Order of work

1. **Owner review of this PRD and the v3 draft.** Answer D1 – D4 (§11).
2. Build the stage with the **current still** through the print shader. The draft's hero, pins, sheet, index, ledger and Letter all work without any new media. Browser-check desktop, 390 px and reduced motion; open a case and come back to the same plate; read `/cv`.
3. Owner captures the scan (§5.1). We prepare and pack it (§5.2), swap it into the stage, place the anchors and tune the yaw limits.
4. Export the cover schematics to PNG. The owner runs the six cover loops (§6.3); we encode them and drop them in.
5. After D1 approval: the owner runs Kling A, D and E (§6.2); we track, encode and wire the paint-back and the Letter handoff.
6. Final pass: budgets, Lighthouse, contrast, keyboard, print CSS and the frozen-film check.

## 10. Done when

- On desktop with motion, the figure is on screen from the name to contact, and every boundary is one of the authored beats in §3, not a fade-up.
- The six readings are links whose leaders ride points on the head.
- The index shows all six projects with a number before any interaction. Scrolling turns the Sable shelf; opening dives into the case; Back returns to the same front object.
- Phones, reduced motion and missing media all show the full landing as text plus posters.
- `npm run verify` checks the full build, frozen film, shelf round trip, rooms, Archive bundle and holding page. The existing dependency, case-number and licensed-source rules still apply.

### Phase C audit · 1 Dec 2026

Lighthouse 12.8.2 measured the locally previewed production pages with a fresh Chrome profile per route and device. Scores below run from the pre-audit build to the audited build.

| Route | Mobile performance | Desktop performance | Accessibility, both | Best practices, both |
| --- | ---: | ---: | ---: | ---: |
| `/` | 84 → 93 | 99 → 100 | 100 → 100 | 100 → 100 |
| `/work/midi-composer` | 90 → 91 | 100 → 100 | 100 → 100 | 100 → 100 |
| `/cv` | 91 → 95 | 100 → 100 | 100 → 100 | 100 → 100 |

- Keyboard navigation reaches the skip link, header, six proof links, index, shelf and case. Escape returns focus to the same shelf control and restores its position. NVDA in Chrome reads the portrait as “Two-tone dotted portrait of Zhuoxi Chen” and announces all six pins as links. Decorative canvases stay out of the accessibility tree.
- Resting text was checked against the rendered backgrounds, including the translucent header. The lowest measured ratio after the fixes was 4.62:1. The CV prints in black on white (21:1) and downloads as `Zhuoxi-Chen-CV.pdf`.
- The gate limits all of `public/media/` to 25,000,000 bytes and each file to 6,000,000. The audited tree contains 197,134 bytes. The largest file is the 91,528-byte portrait.
- In the Rollup module audit the entry fell from 460,493 to 320,824 bytes (150,823 to 104,253 gzip). Case figures, populated room decks and the Signalor readout load on demand. Three stays in the lazy Archive chunk.

### Phase C2 audit · 4 Dec 2026

Lighthouse 12.8.2 audited the local production preview in a fresh Chrome profile for each run. Both headless Chrome and the separate visible Chrome window used the Intel Iris Xe via ANGLE/D3D11. Desktop landing performance, accessibility and best practices scored 100 in both windows before and after.

| Route | Mobile performance, before / after | Desktop performance, before / after | Accessibility, both | Best practices, both |
| --- | ---: | ---: | ---: | ---: |
| `/` | 95 / 95 | 100 / 100 | 100 / 100 | 100 / 100 |
| `/work/midi-composer` | 89 / 93 | 100 / 100 | 100 / 100 | 100 / 100 |
| `/cv` | 95 / 95 | 100 / 100 | 100 / 100 | 100 / 100 |

Inlining the existing case stylesheet in the prerendered HTML let the case title and question paint sooner. First contentful paint on the mobile MIDI case fell from 2.3 s to 1.7 s.

NVDA 2026.3 in Chrome read “Loading scan · 0%” and “Heading 036° · at rest” on demand and identified “Replay the print” as a button. While the mesh streamed and the pointer changed the heading, neither field produced unsolicited progress announcements. Both are ordinary text and the decorative dial is hidden from the accessibility tree. Replay is a native button with a 2 px focus outline, responds to the keyboard and disappears from the still layout. Keyboard traversal reached the skip link, all six proof pins and all six index links. Enter opened the shelf’s front case and Escape returned focus to the same shelf control.

At 1440×900 and 1024×768, the live print was sampled at rest and at both turn limits. Black and white text masks located glyph pixels. A second capture of the frozen frame with transparent text supplied the background beneath each pixel. Each row gives the lowest ratio across all six frames. All 60 measurements matched before and after the bundle split.

| Text | Foreground | Background at lowest contrast | Minimum |
| --- | --- | --- | ---: |
| Both name halves, italic role, lede, figure caption, Replay | `#e9e3d0` | `#175236` | 7.125:1 |
| Eyebrow | `#d7f264` | `#175236` | 7.304:1 |
| Seeking line, print source, heading readout | `#cad1bd` | `#175236` | 5.820:1 |

The checked-out `public/media/` totals 1,760,396 bytes on Windows (1,760,288 bytes in Git with LF endings). The five largest files are `bust.bin` (1,554,416 B), `schematics/cover-imagej.webp` (36,242 B), `bust-motion-900.webp` (35,946 B), `schematics/cover-leadsheet.webp` (26,592 B) and `bust-motion-700.webp` (25,216 B).

Cold visits to `/` used a new Chrome context with caching disabled. Totals sum every request in the network log through two seconds after network idle and the first live or still frame, without scrolling.

| Visit | Before | After |
| --- | ---: | ---: |
| 1440×900 desktop | 1,823,986 B (9 requests) | 1,825,754 B (11 requests) |
| 390×844 phone | 364,318 B (13 requests) | 350,791 B (13 requests) |

| Production JavaScript | Before, raw / gzip | After, raw / gzip |
| --- | ---: | ---: |
| Entry | 351,760 / 116,340 B | 317,497 / 102,819 B |
| Stage | Included in entry | 34,810 / 14,307 B |

Gzip sizes use Node 22's default `gzipSync` on the built files. Desktop fetched the engine and its shared frame clock. Phone and reduced-motion desktop skipped the engine. Temporarily reinstating the static import moved the mesh pass into the entry, and both browser checks failed on its URL. Restoring the split made both pass, and the motion desktop fetched the identified chunk and reached the live frame.

### Phase L audit · 14 Dec 2026

**0 · Launch path.** The site build now uses the same checked-in files as the gate. It waits up to 90 polls at 20 s intervals for successful main push checks on the selected SHA. Nine simulated outcomes and one read-only query passed. The holding build is unchanged. No deployment ran.

A clean main clone at `889c422` passed `npm ci`, `npm run build` and `verify-public dist` without private inputs. The first attempt with installed Chrome returned before the PDF existed. Setting the build's existing `CHROME_PATH` to Chromium 153 headless shell produced the two-page PDF. The dry run scanned 116 files and found zero private inputs. Its 65 output files totalled 4,968,351 B. C2 has no dist inventory.

| Largest dry-run files | Bytes |
| --- | ---: |
| `media/bust.bin` | 1,554,416 |
| `media/character/idle.webp` | 761,548 |
| `assets/Archive-DsiIiuYF.js` | 536,268 |
| `assets/index-DSTeyxgY.js` | 329,946 |
| `cv.pdf` | 184,856 |

**LA · Study.** Removing the three empty rooms reduced Study from 1189.64 to 724.42 px at 1440×900 and reduced motion, 1085.41 to 663.19 at 1024×768 and 1567.80 to 656.86 at 390×844. Education retained its heights of 604.42, 567.52 and 592.86 px. The gap to Letter was 0 px throughout. The populated browser fixture kept the print within 0.00 px of its dock and 15.39 px clear of the header. Nine deliberate regressions failed the checks.

**1 · Lighthouse.** Each run used Lighthouse 12.8.2 and a fresh Chrome 158 profile with gzip for text and the actual 404 status and body. Desktop home reached the live mesh on Intel UHD Graphics via ANGLE/D3D11. C2 used Intel Iris Xe. The table gives performance at four points in L. These are the baseline, the title fix, the content audit and the approved label fix. C2 shows its final scores. Dashes mean C2 did not measure the route.

| Route | C2 mobile / desktop | L mobile | L desktop | Accessibility, both | Best practices, both |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 95 / 100 | 95 → 96 → 95 → 95 | 100 → 100 → 100 → 100 | 100 | 100 |
| `/work/midi-composer` | 93 / 100 | 97 → 97 → 97 → 97 | 75 → 100 → 100 → 100 | 100 | 100 |
| `/cv` | 95 / 100 | 95 → 95 → 95 → 95 | 100 → 100 → 100 → 100 | 100 | 100 |
| `/nope` | — | 96 → 98 → 96 → 96 | 100 → 100 → 100 → 100 | 100 | 96 |

Reserving the desktop title space before hydration reduced MIDI cumulative layout shift from 1.000 to 0.002992. All five settled screenshots stayed pixel-identical. Mobile MIDI first contentful paint was 1.654 s before, 1.655 s after, 1.653 s at the content audit and 1.655 s on the audited build (C2 2.3 → 1.7 s). The 404 response explains the missing page's best-practices deduction.

**2 · Keyboard and NVDA.** C2 used NVDA 2026.3 and tested six proof links, six index links, Replay and shelf return. In a normal Chrome window, NVDA 2026.3.2 read the model card, Output and the heading on request. With the lens active it read 0.95 and 0.05. Eleven Output changes produced one final result. Replay changed the heading 26 times and Output eight times in 2.625 s. Only the button names were announced at the endpoints. A keyboard Skip restored Replay in 86 ms.

- The header obscured the skip link on seven visits. The selected index also covered its focus ring. After the focus fixes, all 258 tab targets were on top at their centres.
- The picker lost focus while disabled. It now restores focus after the 1.2 s pick unless the visitor has moved on. Fragment links and Back now resume at the chosen section or proof. NVDA distinguished the pin labels, values and units and read the case title without an initial blank.
- Both model choices, all six pins, six index entries and the shelf worked by keyboard. Escape and Back restored the selected cover. NVDA read the cover caption and continuous question. All five rail positions set `aria-current="location"`. Education has no controls. The next stops were LinkedIn, GitHub, CV and PDF. The missing page's work link led back to the index.

**3 · Contrast.** Transparent, black, white and normal captures located the backgrounds beneath glyphs. Across 28 frames, all 290 readings on the requested additions passed before and after the label fix. C2 had 60 measurements. Tests included the resting head and both ±1.25 rad limits on the two moving desktops, phone and reduced motion. Ratios are minima.

| Text | Foreground | Background | C2 same pair | L |
| --- | --- | --- | ---: | ---: |
| Model card title, terms, values, Output, picker and Replay | `#e9e3d0` | `#175236` | 7.125 | 7.125 |
| Status and Letter caption | `#cad1bd` | `#175236` | 5.820 | 5.820 |
| Case caption, 404 title, copy and link, Letter copy and links | `#e9e3d0` | `#175236` | 7.125 | 7.125 |
| Read-along at rest | `#526b59` | `#e9e3d0` | — | 4.538 |
| Read or static question | `#0d3523` | `#e9e3d0` | — | 10.553 |
| Letter label | `#d7f264` | `#175236` | 7.304 | 7.304 |

The 76 extra Measure readings found a contrast failure at rest. On `#175236`, the Honors qualifier rendered as `#98ae97` at 1440 (3.848) and `#8fa791` at 1024 (3.529). The small label reached `#a4b39d` at 1024 (4.142). The owner approved an 84% floor on the label's response to the angle. Compositing the declared colours at that opacity gives `#adbda7` (4.622) for the qualifier and `#c7ccb7` (5.551) for the label. Chrome’s strongest glyph pixels at both widths measured `#aebca8` (4.597) and `#c8cbb8` (5.526) respectively. The scroll reveal still fades to zero.

Across 306 pin samples on three viewports, the label equation matched within 0.000001. Ring positions and opacities, leader paths, line opacity and dash offsets were unchanged. Saving ring opacity separately fixed nine mismatches in 18 pins on reload. Applying the previous opacity values again failed the new contrast check at all three sizes, including 900×1800 (2.766 before, 4.622 after).

**4 · Budgets.** The 25 files under `public/media/` total 2,529,174 B in Git and on disk (C2 1,760,288 and 1,760,396 B respectively). Before the label fix, dist had 65 files totalling 4,964,779 B. The audited dist has 65 files totalling 4,964,937 B. The five largest media files follow in descending order for each build. Before L, the entry was 329,946 B raw and 107,042 B gzip.

| C2 | Bytes | L | Bytes |
| --- | ---: | --- | ---: |
| `bust.bin` | 1,554,416 | `bust.bin` | 1,554,416 |
| `schematics/cover-imagej.webp` | 36,242 | `character/idle.webp` | 761,548 |
| `bust-motion-900.webp` | 35,946 | `schematics/cover-imagej.webp` | 36,242 |
| `schematics/cover-leadsheet.webp` | 26,592 | `bust-motion-900.webp` | 35,946 |
| `bust-motion-700.webp` | 25,216 | `schematics/cover-leadsheet.webp` | 26,592 |

Cold Chrome visits used a fresh context, caching disabled and no scrolling. Totals include every request through two seconds after network idle and the first live or still frame. Each cell is bytes (requests), using CDP `Network.loadingFinished.encodedDataLength`. C2 reported only home. The desktop reached the live frame, and the phone used the still layout.

| Viewport and route | C2 before → after | L after keyboard fixes | L content audit | L after label fix |
| --- | ---: | ---: | ---: | ---: |
| 1440×900 `/` | 1,823,986 (9) → 1,825,754 (11) | 1,845,916 (12) | 1,846,221 (12) | 1,846,262 (12) |
| 1440×900 `/work/midi-composer` | — | 376,409 (9) | 376,578 (9) | 376,588 (9) |
| 1440×900 `/nope` | — | 235,813 (7) | 236,112 (7) | 236,123 (7) |
| 390×844 `/` | 364,318 (13) → 350,791 (13) | 344,710 (12) | 345,012 (12) | 345,050 (12) |
| 390×844 `/work/midi-composer` | — | 376,409 (9) | 376,578 (9) | 376,588 (9) |
| 390×844 `/nope` | — | 235,813 (7) | 236,112 (7) | 236,123 (7) |

| JavaScript, raw / Node 22 gzip in B | C2 after | L after keyboard fixes | L content audit | L after label fix |
| --- | ---: | ---: | ---: | ---: |
| Entry | 317,497 / 102,819 | 330,326 / 107,482 | 330,829 / 107,675 | 330,900 / 107,690 |
| Stage | 34,810 / 14,307 | 63,746 / 25,265 | 63,746 / 25,268 | 63,766 / 25,271 |

**5 · Browser smoke.** Chromium 153.0.8010.12, Firefox 155.0 and WebKit 26.6 passed all 24 visits across the four routes at 1440×900 and 390×844, with zero page errors. Six proof and six case links matched the content in every home visit. All three desktops reached the live film and all phones showed posters. With WebGL2 disabled and an explicit alternate base URL, another 24 visits passed, including all six still home visits.

**6 · Dist audit.** All ten HTML documents matched the expected title, description, share metadata and `og.jpg`. This includes the `/work` redirect and the noindex 404. The sitemap contains exactly eight URLs (home, six cases and CV). Robots allows crawling. No email address, `#aside`, Aside dock or old empty-room sentence occurred in the 65 files. Signalor shows read-only counts and reason codes without identifying tenants or exposing payloads. The CV printed 69 text elements in black on white and downloaded as `Zhuoxi-Chen-CV.pdf`, byte-identical to the 184,856 B two-page file.

Of 21 external destinations, 20 returned HTTP 200. These covered the GitHub profile, seven public repositories, the MIDI writeup, runbook and three predictions, two leadsheet files plus the MP3, both Allen files and both Syllabus tests. LinkedIn returned 999. All seven repository visibility checks returned 200 and public.

The 23 rasters below were visually inspected, including the cartoon sprite sheet. Only `ghost.png` derives from a photo. No recognizable photograph appears.

| Raster in dist | Pixels | Bytes |
| --- | ---: | ---: |
| `og.jpg` | 1200×630 | 56,556 |
| `media/bust-fallback.webp` | 540×700 | 17,462 |
| `media/bust-motion-700.webp` | 700×907 | 25,216 |
| `media/bust-motion-900.webp` | 900×1167 | 35,946 |
| `media/bust-still-216.webp` | 216×280 | 4,484 |
| `media/bust-still-270.webp` | 270×350 | 6,408 |
| `media/bust-still-324.webp` | 324×420 | 8,262 |
| `media/ghost.png` | 16×21 | 372 |
| `media/character/idle.webp` | 1536×1992 | 761,548 |
| `media/character/poster-216.webp` | 216×280 | 724 |
| `media/character/poster-24.webp` | 24×31 | 132 |
| `media/character/poster-270.webp` | 270×350 | 988 |
| `media/character/poster-324.webp` | 324×420 | 1,266 |
| `media/character/poster-540.webp` | 540×700 | 2,670 |
| `media/character/poster-72.webp` | 72×72 | 284 |
| `media/character/poster-88.webp` | 88×114 | 518 |
| `media/character/poster-96.webp` | 96×96 | 434 |
| `media/schematics/cover-cells.webp` | 1024×1024 | 20,208 |
| `media/schematics/cover-imagej.webp` | 1024×1024 | 36,242 |
| `media/schematics/cover-leadsheet.webp` | 1024×1024 | 26,592 |
| `media/schematics/cover-midi.webp` | 1024×1024 | 10,022 |
| `media/schematics/cover-signalor.webp` | 1024×1024 | 6,180 |
| `media/schematics/cover-syllabus.webp` | 1024×1024 | 6,362 |

The 116 digit-bearing text nodes comprised 64 on home, 33 on cases, 18 on CV and one on the 404. Three task and four region ordinals moved into `src/content.ts`. All 116 now match the source or a direct composition of its fields. The ten extracted page texts and all six live articles, controls and captions matched before and after. The table includes dynamic readings and artwork separately.

| Surface | Displayed numbers | Source in `src/content.ts` |
| --- | --- | --- |
| Arrive, pass and Letter | Class and seeking 2027, Fig. 1 and 3, Input 16×21, Conv 1–3 at 3×3, loading 0–100%, signed heading in whole degrees (036° at rest), complementary probabilities 0.00–1.00 | `person.eyebrow/seeking`, `arrival.caption/loading/heading`, `forwardPass.input/conv`, `letter.caption/held`, `readout.values` |
| Measure | 6 readings, 66.3% and 8 classes, 0.637 and 10 labels, `~58%` top-1 and `~91%` top-5, 796 and R² 0.65, 6 topics, 7 quarters | `ui.proofReadout`, `proof[0..5].value/qualifier` |
| Work | 01–06 and the corresponding evidence below. Spotify 796 and R² 0.6536 retain the original precision of this note | `ui.specimenNumber/indexNumber/coverCaption`, `specimens[].evidence`, `also[0].note` |
| Experience | 01–07 / 07. Jul 2026–present, Jun–Sep 2026, Jan–Jun 2026, Apr 2025–Mar 2026, Aug–Sep 2025, Sep 2024–Aug 2025, Sep 2024–Jun 2026. Six topics, eight criteria, five components and six calculations | `rooms.number/plate`, `experience[0..6]` |
| Education | 2023–2027, expected June 2027, seven quarters, Mar 2025 twice and Apr 2025 | `rooms.start/finish`, `education.dates/honors/certificates` |
| MIDI | May 2026, tasks 1–3, ten tags and ten seconds, 280 features, five layers, eight composers, ResNet34, 0.663, 0.637, predictions1–3.json | `specimens[0].dates/inquiry/method/evidence/links`, `methodUI.task` |
| Leadsheet | June 2026, four layers, 256, ≈ 4.0, Top-1 ≈ 58%, Top-5 ≈ 91%, ≈ 9 from 22, 16 kHz | `specimens[1].dates/method/evidence/limits` |
| ImageJ | April 2025 – March 2026, regions 1–4, 4 calibrated ROIs | `specimens[2].dates/question/evidence`, `ui.ordinal`, `methodUI.region` |
| Allen | June 2026, 2,333 metadata records, 1,920 mouse and 413 human | `specimens[3].dates/evidence` |
| Signalor | July 2026 – present, 6 topics in both readout and evidence | `specimens[4].dates/method/evidence` |
| Syllabus and lists | December 2025. The existing cover draws 1–4, matching `ui.ordinal`. Native method lists number the source steps 1–3 (Allen 1–2) | `specimens[5].dates`, `ui.ordinal`, `specimens[].method` |

#### Keyboard follow-up · 14 Dec 2026

With Character selected, Tab moved focus to the first proof while the 450 ms dissolve still hid its label and outline. The owner approved finishing the handoff on keyboard entry once the scan is ready. Ordinary scrolling keeps the dissolve. The first visible frame arrived after 449 → 6 ms at 1440×900 and 452 → 7 ms at 1024×768. The new Character test failed on the original build at both widths with zero label opacity and disabled hit testing. Both now show the complete Specimen and an interactive link on the first focused frame.

In Chrome with NVDA 2026.3.2, one of 56 checkpoints failed before the change and all 56 passed afterward. The picker made 13 probability updates and announced one result. Character Replay changed the status seven times with no live-region updates. Education led directly to the Letter links. All 366 contrast samples passed again.

Lighthouse 12.8.2 scores matched the final L scores above on both builds. Desktop MIDI CLS measured 0.002992 and 0.013594 in these runs. Mobile MIDI first contentful paint measured 1.655 and 1.653 s. The entry stayed at 330,900 B (107,690 gzip). Stage grew from 63,766 to 63,848 B (25,271 → 25,304 gzip). The 65-file build grew from 4,964,937 to 4,965,019 B. Media and request counts stayed unchanged.

| Cold visit | C2 final B (requests) | Before B (requests) | After B (requests) |
| --- | ---: | ---: | ---: |
| 1440×900 home | 1,825,754 (11) | 1,846,262 (12) | 1,846,296 (12) |
| 390×844 home | 350,791 (13) | 345,050 (12) | 345,051 (12) |
| MIDI at either size | — | 376,588 (9) | 376,592 (9) |
| Missing page at either size | — | 236,123 (7) | 236,126 (7) |

The three engines passed all 24 visits again and all 24 with WebGL2 disabled. The 23 rasters, ten page texts, 116 numeric nodes, metadata and sources matched the previous build. The privacy scan found no email, empty room copy, Aside section or dock.

### Phase M · 16 Dec 2026, rechecked 21 Dec 2026

Three cold visits to `/` per viewport in Chrome 159 gave identical totals using the L method above. Each cell gives CDP bytes (requests).

| Viewport | L final | Keyboard follow-up | M · Character |
| --- | ---: | ---: | ---: |
| 1440×900 | 1,846,262 (12) | 1,846,296 (12) | 1,036,728 (12) |
| 390×844 | 345,050 (12) | 345,051 (12) | 340,249 (12) |

At 1440×900, `85e8608` requested `bust.bin` (1,554,416 B) at 505 ms in Chrome 159. The Character hero skipped the mesh. In the 16 Dec keyboard pass, Tab entered Measure at 3,453 ms and the mesh request began at 3,471 ms. The phone fetched only the 270 px Character poster for the portrait.

On 21 Dec, all six readings stayed usable while the scan downloaded and the Character dissolved into the bust. The leaders and rings appeared on the finished bust. Reloading Measure restored all six links on the first frame with either portrait selected, even when HTML delivery paused before the shelf. Positions saved by the live version kept the same clickable links during the fade.

Lighthouse 12.8.2 on `/` scored 94, 94 and 95 for mobile performance, compared with 95 for L and the keyboard follow-up. Desktop performance, accessibility and best practices stayed at 100 in all three runs. Mobile accessibility and best practices also stayed at 100.

## 11. Owner decisions

- **Photo privacy (2 Dec 2026).** The owner's real photo is never shown recognisably anywhere (site, share image, docs, repo). It exists only as `public/media/ghost.png` (16x21). The 3D scan print and the cartoon are allowed.
- **Specimen and Character.** A first visit opens on the Character; a stored choice wins (owner, 15 Dec 2026).

- **D1 — source still:** photo-real reference (recommended) or cartoon. See §6.1.
- **D2 — scan resumed.** The owner paused P7 on 1 Dec 2026 and resumed it on 2 Dec 2026. The final bust is `materials/scan/head-final-grey.glb` (from the private repo via `npm run materials:sync`): the owner's scanned face with Meshy 7.5 hair and a 6% jaw slim, grey geometry only, not mirrored. It replaces §5.1's `head-raw.glb`, and §5.2 starts from it. Kling clip A remains optional for the Arrive paint-back.
- **D3 — archive: decided.** Keep the Sable shelf and dive, and add the index row, data sheet and scroll runway (§3.4).
- **D4 — optional beat:** walk clip C between Specimens and Experience (adds about 4 – 6 MB).
- **Email:** the owner chose to leave it off the site on 1 Dec 2026.

### P7-fix decisions (2 Dec 2026)

- **D-a.** Print at one CSS pixel per cell. Round to device pixels and cap the pixel ratio at two. Reviewers can use the `cell` query parameter for coarser prints up to four CSS pixels.
- **D-b.** P7-fix-b may add three interactions from Valente. The cursor may move the light, a click may send a ripple, and a scan band may cross the figure.
- **D-c.** The finished hair and back support a turn of 1.25 radians to either side. Reserve that clearance now. P7-fix-b will use the wider turn.
- **D-d.** Size the opening and Letter figures against the viewport. Let the chest extend beyond its bottom edge.
- **D-e.** Reserve clear space for the lede, actions and caption, with a dithered transition into the print. Place the name halves beyond the head throughout its allowed turn.
- During Measure, each proof ring and its centre dot count as one lime marker. The six markers and the bust may appear together. The four-element accent limit applies elsewhere.

## 12. Open items

- Solved by phase S: `npm run scrolltide:sync`
- Kling model names and options change; the prompts above are model-agnostic. Use the newest image-to-video model on your plan.
