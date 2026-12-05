import { spawnSync } from 'node:child_process';

// npm supplies its CLI path to package scripts, including on Windows.
const npm = process.env.npm_execpath ? [process.execPath, process.env.npm_execpath] : ['npm'];
const steps = [
  ['bust-meta', [process.execPath, 'scripts/bust-meta.mjs', '--check']],
  ['check', [...npm, 'run', 'check']],
  ['lint', [...npm, 'run', 'lint']],
  ['build', [...npm, 'run', 'build']],
  ['verify-landing', [process.execPath, 'scripts/verify-landing.mjs']],
  ['verify-character', [process.execPath, 'scripts/verify-character.mjs']],
  ['verify-case', [process.execPath, 'scripts/verify-case.mjs']],
  ['verify-rooms', [process.execPath, 'scripts/verify-rooms.mjs']],
  ['verify-archive-bundle', [process.execPath, 'scripts/verify-archive-bundle.mjs']],
  ['verify-holding', [process.execPath, 'scripts/verify-holding.mjs']],
  ['verify-public', [process.execPath, 'scripts/verify-public.mjs', 'dist', 'dist-holding']],
];

const start = performance.now();
for (const [name, [command, ...args]] of steps) {
  const result = spawnSync(command, args, {
    stdio: 'inherit', shell: command === 'npm' && process.platform === 'win32',
  });
  if (result.error) console.error(result.error.message);
  console.log(`${result.status === 0 ? 'PASS' : 'FAIL'} ${name}`);
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    break;
  }
}
console.log(`Total time: ${((performance.now() - start) / 1000).toFixed(1)}s`);
