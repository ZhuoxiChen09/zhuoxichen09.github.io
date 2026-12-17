// Audit Rollup's rendered modules without writing a second dist or changing its chunking.
import { specimenVisit } from './specimen-visit.mjs';
import { build, preview } from 'vite';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { gzipSync } from 'node:zlib';

// Reproduce the shipped entry, including the build's CV download decision.
process.env.CV_PRINT = existsSync('dist/cv.pdf') ? '1' : '0';
const result = await build({ logLevel: 'silent', build: { write: false } });
const chunks = result.output.filter(entry => entry.type === 'chunk');
const owners = [];
for (const chunk of chunks) {
  const three = Object.entries(chunk.modules).filter(([id, info]) =>
    id.replaceAll('\\', '/').includes('/node_modules/three/') && info.renderedLength > 0);
  if (three.length) owners.push(chunk);
  console.log(chunk.name + ': ' + three.length + ' rendered three modules; ' +
    Buffer.byteLength(chunk.code) + ' bytes, ' + gzipSync(chunk.code).length + ' gzip');
}
if (owners.length !== 1 || owners[0].name !== 'Archive' || !owners[0].isDynamicEntry) {
  throw new Error('Expected three only in the lazy Archive chunk');
}

// Use the owner of the rendered mesh pass, even if a static import moves it into index.
const meshOwners = chunks.filter(chunk => Object.entries(chunk.modules).some(([id, info]) =>
  id.replaceAll('\\', '/').endsWith('/src/stage/engine/mesh.ts') && info.renderedLength > 0));
if (meshOwners.length !== 1 || !existsSync('dist/' + meshOwners[0].fileName)) {
  throw new Error('Could not identify the shipped chunk containing the stage mesh pass');
}
const stagePath = '/' + meshOwners[0].fileName;
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch();
  const base = 'http://127.0.0.1:' + server.httpServer.address().port;
  const failures = [];
  for (const [name, width, height, reducedMotion, stage] of [
    ['phone', 390, 844, 'no-preference', 'still'],
    ['reduced desktop', 1440, 900, 'reduce', 'still'],
    ['motion desktop', 1440, 900, 'no-preference', 'on'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion });
    await page.addInitScript(specimenVisit);
    let requested = false;
    page.on('request', req => { if (new URL(req.url()).pathname === stagePath) requested = true; });
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.locator('.film[data-stage="' + stage + '"]').waitFor();
    const message = name + (requested ? ' requested ' : ' did not request ') + stagePath;
    console.log(message);
    if (requested !== (stage === 'on')) failures.push(message);
    await page.close();
  }
  if (failures.length) throw new Error('Stage chunk request mismatch: ' + failures.join(', '));
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
