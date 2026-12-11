// Write the showcase storyboard JSON Schema (from the zod source) to schema/. CI fails if it is stale.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { toJsonSchema } = await import(pathToFileURL(join(pkg, 'src/showcase/storyboard/schema.ts')).href);
const files = [
  ['storyboard.schema.json', { title: 'showcase storyboard', ...toJsonSchema() }],
];
let stale = false;
for (const [name, obj] of files) {
  const out = join(pkg, 'schema', name); const json = JSON.stringify(obj, null, 1) + '\n';
  if (process.argv.includes('--check')) { if (!existsSync(out) || readFileSync(out, 'utf8') !== json) { console.error(`schema/${name} is stale: run npm run showcase:schema`); stale = true; } }
  else { writeFileSync(out, json); console.log(`wrote ${out}`); }
}
if (stale) process.exit(1);
if (process.argv.includes('--check')) console.log('showcase storyboard schema up to date');
