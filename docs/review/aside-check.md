# Aside and syllabus review

Tested the production build in Chrome at `http://localhost:4173/`. The four Scrolltide source reads returned three rebuild prompts and one shader component. The live room arrays were empty throughout the review.

| Check | Measurement | Result |
| --- | --- | --- |
| S1 · Sleeve | Selected the last sleeve with End and read the six actual cover textures. | Pass. The front slug was `syllabus-tasks` and the title was “Syllabus parser”. Art pixels occupied x=47–737 and y=35–400 inside the 784 × 400 clip beginning at (28, 22). Four ranks drew with Geist Mono loaded. Their bars measured 280, 232, 184 and 136px, each with a 32px date tick. All five other textures matched a same-browser rendering of the Git baseline pixel for pixel. |
| S2 · Layout | Read document order and computed grid tracks at two viewport widths. | Pass. The order was Education, Aside, Contact. At 1,280px the three tracks measured 215.109, 215.125 and 215.125px. At 390px there was one 343px track. |
| S3 · Empty rooms | Read the three articles and counted rendered images, blockquotes and note cards. | Pass. Beneath each heading there was one sentence. Pictures showed “Photographs will sit here.” Notes showed “Working notes and longer thoughts will sit here.” Lines showed “Quotes will sit here, with where they came from.” Content counts were 0, 0 and 0. |
| S4 · Demo material | Inspected the production tab’s network log after visiting the shelf and Aside. Compared page text with the testimonial strings in the fetched Quote Deck and Story Deck demos, removing emphasis markup. | Pass. Zero of nine requests went to `r2.dev`. Zero of ten demo testimonials appeared. |
| S5 · Motion and color | Counted WebGL draws on the Aside canvas and sampled its framebuffer. Repeated with the section off screen and with reduced motion on screen. | Pass. The shader drew during the normal-motion sample, then issued zero draws over 1.2s off screen. The sampled frame contained 17,780 exact ink pixels and 25,134 exact paper pixels before CSS compositing. With reduced motion, there were zero further draws over 2.2s after layout settled. Across both carousels there were zero controls, zero animations and zero DOM changes during that interval. |
| S6 · Dependencies and build | Inspected direct dependencies and development dependencies. Ran lint and the production build. | Pass. Zero matches for `next`, `framer-motion`, `gsap` or `lenis`. Lint exited 0, build exited 0, and all ten static conformance checks passed. |

The populated controls were also exercised in a temporary browser fixture with three entries per room and empty text fields. In all three rooms, Next changed the active index from 0 to 1.

ACCEPTANCE: PASSED
