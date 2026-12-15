// Serve the finished Pages tree locally, including the status and body of a missing route.
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4',
};

// Only serve files found in dist. A request path is never a filesystem path.
if (!existsSync('dist/index.html') || !existsSync('dist/404.html')) {
  throw Error('Run npm run build first.');
}
const files = new Map();
for (const item of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue;
  const file = join(item.parentPath, item.name);
  const path = '/' + relative('dist', file).replaceAll('\\', '/');
  files.set(path, file);
  if (item.name === 'index.html') {
    const directory = path.slice(0, -item.name.length);
    files.set(directory, file);
    if (directory !== '/') files.set(directory.slice(0, -1), file);
  }
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let path;
  try {
    path = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  const match = files.get(path);
  const file = match ?? files.get('/404.html');
  try {
    const data = await readFile(file);
    const gzip = /\.(html|js|css|json|svg|xml|txt)$/.test(file) &&
      (req.headers['accept-encoding'] ?? '').split(',').some(value => {
        const [coding, q = '1'] = value.trim().split(/\s*;\s*q=/i);
        return coding.toLowerCase() === 'gzip' && Number(q) > 0;
      });
    const body = gzip ? gzipSync(data) : data;
    res.writeHead(match ? 200 : 404, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Content-Length': body.length,
      'Vary': 'Accept-Encoding',
      ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    res.destroy(error);
  }
}).listen(4173, '127.0.0.1', () => console.log('Preview at http://localhost:4173'));
