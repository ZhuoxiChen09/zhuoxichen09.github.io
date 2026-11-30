# Template conformance review

Measured the built site in an isolated Chrome session at `http://localhost:4173/`, 1280 × 800 CSS pixels, DPR 1. The static check passed all 10 conditions. The lint and production build commands exited 0.

| # | Check | How | Result |
| --- | --- | --- | --- |
| L1 | Title scale | Computed style | Pass. Font size 124px, line height 111.6px, ratio 0.900. |
| L2 | Empty rounded frame | Layout dimensions and DOM | Pass. Frame and content row both 1,216px wide (100%). Height 620px, radius 36px, zero children. |
| L3 | Header after scrolling | Computed background at 0px and 40px | Pass. Alpha changed from 0 to 0.9. Computed background transition 300ms. |
| L4 | Pill and separators | Computed radius, DOM code points and accessible label | Pass. One 9,999px-radius pill. All three spans contained code point 8226. The accessible name was “Work • Experience • CV • Contact”. |
| L5 | Proof reveal | Sampled the first metric before intersection and on animation frames after scrolling it into view. Reloaded with reduced motion. | Pass. Before entry, opacity 0, offset 20px, top 1,108px. At 157ms the offset was 11.15px and at 508ms it was 0. Reduced motion rendered opacity 1 with no transform while still below the fold. |
| M1 | Geometry and input | Inspected meshes and camera in the live Three.js render. Dragged 77px and sent a 100px wheel delta. | Pass. Six 1 × 1 cases. Front yaw 0°, depth +0.340. Neighbor yaw 100.79°, depth −0.064. Drag selected Leadsheet and wheel selected ImageJ. |
| M2 | Open duration | Started the clock on canvas pointerup and sampled the first paint frame with the committed route, case title and no underlay. | Pass. ImageJ title on `/work/th-intensity` at 2,171.7ms (target 2,000–2,400ms). |
| M3 | Active object dives | Compared the six rendered meshes at release and 1,730.3ms later. | Pass. ImageJ moved from 5.157 to 0.473 world units from the camera. The other five remained 5.850–6.289 units away and at least 1.251 units off center. |
| M4 | Caption roll | Sampled incoming title and question characters following wheel input. | Pass. 19 title characters and 61 question characters. Both had first delays 0, 17, 34ms and duration 780ms. |
| M5 | Reduced-motion open | Captured pointerup, observed stage mode changes and sampled the next paint frame. | Pass. Case route committed by frame 1 (5.7ms), detail mode, zero opening transitions observed. |
| M6 | Independent repository link | Clicked ImageJ’s GitHub control and inspected both pages. | Pass. One new tab opened the TH measurement repository. Original tab stayed at `/` in shelf mode. |
| M7 | Reverse and restore | Timed Escape from the archive-opened ImageJ case. | Pass. Observed closing mode, then `/#specimens` with ImageJ front again after 1,757.3ms. |

## Integrated case mechanisms

Part A passed before the case components were added. The same 12 live checks passed again on the final build. In that run the archive opened in 2,163.6ms, returned to the same front case in 1,763.9ms, and committed the reduced-motion route by frame 1 (9.0ms).

| # | Check | How | Result |
| --- | --- | --- | --- |
| C1 | Signalor readout | Inspected the Signalor experience entry and case, then reloaded the case with reduced motion. Recorded requests across the homepage and six case routes. | Pass. Both locations rendered three DOM values in order: 6 / read-only / counts and reason codes. With reduced motion all three had opacity 1, no transform and zero animations. Zero frame-pack requests among 63 requests. |
| H1 | Drawn helix | Compared canvas pixels across a 220px method-section scroll under both motion preferences and checked all six cases. | Pass. Each helix was 120 × 280 CSS pixels. ImageJ changed 8,281 pixels and Allen changed 9,068. Both changed zero with reduced motion. The other four cases had zero helix canvases. At 390px wide the illustration sat above the method text. |
| A1 | MIDI method stack | Checked each paragraph against the source copy and measured every rendered line in both states at 320, 390, 740 and 1,280px viewport widths. Timed the row gaps and checked the other five case routes. | Pass. Each method appeared once and fit inside its row at all four widths, with zero horizontal overflow. Exploding showed three SVG leaders and opened both gaps from 0px to 18px in 520ms. Reduced motion switched in 0ms. With JavaScript disabled at 390px, the assembled paragraphs remained readable in four, two and three lines. The other five cases had zero stacks. |
| F1 | ImageJ region plate | Opened all four pins with Enter, compared their notes with the ImageJ case data and dismissed each with Escape. Then used Isolate, Section and Reset on Place. | Pass. Calibrate matched `method[0]`, Place matched `inquiry`, Adjust matched `method[1]` and Export matched `method[2]`. Each Escape returned focus to its pin and kept the case open. Visible pin counts went 4 → 1 → 1 → 4. Section enlarged Place from 77.5px to 239.2px wide. Reset disabled Isolate and Section until another pin was selected. |
| X1 | Stack and build | Inspected direct dependencies, the installed Three.js package, the content hash and the final production build. | Pass. Zero prohibited dependencies. Three.js remained 0.187.0. The content file retained its SHA-256 hash. The production build, including the static checker and TypeScript check, exited 0. |

ACCEPTANCE: PASSED
