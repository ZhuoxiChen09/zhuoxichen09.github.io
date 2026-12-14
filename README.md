# Zhuoxi Chen

Personal portfolio for Zhuoxi (Derrick) Chen. It runs on React, TypeScript and Vite and is served by GitHub Pages.

## Local preview

Use Node.js 22 or later. Run these commands from the repository root in PowerShell.

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. To preview the full production build locally, run the following in the repository root.

```powershell
npm run build
npm run preview
```

Run the verification gate before pushing. On a fresh machine, install Playwright’s Chromium once with `npx playwright install chromium`.

```powershell
npm run verify
```

`npm ci` installs the pre-push hook. It runs the same gate and blocks the push if any check fails.

## Content and media

Edit `src/content.ts` to change copy, evidence, links and CV entries. The six case routes and the printable CV use the same records. The hero reserves `#portrait-mount` for the personalized head.

Cover artwork falls back to a locally drawn schematic. Supply approved files in `public/media/` or `materials/kling/` using the specimen’s media basename from `src/content.ts` and a `.webp` or `.mp4` extension. Reboot the dev server after adding media. Public media takes priority when both locations contain the same filename.

The build prints `/cv` to `dist/cv.pdf` when it finds Chrome or Edge. Set `CHROME_PATH` to a Chromium-based browser executable to use a custom installation. The CV’s **Print CV** control also works directly from the browser.

## Deployment

**Launch (owner only).** In GitHub Actions, open **Deploy site to GitHub Pages**, choose **Run workflow** on `main`, select the **site** target and run it. The workflow waits up to 30 minutes for the `checks` push run on that exact commit to pass. Missing or unsuccessful checks stop the launch. Once green, it builds `dist/` with `npm run build` using only checked-in media, just like CI, and checks the output with `verify-public`.

**Roll back.** Run the same workflow again on `main` with **holding**, the default target. It publishes `dist-holding/` and restores the holding page at the root and old case and CV URLs.

The [product requirements](docs/PRD.md) and [design study](docs/design-review/index.html) document the design. Local Scrolltide sources stay under the ignored vendor directory.
