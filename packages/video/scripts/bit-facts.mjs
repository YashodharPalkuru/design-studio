// Bit Explorer script + fact tooling. See docs/bit-explorer.md "Script and fact tooling".
//
//   npm run bit:check -- src/bit/stories/demo.json                  # = bit:facts check; claims sheet defaults to <story>.claims.json
//   npm run bit:facts -- check  <story.json> [--claims f] [--stage draft|voice|upload] [--target 5-8] [--voice auto|none] [--json]
//   npm run bit:facts -- init   <story.json>          # add a [VERIFY] stub to the claims sheet for every unsourced number
//   npm run bit:facts -- sources <story.json> [--write]  # Sources end-card scene from the claims sheet (prints, or adds/replaces it)
//   npm run bit:facts -- description <story.json>    # sources block for the YouTube description
//   npm run bit:facts -- script <story.json> [--lang en]  # read-aloud script with timings (gate 3)
//   npm run bit:facts -- schema [--check]            # schema/claims.schema.json from the zod source
//
// Exit code 1 when `check` finds an error (stage draft: unverified claims are warnings; voice/upload: errors).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(join(pkg, p)).href);
const { Story, LANGS } = await imp('src/bit/storyboard/schema.ts');
const { ClaimsSheet, claimsJsonSchema, STAGES } = await imp('src/bit/factcheck/claims.ts');
const C = await imp('src/bit/factcheck/check.ts');
const X = await imp('src/bit/factcheck/extract.ts');

const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (k) => argv.includes(`--${k}`);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i > 0 ? argv[i + 1] : d; };
const storyPath = argv.slice(1).find((a, i, all) => !a.startsWith('--') && !(all[i - 1] ?? '').startsWith('--')) ?? join(pkg, 'src/bit/stories/demo.json');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

