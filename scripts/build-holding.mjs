import { build, createServer } from 'vite';
import { mkdir, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const loader = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false },
});
let content;
try {
  content = await loader.ssrLoadModule('/src/content.ts');
} finally {
  await loader.close();
}
const { person, holding, origin, arrival, metadata, socials, glyph } = content;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const title = escape(holding.title), description = escape(metadata('/').description);
const firstLine = person.headline.startsWith(arrival.field + ' ') ? arrival.field : person.headline;
const fields = { ...holding, eyebrow: person.eyebrow, name: person.legalName, alt: person.portraitAlt,
  first: arrival.first, last: arrival.last, field: firstLine, measurement: person.headline.slice(firstLine.length).trim() };
const meta = `<title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${origin}/">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${origin}/">
    <meta property="og:image" content="${origin}/og.jpg">`;
const links = socials.map(({ href, label }) =>
  `<a href="${escape(href)}">${escape(label)} <span aria-hidden="true">${escape(glyph.outbound)}</span></a>`).join('\n');

const outDir = resolve('dist-holding');
await build({
  configFile: false,
  root: 'holding',
  publicDir: resolve('public'),
  build: { outDir, emptyOutDir: true, copyPublicDir: false, target: 'es2022' },
  plugins: [{
    name: 'holding-content',
    transformIndexHtml(html) {
      return html.replace(/{{(\w+)}}/g, (_, field) => escape(fields[field]))
        .replace('<!--holding-meta-->', () => meta)
        .replace('<!--holding-links-->', () => links)
        .replace('<script type="module"', '<script blocking="render" type="module"');
    },
  }],
});
await mkdir(resolve(outDir, 'media'), { recursive: true });
for (const file of ['media/portrait-still.webp', 'favicon.svg', 'og.jpg', 'robots.txt']) {
  await copyFile(resolve('public', file), resolve(outDir, file));
}
await copyFile(resolve(outDir, 'index.html'), resolve(outDir, '404.html'));
