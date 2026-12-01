// Browser-only fixture. These records are never imported into the site or prerender.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const fixtures = [
  {
    id: 'pictures',
    title: 'Pictures',
    items: [
      {
        src: '/media/portrait-still.webp',
        alt: 'Fixture A',
        caption: 'First caption',
      },
      {
        src: '/media/portrait-still.webp',
        alt: 'Fixture B',
        caption: 'Second caption',
      },
    ],
  },
  {
    id: 'notes',
    title: 'Notes',
    items: [
      {
        title: 'Fixture note',
        date: '2026-01-01',
        dek: 'Short description',
        body: 'Full fixture article.',
      },
    ],
  },
  {
    id: 'lines',
    title: 'Lines',
    items: [
      {
        text: 'Fixture line.',
        source: 'Fixture source',
        href: '#fixture-source',
      },
    ],
  },
];
const entry = 'virtual:room-fixture';
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [
    {
      name: 'test-rooms',
      resolveId(id) {
        if (id === entry) return '\0' + entry;
      },
      load(id) {
        if (id === '\0' + entry)
          return `
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import RoomDeck from '/src/components/RoomDeck.tsx';
      createRoot(document.getElementById('fixture')).render(React.createElement('main',null,
        ...${JSON.stringify(fixtures)}.map(room=>React.createElement(RoomDeck,{key:room.id,room}))));
    `;
      },
      configureServer(vite) {
        vite.middlewares.use('/room-fixture', async (_req, res) => {
          const html = await vite.transformIndexHtml(
            '/room-fixture',
            '<html><body><div id="fixture"></div><script type="module" src="/@id/virtual:room-fixture"></script></body></html>'
          );
          res.setHeader('Content-Type', 'text/html');
          res.end(html);
        });
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(server.resolvedUrls.local[0] + 'room-fixture');
  await page.getByRole('button', { name: 'Next photograph' }).last().click();
  assert.equal(
    await page.locator('.photo-stack p').innerText(),
    'Second caption'
  );
  assert.match(await page.locator('.photo-controls').innerText(), /02 \/ 02/);
  await page.getByRole('button', { name: 'Previous photograph' }).click();
  assert.equal(
    await page.locator('.photo-stack p').innerText(),
    'First caption'
  );
  await page.locator('summary').click();
  assert.equal(
    await page.locator('details[open] article').innerText(),
    'Full fixture article.'
  );
  assert.equal(
    await page.locator('blockquote cite a').getAttribute('href'),
    '#fixture-source'
  );
  console.log('Pictures, Notes and Lines populated fixture passed.');
} finally {
  await browser.close();
  await server.close();
}
