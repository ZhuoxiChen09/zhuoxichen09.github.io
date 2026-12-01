import { spawnSync } from 'node:child_process';

// npm supplies its CLI path to package scripts, including on Windows.
const npm = process.env.npm_execpath;
const steps = [
  ['check', [npm, 'run', 'check']],
  ['lint', [npm, 'run', 'lint']],
  ['build', [npm, 'run', 'build']],
  ['verify-landing', ['scripts/verify-landing.mjs']],
  ['verify-rooms', ['scripts/verify-rooms.mjs']],
  ['verify-archive-bundle', ['scripts/verify-archive-bundle.mjs']],
  ['verify-holding', ['scripts/verify-holding.mjs']],
];

const start = performance.now();
for (const [name, args] of steps) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) console.error(result.error.message);
  console.log(`${result.status === 0 ? 'PASS' : 'FAIL'} ${name}`);
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    break;
  }
}
console.log(`Total time: ${((performance.now() - start) / 1000).toFixed(1)}s`);
