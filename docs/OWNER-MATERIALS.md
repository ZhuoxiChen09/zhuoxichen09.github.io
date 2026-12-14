# What the owner provides

Everything here goes into **`materials/`**, which is gitignored, so it stays on your PC. Codex turns it into web files in `public/media/`. Full specs and the reasons behind them are in `docs/PRD-v3.md` §5 – §6.

## Your steps, in short (updated 1 Dec 2026)

**Open decisions** (tell Claude or Codex in chat):
- [ ] D1: choose the source still for Kling (see §0).
- [ ] D4: do you want the optional walking clip? Yes or no.

**Once per computer:** when Codex, Cursor or Claude Code first asks you to log in to Scrolltide, approve it in the browser. Do this once per tool.

**Deployment:** the holding page is live. Only the owner chooses **site** to launch the full portfolio.

**P12: the Character model (your cartoon), new 2 Dec 2026**
1. Done (5 Dec 2026): the Kling clip you already made (`kling_20261130_VIDEO_Same_3D_ca_2165_0.mp4`) is in the private repo `site-materials` as `kling/character-idle.mp4`, for P12a.
2. When you can: make the turning clip in §3c below and add it as `kling/character-turn.mp4`. Until it exists, the cartoon idles (looks around, blinks, smiles); once it exists, it follows the cursor.
3. Keep recognisable photos of yourself out of the site, its share image, the docs and the public repo. Only the 16×21 grayscale mosaic at `public/media/ghost.png` may come from your photo. The scan print and cartoon are approved (2 Dec 2026).

**P8: six cover loops** (no approval needed; these are not your face)
1. On your PC, in the repo folder, run `git pull`, then `npm ci`, then `node scripts/export-covers.mjs`. It makes six start pictures in `materials/stills/`.
2. In Kling, make one 5-second square (1:1) video from each picture. Use the prompts in §3a below. Make 2 – 4 takes of each.
3. Throw away a take if it shows letters or numbers, changes colour, moves the camera, or jumps when it loops.
4. Save the best one as `materials/kling/cover-<name>.mp4`.
5. Tell Codex on your PC: "Run P8 from docs/UPGRADE-PLAN.md."

**P9: the opening and contact clips** (needs your approval of a photo first)
1. Choose D1. Claude recommends a real photo, not a cartoon.
2. Take a front-facing head-and-shoulders photo against a plain wall, in soft light, at least 2048 px tall. Save it as `materials/stills/source-front.png`.
3. Tell Claude or Codex: "I approve source-front.png as the source still."
4. In Kling, make `arrive.mp4` and `contact.mp4`, each 16:9 and 5 seconds. Use the prompts in §3b below.
5. Throw away a take if your face changes, your hair changes or the background moves.
6. Save both in `materials/kling/`. Tell Codex on your PC: "Run P9 from docs/UPGRADE-PLAN.md." Codex takes the last frame itself.
7. Optional: `turn.mp4` (clip D) lets your figure turn between roles in Experience. Without it, the figure stays still there.

P8 and P9 must run in Codex on your own PC. Your media never goes into this public repo. It lives in the private repo `ZhuoxiChen09/site-materials`, and `npm run materials:sync` copies it into `materials/` (see `materials/README.md`). A cloud agent can see it only if that repo is attached to its session.

**Done:** the 3D head bust (§1). The owner settled it on 2 Dec 2026, and P7 can run.

---

## 0. Decisions (reply in chat or edit `docs/PRD-v3.md` §11)

- [x] **D1 — decided 2 Dec 2026: the cartoon.** (The real photo is never shown recognisably.) Previously: **D1 — source still for Kling:** **photo-real** (recommended: a clean photo of you, which the site prints as dots) or **cartoon**.
- [x] **D2 — scan resumed.** The owner paused P7 on 1 Dec 2026 and resumed it on 2 Dec 2026 with a finished bust (§1). The bust replaces the still as the stage's source.
- [x] **D3 — archive.** Keep the Sable shelf and dive with the index row, data sheet and scroll runway.
- [ ] **D4 — optional beat:** a walk clip between Selected work and Experience (adds about 5 MB). Yes or no.
- [x] **Email.** The owner chose to remove the address on 1 Dec 2026.

