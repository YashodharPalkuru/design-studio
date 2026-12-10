// Write the storyboard and thumbnail JSON Schemas (from the zod sources) to schema/. CI fails if either is stale.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { toJsonSchema } = await import(pathToFileURL(join(pkg, 'src/bit/storyboard/schema.ts')).href);
const { thumbsJsonSchema } = await import(pathToFileURL(join(pkg, 'src/bit/thumbs/schema.ts')).href);
const files = [
  ['storyboard.schema.json', { title: 'Bit Explorer storyboard', ...toJsonSchema() }],
  ['thumbs.schema.json', { title: 'Bit Explorer thumbnails', ...thumbsJsonSchema() }],
];
let stale = false;
for (const [name, obj] of files) {
  const out = join(pkg, 'schema', name); const json = JSON.stringify(obj, null, 1) + '\n';
  if (process.argv.includes('--check')) { if (!existsSync(out) || readFileSync(out, 'utf8') !== json) { console.error(`schema/${name} is stale: run npm run bit:schema`); stale = true; } }
  else { writeFileSync(out, json); console.log(`wrote ${out}`); }
}
if (stale) process.exit(1);
if (process.argv.includes('--check')) console.log('storyboard + thumbnail schemas up to date');