function fail(msg) { console.error(msg); process.exit(1); }
function zodErrors(label, r) { return r.error.issues.map((i) => `  ${label} ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n'); }

function loadStory() {
  const r = Story.safeParse(readJson(resolve(storyPath)));
  if (!r.success) fail(`storyboard ${storyPath} is not schema-valid:\n${zodErrors('story', r)}`);
  return r.data;
}
const claimsPath = () => resolve(arg('claims', storyPath.replace(/\.json$/, '.claims.json')));
function loadSheet() {
  const p = claimsPath(); if (!existsSync(p)) return null;
  const r = ClaimsSheet.safeParse(readJson(p));
  if (!r.success) fail(`claims sheet ${p} is not schema-valid:\n${zodErrors('claims', r)}`);
  return r.data;
}

if (cmd === 'check') {
  const story = loadStory(); const sheet = loadSheet();
  const stage = arg('stage', 'draft'); if (!(stage in STAGES)) fail(`--stage must be one of ${Object.keys(STAGES).join(', ')}`);
  const target = arg('target'); const targetMinutes = target ? target.split('-').map(Number) : undefined;
  const voice = {};
  if (arg('voice', 'auto') === 'auto') for (const l of LANGS) { const f = join(pkg, 'public/bit/voice', `${story.id}.${l}.json`); if (existsSync(f)) voice[l] = readJson(f); }
  const issues = C.check(story, sheet, { stage, targetMinutes, voice });
  const n = (l) => issues.filter((i) => i.level === l).length;
  if (flag('json')) console.log(JSON.stringify({ story: story.id, stage, errors: n('error'), warnings: n('warn'), issues }, null, 1));
  else {
    const pad = (s, w) => String(s ?? '').padEnd(w);
    const idW = Math.max(8, ...issues.map((i) => (i.scene ?? i.claim ?? '').length)) + 2;
    for (const i of issues.sort((a, b) => ['error', 'warn', 'info'].indexOf(a.level) - ['error', 'warn', 'info'].indexOf(b.level)))
      console.log(`${pad(i.level, 6)}${pad(i.code, 24)}${pad(i.scene ?? i.claim ?? '', idW)}${i.lang ? `[${i.lang}] ` : ''}${i.message}${i.where ? `  (${i.where})` : ''}`);
    console.log(`\n${story.id} · stage ${stage} · ${sheet ? `${sheet.claims.length} claims` : 'no claims sheet'} · voice ${Object.keys(voice).join(',') || 'estimated'} → ${n('error')} errors, ${n('warn')} warnings`);
  }
  process.exit(n('error') ? 1 : 0);
}

else if (cmd === 'init') {
  const story = loadStory(); const p = claimsPath();
  const sheet = loadSheet() ?? { $schema: '../../../schema/claims.schema.json', story: story.id, claims: [], names: [], exempt: [], signoff: {} };
  const covered = (scene, v) => sheet.claims.some((c) => c.scenes.includes(scene) && (c.values ?? []).some((x) => X.sameValue(v, x)));
  let added = 0;
  for (const sc of story.scenes) {
    const vals = new Map();
    for (const sp of X.spots(sc, 'en')) for (const t of X.numbers(sp.text, 'en', sheet.names ?? [])) if (t.kind !== 'magnitude') vals.set(t.value, t.raw);
    for (const d of X.dataNumbers(sc)) if (![...vals.keys()].some((v) => X.sameValue(v, d.value))) vals.set(d.value, String(d.value));
    for (const [v, raw] of vals) if (!covered(sc.id, v)) {
      sheet.claims.push({ id: `${sc.id}-${String(raw).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`.replace(/-+$/, ''), text: `[VERIFY] ${raw} (scene ${sc.id}): write the claim as one sentence`, kind: 'number', values: [v], scenes: [sc.id], sources: [], checked: today, confidence: 'low', verified: false });
      added++;
    }
  }
  writeFileSync(p, JSON.stringify(sheet, null, 1) + '\n');
  console.log(`${added} stub claim(s) added → ${p}\nFill text + sources, then a person sets verified/verifiedBy. Words like "billions" need a claim with values or phrases too (bit:check lists them).`);
}

else if (cmd === 'sources' || cmd === 'description') {
  const story = loadStory(); const sheet = loadSheet() ?? fail(`no claims sheet at ${claimsPath()}`);
  if (cmd === 'description') { console.log(C.descriptionText(story, sheet)); process.exit(0); }
  const scene = {
    id: 'sources', section: 'sources', component: 'Sources',
    // hi/te are drafts: native review at the translation gate.
    narration: { en: 'Every number in this video has a source. The links are in the description.', hi: 'इस वीडियो के हर आंकड़े का स्रोत है। लिंक विवरण में हैं।', te: 'ఈ వీడియోలోని ప్రతి సంఖ్యకు మూలం ఉంది. లింక్‌లు వివరణలో ఉన్నాయి.' },
    props: C.sourcesCard(story, sheet), motion: { enter: 'fade', exit: 'fade', camera: 'static' }, duration: 6,
  };
  if (!flag('write')) { console.log(JSON.stringify(scene, null, 1)); process.exit(0); }
  const raw = readJson(resolve(storyPath)); const i = raw.scenes.findIndex((s) => s.component === 'Sources');
  if (i >= 0) raw.scenes[i] = { ...scene, id: raw.scenes[i].id }; else raw.scenes.push(scene);
  writeFileSync(resolve(storyPath), JSON.stringify(raw, null, 1) + '\n');
  console.log(`${i >= 0 ? 'replaced' : 'added'} Sources scene (${scene.props.items.length} sources) in ${storyPath}`);
}

else if (cmd === 'script') console.log(C.readAloud(loadStory(), arg('lang', 'en')));

else if (cmd === 'schema') {
  const out = join(pkg, 'schema/claims.schema.json'); const json = JSON.stringify(claimsJsonSchema(), null, 1) + '\n';
  if (flag('check')) { if (!existsSync(out) || readFileSync(out, 'utf8') !== json) fail('schema/claims.schema.json is stale: run npm run bit:facts -- schema'); console.log('claims schema up to date'); }
  else { writeFileSync(out, json); console.log(`wrote ${out}`); }
}

else fail('usage: bit-facts.mjs check|init|sources|description|script|schema <story.json> (see header)');
