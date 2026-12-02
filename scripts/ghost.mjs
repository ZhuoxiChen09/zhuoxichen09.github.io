import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [input, ...extra] = process.argv.slice(2);
if (!input || extra.length) {
  console.error('Usage: node scripts/ghost.mjs <input-image>');
  process.exit(1);
}

const output = fileURLToPath(new URL('../public/media/ghost.png', import.meta.url));
execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', input,
  '-map', '0:v:0', '-frames:v', '1', '-vf', 'scale=16:21:flags=area,format=gray',
  '-map_metadata', '-1', '-c:v', 'png', '-update', '1', output,
], { stdio: 'inherit' });
