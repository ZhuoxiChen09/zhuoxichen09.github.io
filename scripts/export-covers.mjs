// Export the existing schematic artwork for the shelf and the owner's Kling starts.
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
});
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]);
  const covers = await page.evaluate(async () => {
    const { drawCover } = await import('/src/lib/covers.ts');
    const { specimens } = await import('/src/content.ts');
    return specimens.map((item) => {
      const art = document.createElement('canvas');
      drawCover(art, item);
      const square = document.createElement('canvas');
      square.width = square.height = 1024;
      const brush = square.getContext('2d');
      brush.fillStyle = item.color[0];
      brush.fillRect(0, 0, 1024, 1024);
      brush.drawImage(art, 28, 22, 784, 400, 32, 260, 960, 490);
      return {
        name: item.media,
        png: square.toDataURL(),
        poster: square.toDataURL('image/webp', 0.85),
      };
    });
  });
  for (const dir of ['materials/stills', 'public/media/schematics'])
    await mkdir(dir, { recursive: true });
  for (const c of covers) {
    for (const [file, url] of [
      [`materials/stills/${c.name}.png`, c.png],
      [`public/media/schematics/${c.name}.webp`, c.poster],
    ]) {
      await writeFile(file, Buffer.from(url.split(',')[1], 'base64'));
    }
    console.log(c.name);
  }
} finally {
  await browser.close();
  await server.close();
}
