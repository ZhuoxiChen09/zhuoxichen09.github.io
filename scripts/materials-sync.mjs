// Pull the owner's private media repo into the gitignored materials/ drop-off.
//
// The raw media (scans, reference photos, source stills, Kling clips) lives in the
// PRIVATE repo ZhuoxiChen09/site-materials. This public repo never stores it.
// Builds read materials/ as usual; scripts/verify-public.mjs then checks that no raw
// file reached the deploy folder.
//
// Auth:
// - CI: set MATERIALS_TOKEN, a fine-grained token with read-only Contents access to
//   site-materials only. It's sent as an HTTP header, never as part of a URL.
// - Locally: uses your normal git login for github.com.
//
// Copies every file except the private repo's own README and .git. It overwrites
// changed files, never deletes local extras, and never writes outside materials/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';

const repo = process.env.MATERIALS_REPO || 'https://github.com/ZhuoxiChen09/site-materials.git';
const target = resolve('materials');
const token = process.env.MATERIALS_TOKEN;

if (process.env.CI && !token) {
  console.error('materials-sync: MATERIALS_TOKEN is not set. Add it under Settings → Secrets and variables → Actions (see materials/README.md).');
  process.exit(1);
}

const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
if (token) {
  const basic = Buffer.from('x-access-token:' + token).toString('base64');
  Object.assign(env, {
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
    GIT_CONFIG_VALUE_0: 'AUTHORIZATION: basic ' + basic,
  });
}

const work = mkdtempSync(join(tmpdir(), 'site-materials-'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
try {
  try {
    execFileSync('git', ['clone', '--quiet', '--depth', '1', repo, work], { env, stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (error) {
    const reason = String(error.stderr || error.message).split('\n').find(Boolean) || 'unknown error';
    console.error('materials-sync: could not clone the private materials repo: ' + reason);
    console.error(token ? 'Check that MATERIALS_TOKEN is valid, not expired, and can read site-materials.' : 'Check that your git login can read ZhuoxiChen09/site-materials.');
    process.exit(1);
  }

  let copied = 0, unchanged = 0;
  const walk = directory => {
    for (const entry of readdirSync(directory)) {
      const source = join(directory, entry);
      const path = relative(work, source);
      if (path === '.git' || path === 'README.md') continue;
      const stat = lstatSync(source);
      if (stat.isSymbolicLink()) throw new Error('Refusing symlink in materials repo: ' + path);
      if (stat.isDirectory()) { walk(source); continue; }
      const destination = resolve(target, path);
      if (!destination.startsWith(target + sep)) throw new Error('Refusing path outside materials/: ' + path);
      if (existsSync(destination) && hash(destination) === hash(source)) { unchanged++; continue; }
      mkdirSync(dirname(destination), { recursive: true });
      cpSync(source, destination);
      console.log('  ' + path.split(sep).join('/'));
      copied++;
    }
  };
  walk(work);
  console.log(`materials-sync: ${copied} file(s) updated, ${unchanged} unchanged → materials/`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
