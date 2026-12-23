import { build, createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

await build();
const template = await readFile('dist/index.html', 'utf8');
// The portrait and first-screen styles can start painting from the HTML response.
// Direct case visits can also paint their title and question before loading JavaScript.
let inlineTemplate = template
  .replace('<script type="module"', '<script type="module" fetchpriority="low"');
for (const [tag, href] of template.matchAll(/<link rel="stylesheet"[^>]+href="(\/assets\/[^"]+\.css)"[^>]*>/g)) {
  const css = await readFile(join('dist', href), 'utf8');
  inlineTemplate = inlineTemplate.replace(tag, () => '<style>' + css + '</style>');
}
let moved, ui, origin;
const loader = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  const { heroPosters } = await loader.ssrLoadModule('/src/components/HeroSlot.tsx');
  const preloads = heroPosters.map(({src,media}) =>
    `<link rel="preload" as="image" fetchpriority="high" href="${src}" media="${media.replaceAll('<','&lt;')}">`).join('\n');
  const landingTemplate = inlineTemplate.replace('<link rel="icon"', preloads+'\n    <link rel="icon"');
  ({ moved, ui, origin } = await loader.ssrLoadModule('/src/content.ts'));
  const { pages, render, reloadScript } = await loader.ssrLoadModule('/src/prerender.tsx');
  const { metaTags } = await loader.ssrLoadModule('/vite.config.ts');
  // A missing case still matches the lazy /work/:slug route. Its empty
  // Suspense fallback must not erase the message while that chunk loads.
  const keepMissing = `<script>
    if (location.pathname.toLowerCase().startsWith('/work/')) {
      const root = document.getElementById('root');
      const initial = root.querySelector('main');
      const message = initial.querySelector('.missing');
      const pending = new MutationObserver(() => {
        const main = root.querySelector('main');
        if (main === initial) return;
        if (!main || main.querySelector(':scope > div:not(:empty)')) {
          pending.disconnect();
          message.remove();
        } else if (!main.contains(message)) main.append(message);
      });
      pending.observe(root, {childList:true, subtree:true});
    }
  </script>`;
  for (const path of [...pages, '/404']) {
    const markup = await render(path);
    const routeTemplate = path.startsWith('/work/') ? inlineTemplate : template;
    const afterRoot = path === '/404' ? keepMissing : path === '/' ? reloadScript : '';
    const html = (path === '/' ? landingTemplate : routeTemplate)
      .replace(/<!--meta-start-->[\s\S]*?<!--meta-end-->/, () => metaTags(path))
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + markup + '</div>' + afterRoot
      );
    const destination = path === '/404' ? 'dist/404.html' : join('dist', path.slice(1), 'index.html');
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, html);
  }
} finally {
  await loader.close();
}

// Pages has no server redirects. Retired cases get a small page that forwards
// to the nearest section, with a link for visits that ignore the refresh.
const entity = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for (const [from, to] of Object.entries(moved)) {
  const destination = join('dist', from.slice(1), 'index.html');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${to}">
<link rel="canonical" href="${origin}/"><title>${entity(ui.movedBody)}</title></head>
<body><p>${entity(ui.movedBody)} <a href="${to}">${entity(ui.movedLink)}</a></p></body></html>
`);
}
