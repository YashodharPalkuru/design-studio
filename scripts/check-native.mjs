// Static check for the uncompiled native libraries: every Monodot{Dark,Light}.<name> and tokens name they use
// must exist in the generated token files, and brackets must balance. This is NOT a compiler.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const libs = [
  { name: 'swiftui', dir: 'packages/swiftui/Sources/Monodot', ext: '.swift', tokens: 'dist/monodot/ios/MonodotDark.swift', re: /(?:MonodotDark|MonodotLight)\.(\w+)/g, def: /static let (\w+)/g, skip: 'Tokens' },
  { name: 'compose', dir: 'packages/compose/monodot/src/main/kotlin/studio/monodot', ext: '.kt', tokens: 'dist/monodot/android/MonodotDark.kt', re: /(?:MonodotDark|MonodotLight)\.(\w+)/g, def: /val (\w+)/g, skip: 'tokens' },
  { name: 'flutter', dir: 'packages/flutter/monodot/lib/src', ext: '.dart', tokens: 'dist/monodot/flutter/monodot_dark.dart', re: /(?:MonodotDark|MonodotLight)\.(\w+)/g, def: /static const (?:\w+ )?(\w+) =|static final (?:\w+ )?(\w+) =/g, skip: 'tokens' },
];
let bad = 0;
for (const l of libs) {
  const defs = new Set([...readFileSync(l.tokens, 'utf8').matchAll(l.def)].map((m) => m[1] || m[2]));
  const files = walk(l.dir).filter((f) => f.endsWith(l.ext) && !f.split('/').includes(l.skip));
  const used = new Set(); const missing = new Set();
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(l.re)) { used.add(m[1]); if (!defs.has(m[1])) missing.add(`${f}: ${m[1]}`); }
    const noStr = src.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/'(?:\\.|[^'\\])*'/g, "''").replace(/\/\/.*$/gm, '');
    for (const [o, c] of ['()', '[]', '{}']) if (noStr.split(o).length !== noStr.split(c).length) { bad++; console.error(`${f}: unbalanced ${o}${c}`); }
  }
  if (missing.size) { bad += missing.size; console.error(`${l.name}: unknown tokens\n  ` + [...missing].join('\n  ')); }
  console.log(`${l.name}: ${files.length} files, ${used.size} tokens used, ${defs.size} defined`);
}
process.exit(bad ? 1 : 0);
