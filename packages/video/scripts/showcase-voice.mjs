// Voice for a showcase storyboard → public/showcase/voice/<story>.<lang>.json (+ audio). See docs/video-showcase.md.
//
//   node scripts/showcase-voice.mjs espeak  --story src/showcase/stories/demo.json --lang en,te   # offline placeholder voice (pipeline test only)
//   node scripts/showcase-voice.mjs text    --story ... --lang te                            # exact script to send to ElevenLabs /with-timestamps
//   node scripts/showcase-voice.mjs ssml    --story ... --lang te                            # SSML with <mark>s for Google / Azure
//   node scripts/showcase-voice.mjs import  --story ... --lang te --audio showcase/voice/x.te.mp3 --elevenlabs resp.json
//   node scripts/showcase-voice.mjs import  --story ... --lang te --audio showcase/voice/x.te.mp3 --marks timepoints.json
//   node scripts/showcase-voice.mjs segments --story ... --lang te --dir <folder of NN-scene-k.wav>   # any TTS without timestamps
//
// espeak-ng is GPL software used only as a local tool; it is robotic and NOT a candidate for real uploads.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(join(pkg, p)).href);
const { Story, speakable } = await imp('src/showcase/storyboard/schema.ts');
const V = await imp('src/showcase/storyboard/voice.ts');

const cmd = process.argv[2];
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const story = Story.parse(JSON.parse(readFileSync(resolve(arg('story', join(pkg, 'src/showcase/stories/demo.json'))), 'utf8')));
const langs = arg('lang', 'en').split(',');
const pub = join(pkg, 'public');
const out = (lang) => join(pub, 'showcase/voice', `${story.id}.${lang}.json`);

/** Duration of a PCM WAV in seconds (reads the header; no ffprobe needed). */
function wavSeconds(file) {
  const b = readFileSync(file); let off = 12, rate = 0, block = 0;
  while (off < b.length) {
    const id = b.toString('ascii', off, off + 4); let size = b.readUInt32LE(off + 4);
    if (id === 'fmt ') { rate = b.readUInt32LE(off + 12); block = b.readUInt16LE(off + 20); }
    if (id === 'data') { if (size === 0 || size === 0xffffffff || off + 8 + size > b.length) size = b.length - off - 8; return size / (rate * block); }
    off += 8 + size + (size % 2);
  }
  throw new Error(`no data chunk in ${file}`);
}

/** Join per-segment WAVs into one file per scene; cue times = where each segment starts. */
function fromSegmentFiles(lang, files, source) {
  const scenes = {}; const dir = join(pub, 'showcase/voice', story.id, lang); mkdirSync(dir, { recursive: true });
  for (const sc of story.scenes) {
    const segs = V.segments(sc.narration[lang]); const list = files[sc.id];
    let t = 0; const cues = {}; const words = [];
    segs.forEach((s, i) => { if (s.cue) cues[s.cue] = t; const d = wavSeconds(list[i]); words.push(...V.spreadWords(s.text, t, t + d)); t += d; });
    const dest = join(dir, `${sc.id}.wav`);
    const inputs = list.flatMap((f) => ['-i', f]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${list.map((_, i) => `[${i}:a]`).join('')}concat=n=${list.length}:v=0:a=1[a]`, '-map', '[a]', '-ar', '48000', '-ac', '1', dest]);
    scenes[sc.id] = { src: `showcase/voice/${story.id}/${lang}/${sc.id}.wav`, from: 0, to: wavSeconds(dest), cues, words };
  }
  return { version: 1, lang, source, scenes };
}

const ESPEAK = { en: ['en-us', 190], hi: ['hi', 175], te: ['te', 175] };

if (cmd === 'espeak') {
  for (const lang of langs) {
    const tmp = join(pkg, 'out/voice-tmp', lang); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
    const files = {};
    for (const sc of story.scenes) {
      files[sc.id] = V.segments(sc.narration[lang]).map((s, i) => {
        const f = join(tmp, `${sc.id}-${i}.wav`); const [voice, speed] = ESPEAK[lang];
        // Pass text on stdin, not argv (keeps Indic text intact, no shell).
        const raw = f.replace(/\.wav$/, '.raw.wav');
        execFileSync('espeak-ng', ['-v', voice, '-s', String(speed), '-g', '2', '-w', raw, '--stdin'], { input: s.text || ' ' });
        // Trim espeak's leading/trailing silence so cue times land on the words; keep 80 ms of air.
        const trim = 'silenceremove=start_periods=1:start_threshold=-45dB';
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-af', `${trim},areverse,${trim},areverse,apad=pad_dur=0.08`, f]);
        return f;
      });
    }
    const timing = fromSegmentFiles(lang, files, 'espeak-ng (placeholder)');
    mkdirSync(dirname(out(lang)), { recursive: true }); writeFileSync(out(lang), JSON.stringify(timing, null, 1));
    console.log(`voice ${lang}: ${Object.values(timing.scenes).reduce((s, c) => s + c.to, 0).toFixed(1)}s of speech → ${out(lang)}`);
  }
} else if (cmd === 'segments') {
  // Files named <sceneId>-<k>.wav, k = segment index (0 = before the first cue). Render them with any TTS.
  const dir = resolve(arg('dir'));
  for (const lang of langs) {
    const files = Object.fromEntries(story.scenes.map((sc) => [sc.id, V.segments(sc.narration[lang]).map((_, i) => { const f = join(dir, `${sc.id}-${i}.wav`); if (!existsSync(f)) throw new Error(`missing ${f}`); return f; })]));
    const timing = fromSegmentFiles(lang, files, arg('source', 'segments'));
    writeFileSync(out(lang), JSON.stringify(timing, null, 1)); console.log(`wrote ${out(lang)}`);
  }
} else if (cmd === 'text') {
  for (const lang of langs) process.stdout.write(V.scriptText(story, lang) + '\n');
} else if (cmd === 'ssml') {
  for (const lang of langs) process.stdout.write(V.toSsml(story, lang) + '\n');
} else if (cmd === 'import') {
  const lang = langs[0]; const audio = arg('audio');
  let timing;
  if (arg('elevenlabs')) { const r = JSON.parse(readFileSync(arg('elevenlabs'), 'utf8')); timing = V.fromCharAlignment(story, lang, audio, r.alignment ?? r); }
  else if (arg('marks')) { const r = JSON.parse(readFileSync(arg('marks'), 'utf8')); timing = V.fromMarks(story, lang, audio, r.timepoints ?? r); }
  else throw new Error('import needs --elevenlabs or --marks');
  mkdirSync(dirname(out(lang)), { recursive: true }); writeFileSync(out(lang), JSON.stringify(timing, null, 1)); console.log(`wrote ${out(lang)}`);
} else {
  console.log('commands: espeak | segments | text | ssml | import'); process.exit(1);
}
void speakable;