## 1. Phone 3D head scan → `materials/scan/` (unlocks P7, the Heliotrope bust) — DONE

**What you need:** a phone and a helper who walks around you. Use Scaniverse (free), Polycam or KIRI Engine, in object or photo mode (not room mode).

**Setup**
- Even, soft light: an overcast window, or two lamps either side. No hard shadows.
- Sit on a stool, still, with a neutral face, eyes open and looking at one point.
- Hair styled as you want it on the site. Clean-shaven. No glasses or hat. Plain crew-neck top. Ears visible if you can.

**Capture**
- The helper walks two slow full circles: one at eye height, one about 30° above looking down.
- Get the crown, under the chin and the back of the head.
- About 150 – 250 photos, or a 60 – 90 s pass in video mode.

**Export:** the highest-quality mesh as GLB (or OBJ). The texture is optional.

**Files**
- [x] `materials/scan/head-final-grey.glb`: the **final bust**, settled 2 Dec 2026. It combines the owner's Polycam scan (face proportions, shoulders levelled, lips closed) with Meshy 7.5 hair (licence: Private), plus a 6% jaw slim. Grey geometry only. It lives in the owner's **private** repo `ZhuoxiChen09/site-materials` under `scan/`, never in this public repo; `npm run materials:sync` copies it into `materials/`. Read `scan/SCAN-NOTES.md` there. The raw scans were retired at the owner's request.
- [x] `materials/scan/ref-*.jpg`: received 2 Dec 2026 (in the private repo). Phone photos in the same light, front and both three-quarter views. Shoot from at least 2 m away, zoomed in, so the lens doesn't widen the face. A true side profile of each side also helps. The owner offered to send these.

**Tips**
- Do two scans and keep the cleaner one. Hair will look like a soft blob, and that's fine; the print hides it.
- If the back of the head has holes, say so. The agent limits how far the head turns toward that side.

## 2. The source still → `materials/stills/` (needed before any identity clip)

**Photo-real (D1-A, recommended)**
- [ ] `materials/stills/source-front.png`: head and shoulders, frontal, eyes to camera, in the scan's lighting, against a plain wall.
  - At least 2048 px on the long side, 3:4 framing, crown to mid-chest.
  - The agent keys the wall to bottle green.

