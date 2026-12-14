import { build, createServer } from 'vite';
import { existsSync } from 'node:fs';
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createServer as httpServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
const run = promisify(execFile);
const browser = [
  process.env.CHROME_PATH,
  process.env.ProgramFiles &&
    join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
  process.env['ProgramFiles(x86)'] &&
    join(
      process.env['ProgramFiles(x86)'],
      'Microsoft/Edge/Application/msedge.exe'
    ),
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));
process.env.CV_PRINT = browser ? '1' : '0';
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
const loader = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  const { heroPosters } = await loader.ssrLoadModule('/src/components/HeroSlot.tsx');
  const preloads = heroPosters.map(({src,media}) =>
    `<link rel="preload" as="image" fetchpriority="high" href="${src}" media="${media.replaceAll('<','&lt;')}">`).join('\n');
  const landingTemplate = inlineTemplate.replace('<link rel="icon"', preloads+'\n    <link rel="icon"');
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

if (browser) {
  // Print the actual built page, including its local fonts, with a disposable browser profile.
  const root = resolve('dist');
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
  };
  const server = httpServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      const file = resolve(
        root,
        '.' + (path === '/cv' ? '/cv/index.html' : path)
      );
      if (!file.startsWith(root + sep)) throw Error('outside output');
      const data = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  const profile = await mkdtemp(join(tmpdir(), 'zhuoxi-cv-'));
  try {
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    await run(
      browser,
      [
        '--headless',
        '--disable-gpu',
        '--no-first-run',
        '--disable-extensions',
        '--user-data-dir=' + profile,
        '--no-pdf-header-footer',
        '--virtual-time-budget=4000',
        '--print-to-pdf=' + join(root, 'cv.pdf'),
        'http://127.0.0.1:' + server.address().port + '/cv',
      ],
      { windowsHide: true, timeout: 60000 }
    );
    if (
      !(await readFile(join(root, 'cv.pdf')))
        .subarray(0, 5)
        .equals(Buffer.from('%PDF-'))
    )
      throw Error('CV export failed');
    console.log('Printed /cv to dist/cv.pdf');
  } finally {
    server.close();
    await rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 250,
    });
  }
} else {
  console.log('CV available through the print stylesheet at /cv.');
}
