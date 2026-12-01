import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { atomicWrite, connectScrolltide } from './scrolltide-auth.mjs';

const directory = fileURLToPath(new URL('../vendor/scrolltide/', import.meta.url));
const manifest = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'));
const force = process.argv.includes('--force');

async function call(client, name, args) {
  const result = await client.callTool({ name, arguments: args });
  const message = result.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
  if (result.isError) throw new Error(name + ' refused: ' + message.split('\n')[0].slice(0, 160));
  if (!message.trim()) throw new Error(name + ' returned no text');
  return message;
}

async function quota(client) {
  const plan = JSON.parse(await call(client, 'my_plan', {}));
  const used = plan.items_opened_last_24h, limit = plan.daily_item_limit;
  if (!Number.isSafeInteger(used) || used < 0 || !Number.isSafeInteger(limit) || limit < 0)
    throw new Error('Unrecognized my_plan quota; no items will be opened');
  return { used, limit };
}

async function sync(client) {
  let plan = await quota(client);
  console.log('Scrolltide items opened in 24 hours: ' + plan.used + ' / ' + plan.limit);
  let fetched = 0, skipped = 0, attempted = false;
  const left = [];
  for (const { slug, kind } of manifest) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid manifest slug');
    const files = [['prompt', join(directory, slug + '.prompt.md')]];
    if (kind === 'shader') files.push(['component_code', join(directory, slug + '.component.tsx')]);
    const missing = files.filter(([, path]) => force || !existsSync(path));
    if (!missing.length) {
      console.log(slug + ': skipped (already here)');
      skipped++;
      continue;
    }
    try {
      // Reopens are free. Refresh the server count instead of charging every slug locally.
      if (attempted) plan = await quota(client);
      attempted = true;
      if (plan.used >= plan.limit) throw new Error('daily item limit reached');
      for (const [format, path] of missing) {
        const text = await call(client, 'get_prompt', { slug, format });
        await atomicWrite(path, text);
      }
      console.log(slug + ': fetched');
      fetched++;
    } catch (error) {
      console.error(slug + ': failed (' + error.message + ')');
      left.push(slug);
    }
  }
  console.log('Summary: ' + fetched + ' fetched, ' + skipped + ' skipped, ' + left.length + ' failed');
  if (left.length) {
    console.error('Remaining: ' + left.join(', '));
    process.exitCode = 1;
  }
}

let client;
try {
  client = await connectScrolltide();
  await sync(client);
} catch (error) {
  console.error('Scrolltide sync failed: ' + error.message);
  process.exitCode = 1;
} finally {
  await client?.close();
}