**Cartoon (D1-B)**
- Generate it in any image tool (Kling's image generator works) with one of your `ref-*.jpg` photos as the reference.
- **Prompt:**
  ```text
  Head-and-shoulders portrait of the young man in the reference photo, editorial cartoon illustration, clean confident ink linework with flat two-tone shading, swept-back short black hair, same eye shape and face proportions as the reference, direct calm gaze at the viewer, clean-shaven, smooth skin with no pores or stubble, plain crew-neck t-shirt, centred, shoulders square to camera, solid flat bottle-green background #175236, character limited to cream #e9e3d0 and deep green #0d3523 tones, no text, no border, 3:4 portrait
  ```
- Make 6 – 8 and pick the best likeness.
- For the side views, add `, head turned 35 degrees to his left` (and right), using the chosen image as the reference.
- [ ] `materials/stills/cartoon-front.png`, `cartoon-left.png`, `cartoon-right.png`

**Approval:** tell the agent "I approve `<file>` as the source still." Nothing goes to Kling before that.

## 3. Kling clips → `materials/kling/`

**Settings for every job**
- Image-to-video, start frame = the image named below.
- The newest image-to-video model on your plan, high-quality mode, 1080p.
- Download the original MP4.
- **Negative prompt for every job:**
  ```text
  text, watermark, logo, extra fingers, distorted face, morphing features, changing hairstyle, glasses, hat, camera shake, zoom, cut, second person, busy background, bokeh lights
  ```

### 3a. Six specimen cover loops (unlock P8; no approval needed, since these aren't your face)

- **Start frames:** the agent exports the start frames to `materials/stills/cover-<name>.png` (1024×1024) during P4. If they're missing, ask for them.
- **Settings:** ratio **1:1**, **5 s**.

| Save as | Start frame | Prompt |
| --- | --- | --- |
| `cover-midi.mp4` | `cover-midi.png` | `Abstract piano-roll diagram on deep green: cream note bars scroll slowly from right to left in time, a few bars glow lime as they cross the centre line, flat graphic style, no keyboard, no text, seamless loop, static camera.` |
| `cover-leadsheet.mp4` | `cover-leadsheet.png` | `Abstract music diagram on deep green: a single cream melody line gains two softer inner voices beneath it, then the three lines become a gently pulsing audio waveform, flat graphic style, no notation text, seamless loop, static camera.` |
| `cover-imagej.mp4` | `cover-imagej.png` | `Abstract scientific diagram on deep green: concentric cream contour lines of a brain section breathe slightly, four small square regions of interest draw on one at a time with a lime outline, flat graphic style, no microscope photo, no text, seamless loop, static camera.` |
| `cover-cells.mp4` | `cover-cells.png` | `Abstract data visualisation on deep green: hundreds of small cream points drift and slowly gather into three distinct clusters, one cluster lime, flat graphic style, no axes text, seamless loop, static camera.` |
| `cover-signalor.mp4` | `cover-signalor.png` | `Abstract system diagram on deep green: six thin horizontal lanes with small cream blocks travelling along them at different speeds, one block briefly lime, flat graphic style, no words, no numbers, no logos, seamless loop, static camera.` |
| `cover-syllabus.mp4` | `cover-syllabus.png` | `Abstract document diagram on deep green: a page of cream text bars dissolves into a tidy ranked list of bars, the top bar highlighted lime, flat graphic style, no readable words, seamless loop, static camera.` |

- **Check before saving:** no readable text. Signalor shows no names or data. ImageJ shows no real slide photo.

### 3b. Identity clips (unlock P9; only after you approve a source still)

**Settings:** a locked-off camera and a flat **#175236** background in every clip.

| Save as | Ratio · length | Start frame | End frame | Prompt |
| --- | --- | --- | --- | --- |
| `arrive.mp4` | 16:9 · 5 s | source still | — | `The man sits perfectly still, then slowly lifts his chin a few degrees and settles his gaze into the camera, a calm half-breath, subtle natural blink once. Locked-off camera, plain flat bottle-green background, even soft studio light, no camera movement.` |
| `contact.mp4` | 16:9 · 5 s | source still | — | `The man looks at the camera and gives a small, warm, closed-mouth smile and a slight nod, then holds perfectly still for the final second, locked-off camera, plain flat bottle-green background, even soft light.` |
| `walk.mp4` *(only if D4 = yes)* | 16:9 · 5–8 s | source still | — | `The man turns from the camera and walks calmly to the right edge of frame, the plain background slowly darkening to deep green, steady locked-off camera, smooth natural gait, waist-up framing.` |
| `turn.mp4` *(only if the scan fails)* | 1:1 · 5 s | 3/4-left still | 3/4-right still | `The man slowly turns his head from his left to his right in one smooth continuous motion, shoulders and body completely still, eyes leading the turn slightly, neutral expression, locked-off camera, plain flat bottle-green background.` |

- `contact-last.png` (the last frame of `contact.mp4`) is now made by Codex in P9. You don't need to export it.
- **Reject a take** if the face drifts from your likeness, the hair changes or the background moves. Regenerate rather than keep it.

## 3c. Character clips → `materials/kling/` (P12, decided 2 Dec 2026)

The site shows you through two "models": the Specimen (the 3D scan, printed as dots) and the Character (your cartoon, printed as pixels). The cartoon comes from your own Kling clips.

- [x] `kling/character-idle.mp4` (added 5 Dec 2026): the clip you already made on 30 Nov 2026 (`kling_20261130_VIDEO_Same_3D_ca_2165_0.mp4`), renamed. Used now: the Character's idle loop, its poster and the opening animation. Codex crops off the KlingAI watermark and the sound.
- [ ] `kling/character-turn.mp4`: one smooth head turn from your left to your right, so the cartoon can follow the cursor. Make it like this:
  1. **Start picture.** Claude sent you `cartoon-front-blue.png`: your cartoon at 2.0 s of the first clip, cut out onto flat blue (#2040FF) with the watermark removed. If you still have the original cartoon image you made, use that instead (on the same blue).
  2. **Two turned stills.** In Kling's image tool (image-to-image, with the start picture as the reference and the face/character reference set high), make:
     - `cartoon-left.png` with this prompt: `The same cartoon young man as the reference image: identical face, identical hairstyle and hair colour, identical beige hoodie with the dark green inner collar, the same small mole on the bridge of the nose, between the eyes. Head and shoulders. His head is turned 35 degrees to the viewer's left, eyes looking the same way as the head, gentle closed-mouth smile. Solid flat cobalt blue background #2040FF, no gradient, no vignette, no shadow on the background. Soft even studio light. Same 3D cartoon render style. 3:4 portrait.`
     - `cartoon-right.png`: the same prompt with "to the viewer's right".
     - Negative prompt for both: `text, watermark, logo, different hairstyle, mirrored hair parting, different clothes, hat, glasses, extra people, objects, gradient background, vignette, open mouth, teeth`
     - Keep a pair only if the hair parting, the hair sweep and the mole are on the same side as in the front picture (not mirrored), and the face is clearly the same person.
  3. **The video.** Kling image-to-video with **start and end frames**: start = `cartoon-left.png`, end = `cartoon-right.png`. 3:4 (or the nearest portrait ratio), 5 seconds, the highest-quality mode on your plan, 1080p.
     - Prompt: `The young man slowly turns his head from his left to his right in one smooth, continuous, even-speed motion, his eyes leading the turn slightly. Shoulders and hoodie stay completely still. Gentle closed-mouth smile, no blinking, no talking. Locked-off static camera. The solid flat cobalt blue background #2040FF never changes. Soft even studio light.`
     - Negative prompt: `text, watermark, logo, camera movement, zoom, cut, blink, talking, nodding, hair changing, clothes changing, background change, gradient, flicker, extra people, distorted face, morphing features`
     - Make 3–4 takes.
  4. **Choose a take** that turns at an even speed with no pause or turn-back, keeps the face, hair, mole and hoodie identical all the way, keeps the background flat blue, and keeps the head inside the frame. Reject any take that mirrors the hair.
  5. **Download** the original MP4. Remove the watermark if your plan allows; if not, it is fine, because Codex crops the bottom.
- [ ] `stills/cartoon-front.png` (your original cartoon image, if you have it), `stills/cartoon-left.png`, `stills/cartoon-right.png`.

Then run `npm run materials:sync` on your PC. If P12a has already run, tell Codex: "The turn clip has arrived: run node scripts/character.mjs, switch on the Character follow and verify it."

## 4. Aside rooms → `materials/aside/` (optional; a room with no items is hidden, and so is the whole Aside while all three are empty)

- **Pictures:** 6 – 12 photos, 1600 px on the long side, sRGB, 2:3 portrait preferred, plus `pictures.md` with one line each:
  ```text
  file — caption (≤60 characters) — alt text — focal point if landscape
  ```
  Only photos you own, with consent from anyone in them.
- **Notes:** 6 – 12 Markdown files, each with a title, a date, a dek (≤140 characters) and optional tags, then the body.
- **Lines:** `lines.md`, 6 – 12 entries of `quote (≤280 characters) — author, work, year, link`.

## 5. Other optional inputs → `materials/inbox/`

- `contact-email.txt`: the address to show on the site.
- `resume.pdf` or `resume-bullets.md`: if any role or date changed.
- `copy-nits.md`: wording fixes after you review a phase. This is for copy changes only; design changes go to the agent in chat.

## 6. How to hand it over

1. Put the files in the folders above, on the branch you work on locally.
2. Tell the agent which phase to run, for example: "Run P7 from docs/UPGRADE-PLAN.md." It fetches the bust with `npm run materials:sync`.
3. `materials/` is gitignored. A **cloud** agent can't see it unless you attach your PC folder (Claude desktop app → Settings → Claude Code → Remote Control). Codex and Cursor running locally can see it directly.
