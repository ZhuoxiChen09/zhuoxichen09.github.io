# PRD — Zhuoxi (Derrick) Chen personal site

**Repo:** `ZhuoxiChen09/zhuoxichen09.github.io`  
**Public URL:** `https://zhuoxichen09.github.io`  
**Owner:** Zhuoxi Chen (Derrick)  
**Audiences:** (1) 2027 new-grad ML / data / backend recruiters (2) MS/PhD admissions readers  
**Executor:** Codex (or equivalent agent), using the supplied local Scrolltide source.

**Status:** personal portrait direction selected. The [interactive design draft](design-review/index.html) is awaiting Derrick’s visual and motion sign-off. Start §11 implementation only after explicit approval. Exclude the former Astro pages, particle portrait, case copy and CSS.

---

## 0. How Codex must start

The three required prompts and source trees were verified in the owner’s local checkout. They are private inputs. A fresh checkout needs the following setup.

**Human, before the first Codex turn:**

1. Log into [scrolltide.co/templates](https://www.scrolltide.co/templates).
2. Open **Heliotrope**. Copy the **entire** prompt. Download official source if offered.
3. Open **Verge**. Copy the entire prompt. Download source.
4. Open **Sable**. Copy the entire prompt. Download source (Yearly/Lifetime 3D collection).
5. Optional backup if Heliotrope is locked on Monthly: **Cortex** + **Helix** (core library, any plan).
6. Drop those files into `vendor/scrolltide/` in this repo:
   - `vendor/scrolltide/heliotrope.prompt.txt`
   - `vendor/scrolltide/verge.prompt.txt`
   - `vendor/scrolltide/sable.prompt.txt`
   - `vendor/scrolltide/heliotrope/` (unzipped source)
   - `vendor/scrolltide/verge/`
   - `vendor/scrolltide/sable/`
7. After visual and motion sign-off, tell Codex which §11 steps to execute.

**Codex rules for those files:**

- Paste/use each prompt **untrimmed**. Scrolltide prompts are ~12k characters on purpose (type scale, motion curve, breakpoints, deps).
- Prefer official **source** over regenerating from the prompt when both exist.
- Do **not** start from a blank “premium personal website” prompt.
- Do **not** restyle to “more academic” by adding purple gradients, three feature cards, or centered hero screenshots.
- One change at a time after the first successful build.

---

## 1. Product intent

One English site that can be sent as a single URL in a job application **and** a graduate application.

It is not a Dribbble piece and not a CV dump. In the first viewport a stranger should know:

- Name: Zhuoxi (Derrick) Chen
- Now: UC San Diego, Cognitive Science (Machine Learning and Neural Computation) + Mathematics–Applied Science, class of 2027
- Seeks: 2027 new-grad roles in machine learning engineering, data engineering / analytics, and applied backend
- Also: research-shaped work (measurement, evaluation, limits) that a committee can read without a recruiter filter

Tone: precise, slightly editorial, lab-instrument rather than fashion lookbook. Claims always carry a number, a method, or a limit. No “passionate about,” no emoji, no fake testimonials.

---

## 2. Template decision (locked)

Scrolltide is a **hero / motion library**, not a career-site CMS. No single template is “personal website for jobs and grad school.” The build is a **stack of three templates**, then content replacement.

### Primary — Heliotrope (hero / art direction)

[Heliotrope](https://www.scrolltide.co/templates/heliotrope) supplies the two-ink rendering, pin geometry and pointer-follow motion. The subject is Zhuoxi (Derrick) Chen. Use his supplied frontal portrait and three-view study as the likeness references. See §5.2 for motion and fallback behavior.

**Why this one, not the rest of the 166:**

- Vertical is scientific / instrument / specimen, which matches cognitive science, neural computation, ImageJ histology, Allen Cell Types, and evaluation-heavy ML. A committee should read “lab,” not “streetwear drop.”
- Labels-on-a-bust is the interaction for this person: each pin is a live claim (composer ID, pipeline check, region measurement), not a decorative hotspot.
- Cursor-tracked bust is one memorable device. Recruiters remember it; faculty can ignore it and still read the type.
- Stack: React + Vite + raw WebGL2. Fits GitHub Pages.

**Do not use Valente.** Particle-cloud designer portrait is the wrong register (fashion-house identity) and is the failure mode of the old site.  
**Do not use KAEL-9, Otis, either., ODDBALL, goldie, Sprig, MIRÉ, fashion/runway templates.** Playful or product-commerce.  
**Do not use The Rotunda** as the whole site: 180 video screens of other people’s work, agency well, no research writing surface.  
**Do not use Lacuna** as the whole site: literary “cross out self” reading-room is off-brief for STEM admissions.  
**Do not use Fabrica as the homepage:** organ-atlas + quiz is a toy. Steal only the *pin / isolate / section* pattern for research case pages if useful.

Heliotrope is in the **3D collection** (Yearly / Lifetime, not Monthly). If source is locked, fall back to **Cortex** (neural diagnostic hero) + **Helix** (biology/blueprint) from the core library, keep the rest of this PRD.

### Secondary — Verge (page architecture)

[Verge](https://www.scrolltide.co/templates/verge) — full landing: studio thesis → selected work → testimonials; **all copy in one typed data file** that sections map over.

**Steal:**

- Single `content.ts` (or equivalent) as the source of truth for copy
- Long-scroll landing with distinct section types (not a stack of identical cards)
- Selected-work index that routes out
- Quiet proof after the thesis, not a logo marquee of employers

**Throw away:** cream / acid-green meadow fashion palette, testimonials, agency “studio thesis” voice. Remap testimonials → short **limits / honesty** notes (committees notice this; recruiters skip it).

### Tertiary — Sable (work archive → case pages)

[Sable](https://www.scrolltide.co/templates/sable) — 3D shelf of disc cases; opening a release rolls the disc and **dives through the hole into the release page**.

**Steal:**

- Work as an archive you *open*, not a grid of GitHub cards
- Hard navigation contract: index object → dedicated case route with a reverse transition
- Cover objects that can be Kling stills/loops (piano roll, brain section, syllabus sheet, cell feature plot, Kafka topic diagram)

**Throw away:** record-label copy, web-audio vinyl, “releases.” Rename to **Specimens** or **Cases**. Six objects, not a shop.

If Sable’s 3D shelf is too heavy for Pages/mobile, keep the **interaction contract** (click cover → dive to `/work/[slug]`) and implement covers as 2.5D panels with a WebGL or CSS dive. Do not silently become a Bootstrap card grid.

### Supporting motion language

- **Cortex** — “data pulses through a neural interface… mapping what’s happening inside the machine.” Use on Experience / Signalor, not as a second hero competing with the bust.
- **Helix** — precision / biology. Optional thin motif on research cases (ImageJ, Allen).
- **Camera** (exploded precision) — optional diagram language on method sections (model stack comes apart). Do not put an unexplained camera on the homepage.
- **Kling AI** — owner can generate short clips. Use as **cover loops and one hero atmosphere plate**, not as the site’s only identity (Threshold/Sanctum-style video films read as fashion, not a CV).

### Kling shot list (owner produces, Codex wires)

| File | Length | Use | Brief |
| --- | --- | --- | --- |
| `public/media/hero-grain.mp4` | 6–8s seamless | Optional atmospheric layer behind the portrait when motion is enabled | Subtle two-tone grain, clear facial features and text |
| `public/media/cover-midi.mp4` | 4s loop | Work cover | Piano roll notes advancing, dark, no UI chrome |
| `public/media/cover-imagej.mp4` | 4s loop | Work cover | Coronal section, four ROIs drawing on, then CSV numbers ticking |
| `public/media/cover-leadsheet.mp4` | 4s loop | Work cover | Single melody line gaining inner voices, then a waveform |
| `public/media/cover-signalor.mp4` | 4s loop | Work cover | Abstract topic lanes / counters. **No customer data, no real PII** |
| `public/media/cover-cells.mp4` | 4s loop | Work cover | Electrophysiology traces clustering |
| `public/media/cover-syllabus.mp4` | 4s loop | Work cover | PDF page dissolving into a ranked task list |

If clips are missing at build time, use stills with the same filenames (`.webp`) and do not block launch.

---

## 3. Dual-audience reading paths

Same pages, two scan patterns.

**Recruiter (15–45s):** Name → one-line role → 3 metric chips → 2–3 work covers → Experience titles/dates → LinkedIn / email / résumé PDF. They should never be forced through a WebGL tutorial.

**Committee (5–15 min):** Same hero, then work covers into **Question / Method / Evidence / Limits / Repo**. Education, lab, Provost Honors. Writing quality and honesty about holdout vs validation matter more than animation.

Implementation: every interactive 3D control has a **text equivalent** in the DOM (labels are real links, not canvas-only). `prefers-reduced-motion: reduce` freezes WebGL to a poster and keeps the type.

---

## 4. Information architecture

```
/
  #hero            Heliotrope bust + identity + primary CTAs
  #specimens       Sable-style archive (selected work)
  #proof           metric chips
  #experience      roles (LinkedIn)
  #education       degrees, honors, certs
  #contact         email, LinkedIn, GitHub, résumé

/work                          redirects to /#specimens
/work/midi-composer            case
/work/leadsheet-to-audio       case
/work/th-intensity             case
/work/allen-cell-types         case
/work/signalor-diagnostics     case (public description only)
/work/syllabus-tasks           case (supporting)

/cv                            print-friendly résumé page + PDF download
/404
```

No blog. No /about as a separate personality essay. About lives in the hero + education. No auth, no CMS, no comments.

**Nav (always):** Chen / Work / Experience / CV / Contact  
On case pages add: ← Work, Next case.

**Primary CTAs (hero, max two):**

1. `View selected work` → `#specimens`
2. `CV` → `/cv`

Secondary text links: LinkedIn, GitHub, email.

---

## 5. Landing page — layout and clickables

### 5.1 Header

- Wordmark: `Zhuoxi Chen` with smaller `Derrick` as a text-level alias, not a nickname logo.
- Links: Work, Experience, CV, Contact.
- Mobile: one Menu button; panel lists the same four plus LinkedIn / GitHub.
- Skip link to `#main`.
- Header does not hide the specimen labels.

### 5.2 Hero (Heliotrope remap)

**Left/type (or overlay, follow Heliotrope zones):**

- Eyebrow: `UC San Diego · Class of 2027`
- H1: `Zhuoxi Chen`
- Sub: `Machine learning and measurement. Cognitive science and applied math.`
- One supporting line (≤ 2 sentences):  
  `I build models and checks where the answer depends on how you measure it — composer from notes, signal from a brain slice, pipeline progress without exposing customer text.`
- CTAs: View selected work, CV.

**Two portrait pins.** Each label is an HTML link. A hairline runs outside the face from Composer ID to the temple and from TH intensity to the jaw. Below 960 px both labels share a row under the portrait, with their leaders still attached. All six cases are available on the archive shelf.

| Label | Goes to |
| --- | --- |
| Composer ID · 66.3% holdout | `/work/midi-composer` |
| Four ROIs → CSV | `/work/th-intensity` |

Hovering a label lights the corresponding pin. Click is navigation, not a ripple toy. Bust click must not trap the user.

**Portrait and composition.** Show one recognizable head-and-shoulders portrait of Derrick beside his name. Preserve his swept hair, eye shape, face proportions and direct gaze. Use regular printed dots for tonal shading, smooth skin and a clean-shaven upper lip and chin. Omit acne, visible pores and stubble. Set short labels outside the facial features. The draft gives MIDI and ImageJ the two visible pins to demonstrate a recruiter and a research entry point. The §5.2 destinations remain available through the work archive. Use “Two-tone dotted portrait of Zhuoxi Chen” as the portrait alternative.

**Motion.** Start facing front. On a fine-pointer desktop, horizontal movement inside the portrait controls head yaw up to 18° either side. Use a dead zone of 4% of the field width on each side of center. Ease toward the pointer and back to center on leave with a 200 ms time constant. The draft quantizes the eased angle in 3° increments and crossfades over 80 ms. Eyes move with the head. Collar and shoulders stay registered. Mobile, coarse-pointer and reduced-motion views load the frontal still. On a phone, place the portrait directly below the name, above the intro, with a field at least 70vw tall. Use a tighter head crop, a soft deep-green field and stationary low-opacity grain. The interaction is pointer-driven, without an automatic sweep, demo control, caption or face video.

**Review and production assets.** The owner’s local references are `materials/inbox/portrait/derrick-halftone-preview.png` and `derrick-three-view-concept.png` in the same folder. Keep raw photos and private references in the ignored materials area. The draft uses one horizontal strip with 13 depth-projected poses derived from the same still. Its center frame reproduces the decoded still exactly. A continuously rotating WebGL version requires a fitted likeness mesh or scan with calibrated pins. Until then, use the personal still as the production fallback.

**Visual review.** Open [the local draft](design-review/index.html), [desktop pointer recording](design-review/review/desktop-pointer.mp4) or [phone still](design-review/review/phone-still.png). Review the likeness during the turn and return, pin placement and the path from a work cover to evidence and limits. The case and CV views are representative layouts. Derrick’s explicit green light authorizes the agreed implementation scope.

### 5.3 Proof strip (`#proof`)

Horizontal definition list, not icons.

| dt | dd |
| --- | --- |
| MIDI composer ID | 66.3% holdout accuracy, 8 classes |
| Audio tagging | 0.637 holdout mAP, 10 labels |
| Harmonizer | ~58% top-1 chord acc; ~91% top-5 |
| Spotify rank KNN | test RMSE 796 ranks; R² 0.65 (report the error, not a fake win) |
| Signalor | 6 Kafka topics; read-only tenant-isolation sample |
| Honors | Provost Honors, 7 quarters |

Each metric is a link to the relevant case or to `#experience` for Signalor/honors.

### 5.4 Specimens (`#specimens`) — Sable remap

Six covers in one archive (shelf, platter, or equivalent). Order:

1. MIDI & audio classification (featured)
2. Leadsheet → audio
3. ImageJ TH intensity
4. Allen Cell Types
5. Signalor diagnostics
6. Syllabus parser (supporting)

**Each cover clickable:**

- Entire object is a link to `/work/[slug]`
- Keyboard: focusable, Enter/Space
- Visible title + one-line question on focus/hover
- GitHub icon is a **nested** link (`target=_blank`, `rel=noopener`) and must not trigger the dive
- Opening a schematic cover moves that cover once over 440 ms into its place on a full case page. Keep the rest of the shelf still. Reduced motion goes directly to the case.

Spotify KNN and mini-rag do **not** get covers. They appear as one-line “also” links at the bottom of this section (honesty: course-scale, useful as method evidence, not flagship).

### 5.5 Experience (`#experience`)

Vertical timeline. Each role is a row: org, title, dates, 2–3 bullets max. **No** animated timeline gimmick that hides text.

Data (from LinkedIn + GitHub profile README, Nov 2026):

1. **Backend Intern, Signalor** — Jul 2026–present. Read-only TypeScript checks across six Kafka topics; PostgreSQL tenant-isolation sampling; diagnostics as counts/reason codes without customer text; collector validation standardized across Python and TypeScript.
2. **AI Agent & Workflow Engineer Intern, Washon MedData** — Jun–Sep 2026. PostgreSQL persistence for a FastAPI campaign pipeline; execution verification distinguishing live, mock, fallback, and failed tasks.
3. **Computer Science Intern, Millenia Ventures** — Jan–Jun 2026. Python founder–investor matching (eight weighted criteria), five-component readiness score, six financial calculations.
4. **Research Assistant, S. Leutgeb Lab, UC San Diego** — Apr 2025–Mar 2026. Semi-automated Java/ImageJ measurements; standardized ROIs; quantitative CSV. Row links to `/work/th-intensity`.
5. **R&D Intern, EnCureGen Pharmaceuticals** — Aug–Sep 2025. IEDB peptide cleaning, dedup, validation (Python/pandas).
6. **Undergraduate Instructional Apprentice, UCSD Cognitive Science** — Sep 2024–Aug 2025. Intro Python; Sensation and Perception.
7. **Mentor, UC San Diego Mentor Collective** — Sep 2024–Jun 2026.

Clickables: org name is text; “Read the ImageJ case” is the only in-row case link. Do not invent company websites.

### 5.6 Education (`#education`)

- UC San Diego, 2023–2027 (expected June 2027)
- B.S. Cognitive Science — Machine Learning and Neural Computation
- B.S. Mathematics–Applied Science
- Provost Honors, 7 quarters
- IBM: ML with Python (Mar 2025); Deep Learning & Neural Networks with Keras (Mar 2025); HTML/CSS/JS (Apr 2025) — list as coursework-level certs, not as a skills wall
- Languages: English, Mandarin, Cantonese — native/bilingual

High school (2019–2023) and NHS: **omit on the landing**. They may appear on `/cv` in a compact education block if space allows; they are not homepage material.

### 5.7 Contact (`#contact`)

- Email: use the address the owner supplies in `content.ts` (`CONTACT_EMAIL`). Placeholder until supplied: do not invent one.
- [LinkedIn](https://www.linkedin.com/in/zhuoxi-chen09/)
- [GitHub](https://github.com/ZhuoxiChen09)
- `Download CV` → `/cv` and `/cv.pdf`
- One line: `For roles: ML engineering, data engineering, applied backend. For programs: ML, computational neuroscience-adjacent, music information retrieval, research software.`

No contact form (spam + no backend on Pages).

---

## 6. Case pages — how a subpage unfolds

Shared template `src/pages/work/[slug].tsx` (or Vite equivalent). **Not** a unique art-directed page per project.

### 6.1 Chrome

- Back: `All work` → `/#specimens`
- On-page rail: Question, Method, Evidence, Limits, Source
- Footer: next case (fixed order listed in §5.4) + Contact

### 6.2 Unfold sequence (scroll)

1. **Title block** — project name, one-sentence question, stack chips, dates/context (course / lab / intern).
2. **Cover** — Kling loop or still; caption says if schematic.
3. **Question** — the scientific or engineering question in 1–2 short paragraphs.
4. **Method** — what was built, data, models, checks. Prefer a small exploded stack (Camera-like) or a numbered procedure. No walls of README paste.
5. **Evidence** — the numbers from the repo README. Table or dl. Never round 0.663 to “~70%.”
6. **Limits** — what is not in the repo (datasets, checkpoints), split mismatches, what would be needed to reproduce. This section is mandatory.
7. **Source** — GitHub (primary), notebook/audio/CSV if public.

### 6.3 Per-case content (source of truth = GitHub READMEs + profile README)

#### A. `/work/midi-composer`  
**Repo:** [midi-audio-music-classification](https://github.com/ZhuoxiChen09/midi-audio-music-classification)

- Question: Can a model identify a composer from MIDI notes alone? Can a 10s clip carry multiple tags?
- Method: Task 1 — 280-d handcrafted features + HistGradientBoosting ⊕ 5-layer Transformer; 8 composers. Task 2 — next-sequence pair models (trees ⊕ Transformer). Task 3 — ResNet34 ⊕ AudioSet AST, 10 tags.
- Evidence: composer holdout acc **0.663**; tagging holdout mAP **0.637**.
- Limits: dataset and checkpoints not in repo; tagging Transformer vs ensemble on different splits cannot prove the ensemble gain. Link RUNBOOK and writeup in the GitHub repo.
- Extra clickables: GitHub, `writeup.txt`, `RUNBOOK.md`, prediction JSON files.

#### B. `/work/leadsheet-to-audio`  
**Repo:** [leadsheet-to-audio](https://github.com/ZhuoxiChen09/leadsheet-to-audio)

- Question: Can a from-scratch Transformer harmonize a melody, then a DDSP-style synth render it?
- Method: 4-layer d=256 Transformer on Nottingham; harmonic + filtered-noise synth on MAESTRO subset; decoupled stages.
- Evidence: val perplexity ~4.0; top-1 chord ~58%; top-5 ~91%; multi-scale STFT loss ~9 from init 22.
- Limits: laptop-scale training; 16 kHz; demo is Twinkle Twinkle, not a published listening test.
- Extra clickables: GitHub, `continuous_conditioned.mp3` (inline `<audio>`), `symbolic_conditioned.mid`, notebook.

#### C. `/work/th-intensity`  
**Repo:** [th-intensity-measurement](https://github.com/ZhuoxiChen09/th-intensity-measurement)

- Question: How can a lab measure the same four TH regions across slices with calibration and CSV export?
- Method: Java ImageJ plugin; standardized ROIs; manual adjust; area + intensity to CSV. Context: S. Leutgeb Lab RA, Apr 2025–Mar 2026.
- Evidence: workflow (place → adjust → export), not a model score. Screenshot/schematic of four regions.
- Limits: research software for one lab protocol; not a published methods paper unless the owner adds a citation later.
- Extra clickables: GitHub. No animal-identifying photos.

#### D. `/work/allen-cell-types`  
**Repo:** [allen-cell-types-analysis](https://github.com/ZhuoxiChen09/allen-cell-types-analysis)

- Question: How do electrophysiological features separate neuronal types in the Allen Cell Types dataset?
- Method: pull from the repo README/notebooks at implementation time (do not invent metrics). If the README is thin, the page says so and shows the analysis steps that exist.
- Evidence: only figures/numbers that exist in the repo.
- Limits: exploratory course/lab analysis unless a writeup exists.
- Extra clickables: GitHub, any notebook.

#### E. `/work/signalor-diagnostics`

- Question: How do engineers tell whether data moved through a pipeline and whether one tenant’s records stayed isolated — without reading customer text?
- Method: read-only TypeScript; six Kafka topics; PostgreSQL sample for isolation; counts and reason codes; Python/TS collector validation.
- Evidence: topic count, read-only constraint, output shape (counts/codes). No dashboards with real data.
- Limits: internship system; code is not public. **Do not** screenshot internal tools, tenant names, or payloads.
- Extra clickables: none to private repos. Optional “role context” back to `#experience`.

#### F. `/work/syllabus-tasks`  
**Repo:** [calendar_mvp](https://github.com/ZhuoxiChen09/calendar_mvp)

- Question: Can syllabus text/PDF become a due-date- and weight-ranked task list?
- Method: Node/TS API + OpenAI parse; React/Vite client; tests for scoring and routes without a live key.
- Evidence: test suite / API contract, not a published accuracy number. Do not invent “X% parse accuracy.”
- Limits: depends on an API key; PDF fixtures not committed.
- Extra clickables: GitHub.

#### Supporting (no full case unless time)

- [spotify-popularity-prediction](https://github.com/ZhuoxiChen09/spotify-popularity-prediction) — KNN rank RMSE **796** on test; R² **0.6536**; state that individual rank prediction is weak. Honesty is the point.
- [mini-rag](https://github.com/ZhuoxiChen09/mini-rag) — local embeddings + small LLM; link only.

**Out of selected work unless owner later adds public writeups:** brandhive-ai, business-fundraiser, DEUCE, NoCrastination, Future, Signalor product marketing.

---

## 7. `/cv`

- Print CSS (`@media print`): black type, no WebGL, no video.
- Generate `public/cv.pdf` at build **or** commit a PDF the owner exports. Prefer a built HTML `/cv` that prints to PDF so there is one source of truth in `content.ts`.
- Sections: identity, education, experience (full bullets), selected projects (metrics), skills, languages, certs.
- Skills (from profile README): Python, TypeScript/JavaScript, Java, SQL, MATLAB; FastAPI, Node, PostgreSQL, SQLite, REST, Kafka; PyTorch, scikit-learn, pandas, NumPy, ImageJ/Fiji; React, Streamlit, Git, tests.
- Filename for download: `Zhuoxi-Chen-CV.pdf`.

---

## 8. Content file (Codex implements this shape)

All visitor-facing strings live in one module, Verge-style. No copy hardcoded in JSX except structural words (Skip, Menu).

```ts
// src/content.ts — canonical; edit this to change the site
export const person = {
  legalName: "Zhuoxi Chen",
  preferredName: "Derrick",
  headline: "Machine learning and measurement",
  affiliation: "UC San Diego",
  classYear: 2027,
  location: "La Jolla, CA",
  seeking: ["ML engineering", "data engineering", "applied backend"],
  linkedin: "https://www.linkedin.com/in/zhuoxi-chen09/",
  github: "https://github.com/ZhuoxiChen09",
  email: "", // owner fills
};

export const specimens: Specimen[] = [ /* §6.3 */ ];
export const experience: Role[] = [ /* §5.5 */ ];
export const education = { /* §5.6 */ };
export const proof: Metric[] = [ /* §5.3 */ ];
```

---

## 9. Visual system (after Heliotrope lands)

Override Verge’s meadow palette. Follow Scrolltide’s own anti-average rules:

- Use Heliotrope’s bottle-green ink `#175236`, deep ink `#0d3523`, paper `#e9e3d0` and sun accent `#d7f264`. The draft puts the hero on green and long-form reading on paper.
- **One** accent, on ≤ 4 elements per viewport.
- No gradient text, no purple, no glassmorphism cards, no Inter-on-white SaaS.
- Display + body pairing from Heliotrope (grotesk/serif as specified in the prompt). Self-host fonts.
- Grain overlay only if the template specifies it.
- Site-wide easing from the prompt; transforms only; every animation behind `prefers-reduced-motion`.
- Body measure ≤ ~62ch on case pages. Never center a paragraph longer than two lines.
- Contrast: 4.5:1 body, 3:1 large display.

---

## 10. Technical requirements

| Item | Requirement |
| --- | --- |
| Stack | React + Vite as in the chosen Scrolltide source. TypeScript. |
| Routing | `/`, `/work/:slug`, `/cv`, 404. Client router or Vite plugin; GitHub Pages must not 404 on refresh — use `404.html` copy of index **or** hash-free with a Pages SPA fallback. |
| Hosting | GitHub Pages from this repo, Actions build of `dist/`. Site at `/` (user site). |
| Node | Current LTS; pin in `package.json` engines. |
| 3D | Render the personal portrait poster at first paint. Lazy-load Heliotrope WebGL2 only for an eligible pointer and a fitted portrait asset. Sable’s three.js archive loads separately as it approaches the viewport. Skip the hero mesh on mobile, coarse-pointer and reduced-motion devices. |
| Video | `muted` `loop` `playsinline` `preload="none"`; IntersectionObserver start/stop. |
| SEO | Unique title/description per route. Canonical. OG image 1200×630 committed (`public/og.jpg`). `sitemap.xml`. `robots.txt` allow. |
| Analytics | None unless owner later adds a privacy-respecting option. |
| A11y | Visible focus, keyboard archive, labels as real links, canvas `aria-hidden`, reduced motion, skip link. |
| Privacy | No Signalor customer text, no unpublished lab animal IDs, no API keys. |
| License | Scrolltide personal/client use for generated/source code. Do not commit Scrolltide **marketing** preview MP4s. Do not resell prompts. |

**Wipe policy:** delete the old Astro app (`src/pages/*.astro`, portrait particle scripts, old CSS) in the same PR as the new Vite app. Keep `.git` history. New `package.json`. New `README.md` that only documents install, Pages, and content edits.

---

## 11. Codex execution order

Begin after the owner approves the design and motion draft. The first build turn covers steps 1–3 unless the owner specifies otherwise.

1. **Ingest.** Confirm `vendor/scrolltide/*` exists. If missing, stop and ask the human. Do not substitute a generic site.
2. **Scaffold.** Empty Vite React TS app in repo root (replace old app). Copy Heliotrope source as the hero implementation.
3. **Hero only.** Run it. Use Derrick’s personal portrait, identity type and placeholder labels. Check desktop tracking if a fitted mesh is available, plus the centered poster on mobile and under reduced motion. Verify the name and routes stay readable without WebGL.
4. **Content module.** Implement `src/content.ts` with this PRD’s copy. Wire hero labels to hashes first.
5. **Landing remainder.** Port Verge section structure; restyle to Heliotrope tokens; fill Experience/Education/Contact.
6. **Archive.** Implement Sable (or the 2.5D fallback) for six specimens; navigation to routes.
7. **Case template.** One template, six data objects. Evidence + Limits required.
8. **CV + PDF path.**
9. **Pages workflow.** Build, preview, sitemap, 404, OG.
10. **QA.** Keyboard, reduced motion, Lighthouse a11y, no console errors, no leftover Astro.

**Definition of done:**

- Recruiter can go hero → two cases → CV in under a minute without WebGL.
- Committee can open MIDI and ImageJ cases and read Question/Method/Evidence/Limits.
- All GitHub links resolve.
- `npm run build` is green in Actions.
- No copy from the previous Astro case pages.

---

## 12. Explicit non-goals

- Chinese locale (unless owner later asks).
- CMS, MDX blog, guestbook.
- Cloning 166 templates or “making it more wow.”
- Live demos that need GPU training data or OpenAI keys.
- Internal Signalor/Washon screenshots.
- Particle-portrait identity (Valente-class).
- Using this PRD’s numbers if a README later disagrees — **README wins**; update `content.ts`.

---

## 13. Owner checklist (not Codex)

- [x] Supply Heliotrope, Verge and Sable prompts and source in the local checkout.
- [x] Supply personal portrait references and select the green-and-ivory, clean-shaven direction.
- [ ] Review the local draft and approve the visual design and motion before starting the actual build.
- [ ] Confirm email for `person.email`
- [ ] Optional: Kling clips from §2 shot list
- [ ] Optional: real résumé bullets tighter than LinkedIn
- [ ] After first preview: one list of copy nits, not a redesign

---

## 14. Sources used for this PRD

- Scrolltide public catalog and template pages (no logged-in prompts): Heliotrope, Verge, Sable, Cortex, Helix, Valente, KAEL-9, The Rotunda, Lacuna, Fabrica, Camera, Fluxora, and neighbors listed in §2.
- [github.com/ZhuoxiChen09](https://github.com/ZhuoxiChen09) and repo READMEs for midi, leadsheet, spotify, calendar_mvp, mini-rag, allen-cell-types, th-intensity-measurement.
- LinkedIn public profile [zhuoxi-chen09](https://www.linkedin.com/in/zhuoxi-chen09/) (certs, honors, education years). Experience bullets completed from the GitHub profile README dated 26 Nov 2026.
- Scrolltide academy workflow: one untrimmed prompt, empty project, no mid-build interrupts.

Old files in this repository were **not** used as design or copy reference.
