// Write the storyboard JSON Schema (from the zod source) to schema/storyboard.schema.json. CI fails if it is stale.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { toJsonSchema } = await import(pathToFileURL(join(pkg, 'src/bit/storyboard/schema.ts')).href);
const out = join(pkg, 'schema/storyboard.schema.json');
const json = JSON.stringify({ title: 'Bit Explorer storyboard', ...toJsonSchema() }, null, 1) + '\n';
if (process.argv.includes('--check')) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== json) { console.error('schema/storyboard.schema.json is stale: run npm run bit:schema'); process.exit(1); }
  console.log('storyboard schema up to date');
} else { writeFileSync(out, json); console.log(`wrote ${out}`); }
