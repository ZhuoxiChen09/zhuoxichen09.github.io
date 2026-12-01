// Audit Rollup's rendered modules without writing a second dist or changing its chunking.
import { build } from 'vite';
import { gzipSync } from 'node:zlib';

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
