# Zhuoxi (Derrick) Chen — portfolio

The English portfolio includes the homepage, MIDI & Audio Music Classification, and ImageJ Intensity Tool. It uses Astro to generate static HTML. The project artwork, fonts and particle portrait are served locally.

## Local preview

Use Node.js 24 LTS. Install dependencies with `npm ci` and start the development server with `npm run dev`. For the production version, run `npm run build`, then `npm run preview`.

## GitHub Pages

The Pages workflow builds and uploads only `dist/`. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** in the target repository. A push to `main` publishes the site. The workflow also supports manual runs.

In `ZhuoxiChen09/ZhuoxiChen09.github.io`, the site builds at `/`. In another repository, the build automatically uses `/<repository-name>/` for internal URLs, assets, canonicals and the sitemap. Set `SITE_BASE` to preview a specific prefix locally or `SITE_URL` to override the public origin.
