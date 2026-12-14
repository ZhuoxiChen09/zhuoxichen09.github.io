import { spawnSync } from 'node:child_process';

// npm supplies its CLI path to package scripts, including on Windows.
const npm = process.env.npm_execpath ? [process.execPath, process.env.npm_execpath] : ['npm'];
const steps = [
  ['bust-meta', [process.execPath, 'scripts/bust-meta.mjs', '--check']],
  ['check', [...npm, 'run', 'check']],
  ['lint', [...npm, 'run', 'lint']],
  ['build', [...npm, 'run', 'build']],
  ['verify-landing', [process.execPath, 'scripts/verify-landing.mjs']],
  ['verify-hero', [process.execPath, 'scripts/verify-hero.mjs']],
  ['verify-pass', [process.execPath, 'scripts/verify-pass.mjs']],
  ['verify-letter', [process.execPath, 'scripts/verify-letter.mjs']],
  ['verify-missing', [process.execPath, 'scripts/verify-missing.mjs']],
  ['verify-character', [process.execPath, 'scripts/verify-character.mjs']],
  ['verify-case', [process.execPath, 'scripts/verify-case.mjs']],
  ['verify-rooms', [process.execPath, 'scripts/verify-rooms.mjs']],
  ['verify-archive-bundle', [process.execPath, 'scripts/verify-archive-bundle.mjs']],
  ['verify-holding', [process.execPath, 'scripts/verify-holding.mjs']],
  ['verify-public', [process.execPath, 'scripts/verify-public.mjs', 'dist', 'dist-holding']],
];

// Each clearance worker owns complete profiles, including the return scroll.
// The same plan drives the Actions matrix and validates a requested shard.
const clearanceWorkers = 6;
const clearance = Array.from({length:clearanceWorkers}, (_,i) => 'clearance-' + (i+1));
const shards = ['site', 'landing', 'hero', 'pass', 'room-layouts', ...clearance];
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--list-shards') {
  console.log(JSON.stringify(shards));
  process.exit(0);
}
const shard = args[1];
if (args.length && (args.length !== 2 || args[0] !== '--shard' || !shards.includes(shard)))
  throw Error('Expected --shard and one of ' + shards.join(', '));

function belongsToShard(name) {
  if (!shard || name === 'build') return true;
  if (name === 'verify-landing') return shard === 'landing';
  if (name === 'verify-hero') return shard === 'hero';
  if (['verify-pass', 'verify-letter', 'verify-missing'].includes(name)) return shard === 'pass';
  if (name === 'verify-rooms') return shard === 'room-layouts' || clearance.includes(shard);
  return shard === 'site';
}

const start = performance.now();
for (const [name, [command, ...stepArgs]] of steps) {
  if (!belongsToShard(name)) continue;
  if (name === 'verify-rooms' && shard) {
    if (shard === 'room-layouts') stepArgs.push('--layouts');
    else stepArgs.push('--shard', (clearance.indexOf(shard)+1) + '/' + clearanceWorkers);
  }
  const result = spawnSync(command, stepArgs, {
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
