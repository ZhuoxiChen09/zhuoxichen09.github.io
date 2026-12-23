import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const loader = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false },
});
let person;
try {
  ({ person } = await loader.ssrLoadModule('/src/content.ts'));
} finally {
  await loader.close();
}

async function fontData(family, axis) {
  const file = `node_modules/@fontsource-variable/${family}/files/${family}-latin-${axis}-normal.woff2`;
  return 'data:font/woff2;base64,' + (await readFile(file)).toString('base64');
}
const fonts = {
  Newsreader: await fontData('newsreader', 'opsz'),
  Geist: await fontData('geist', 'wght'),
};
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const data = await page.evaluate(async ({ fonts, eyebrow, name, headline }) => {
    for (const [family, url] of Object.entries(fonts)) {
      const face = new FontFace(family, `url(${url})`);
      document.fonts.add(await face.load());
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#175236';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#d7f264';
    ctx.beginPath();
    ctx.arc(75.5, 64.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#699981';
    ctx.fillRect(70, 98, 1060, 1);
    ctx.fillStyle = '#e9e3d0';
    ctx.font = '24px Geist';
    ctx.fillText(eyebrow, 97, 74);
    ctx.font = '142px Newsreader';
    // The full name is longer than the plate at that size.
    ctx.font = Math.min(142, 142 * 1060 / ctx.measureText(name).width) + 'px Newsreader';
    ctx.fillText(name, 68, 313);
    ctx.font = '55.5px Newsreader';
    ctx.fillText(headline, 74, 447);
    return canvas.toDataURL('image/jpeg', .94).split(',')[1];
  }, { fonts, eyebrow: person.eyebrow, name: person.fullName, headline: person.headline });

  // Chromium prefixes its JPEG with JFIF and an ICC profile. Keep only the image.
  const encoded = Buffer.from(data, 'base64');
  let offset = 2;
  while (encoded[offset] === 0xff && encoded[offset + 1] >= 0xe0 && encoded[offset + 1] <= 0xef) {
    offset += 2 + encoded.readUInt16BE(offset + 2);
  }
  const jpeg = Buffer.concat([encoded.subarray(0, 2), encoded.subarray(offset)]);
  if (jpeg.length > 120_000) throw new Error(`Share image exceeds 120 KB: ${jpeg.length} bytes`);
  await writeFile('public/og.jpg', jpeg);
  console.log(`Wrote public/og.jpg (1200×630, ${jpeg.length} bytes)`);
} finally {
  await browser.close();
}
