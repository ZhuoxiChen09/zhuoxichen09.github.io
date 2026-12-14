import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { metadata, origin, specimens } from './src/content';
const media = new Map<string, string>();
const staged = new Map<string, string>();
for (const basename of [
  'arrive',
  'cross',
  'contact',
  'contact-last',
  'contact-cut',
  ...specimens.map((item) => item.media),
]) {
  for (const extension of ['webp', 'mp4']) {
    const name = basename + '.' + extension;
    const url = '/media/' + name;
    const publicFile = resolve('public/media', name);
    const supplied = resolve('materials/kling', name);
    if (existsSync(publicFile)) media.set(url, publicFile);
    else if (existsSync(supplied)) {
      media.set(url, supplied);
      staged.set(url, supplied);
    }
  }
}
const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function metaTags(path: string) {
  const { title, description } = metadata(path);
  const missing = path === '/404';
  const canonical = escape(origin + path);
  const redirect =
    path === '/work'
      ? '<meta http-equiv="refresh" content="0;url=/#specimens">'
      : '';
  return (
    redirect +
    '<title>' +
    escape(title) +
    '</title>\n<meta name="description" content="' +
    escape(description) +
    '">\n' +
    (missing ? '<meta name="robots" content="noindex">' : '<link rel="canonical" href="' + canonical + '">') +
    '\n' +
    '<meta property="og:type" content="website"><meta property="og:title" content="' +
    escape(title) +
    '"><meta property="og:description" content="' +
    escape(description) +
    '">' +
    (missing ? '' : '<meta property="og:url" content="' + canonical + '">') +
    '<meta property="og:image" content="' +
    origin +
    '/og.jpg">'
  );
}
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    tailwind(),
    {
      name: 'supplied-media',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          const source = staged.get((request.url || '').split('?')[0]);
          if (source) request.url = '/@fs/' + source.replaceAll('\\', '/');
          next();
        });
      },
      generateBundle() {
        for (const [url, file] of staged)
          this.emitFile({
            type: 'asset',
            fileName: url.slice(1),
            source: readFileSync(file),
          });
      },
    },
    {
      name: 'identity-metadata',
      configurePreviewServer(server) {
        // Serve the same directory indexes as Pages for direct, extensionless visits.
        const routes = new Set([
          '/work',
          '/cv',
          ...specimens.map((item) => '/work/' + item.slug),
        ]);
        server.middlewares.use((request, _response, next) => {
          const url = new URL(request.url ?? '/', 'http://localhost');
          if (routes.has(url.pathname))
            request.url = url.pathname + '/index.html' + url.search;
          next();
        });
      },
      transformIndexHtml(html, ctx) {
        return html.replace(
          '<!--route-meta-->',
          '<!--meta-start-->' + metaTags(ctx.path) + '<!--meta-end-->'
        );
      },
    },
  ],
  define: {
    __MEDIA__: JSON.stringify([...media.keys()]),
    __HAS_PDF__: JSON.stringify(
      process.env.CV_PRINT === '1' || existsSync('public/cv.pdf')
    ),
  },
});
