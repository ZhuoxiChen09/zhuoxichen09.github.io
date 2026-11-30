# Zhuoxi Chen

Personal portfolio for Zhuoxi (Derrick) Chen. It runs on React, TypeScript and Vite and is served by GitHub Pages.

## Local preview

Use Node.js 22 or later. Run these commands from the repository root in PowerShell.

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. To check the same output GitHub Pages will serve, run the following in the repository root.

```powershell
npm run lint
npm run build
npm run preview
```

## Content and media

Edit `src/content.ts` to change copy, evidence, links and CV entries. The six case routes and the printable CV use the same records. The hero reserves `#portrait-mount` for the personalized head.

Cover artwork falls back to a locally drawn schematic. Supply approved files in `public/media/` or `materials/kling/` using the specimen’s media basename from `src/content.ts` and a `.webp` or `.mp4` extension. Reboot the dev server after adding media. Public media takes priority when both locations contain the same filename.

The build prints `/cv` to `dist/cv.pdf` when it finds Chrome or Edge. Set `CHROME_PATH` to a Chromium-based browser executable to use a custom installation. The CV’s **Print CV** control also works directly from the browser.

## Deployment

The Pages workflow runs on pushes to `main` and by manual dispatch. It uses Node 22, runs `npm ci` and `npm run build`, and uploads `dist/`. The build writes static HTML for the landing page, each case and the CV, with route-specific share metadata and a `404.html` fallback.

The [product requirements](docs/PRD.md) and [design study](docs/design-review/index.html) document the design. Local Scrolltide sources stay under the ignored vendor directory.
