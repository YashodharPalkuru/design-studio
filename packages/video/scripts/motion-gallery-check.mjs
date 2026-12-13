// Render test of the motion library: renders the gallery run (every meaning, one scene each) and checks on the video
// that each move shows on screen inside its window, with the same onset measure `vp film` uses on reels
// (video-platform cli/film_measure.py: 10 samples a second at 64x36, a sample where clearly more of the frame changes).
//   node scripts/motion-gallery-check.mjs            render + check   (out/showcase/meaning/gallery.mp4, gallery.png sheet)
//   node scripts/motion-gallery-check.mjs --check    check an existing render
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(pkg, 'out/showcase/meaning');
const video = join(out, 'gallery.mp4');
if (!process.argv.includes('--check') || !existsSync(video))
  execFileSync('node', [join(pkg, 'scripts/preview-meaning.mjs'), 'video', 'gallery'], { stdio: 'inherit', env: { ...process.env } });

const { MEANINGS, GRAMMAR, sceneOffsets } = await import('../src/video-core/meaning/grammar.ts');
const { GALLERY_HIT, GALLERY_SCENE } = await import('../src/showcase/stories/meaning-gallery.ts');
const { offsets } = sceneOffsets(MEANINGS.map(() => GALLERY_SCENE));

// SEEN: share of the frame that must change for a move to count as seen. A number ticking over is small by nature
// (about 0.5-1% of the frame at 64x36), so the bar sits at 0.5%; a move under it does not read on a phone.
const W = 64, H = 36, FPS = 10, PIX = 24, SEEN = 0.005;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=${FPS},scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
const F = W * H * 3, n = Math.floor(raw.length / F);
const area = [0];
for (let k = 1; k < n; k++) {
  let c = 0;
  for (let i = 0; i < F; i += 3) if ((Math.abs(raw[k * F + i] - raw[(k - 1) * F + i]) + Math.abs(raw[k * F + i + 1] - raw[(k - 1) * F + i + 1]) + Math.abs(raw[k * F + i + 2] - raw[(k - 1) * F + i + 2])) / 3 > PIX) c++;
  area.push(c / (W * H));
}
const rows = MEANINGS.map((m, i) => {
  const g = GRAMMAR[m], hit = offsets[i] + GALLERY_HIT;
  const win = (a, b) => area.slice(Math.max(0, Math.round(a * FPS)), Math.round(b * FPS) + 1);
  const inside = Math.max(0, ...win(hit - g.lead, hit + g.settle + 0.2));
  const before = Math.max(0, ...win(offsets[i] + 0.8, hit - g.lead - 0.15));
  return { m, inside: +(inside * 100).toFixed(2), before: +(before * 100).toFixed(2), ok: inside >= SEEN && before < Math.max(SEEN, inside / 3) };
});
console.log('meaning   moved in window (% of frame)   moved before (%)');
for (const r of rows) console.log(`${r.ok ? '✓' : '✗'} ${r.m.padEnd(8)} ${String(r.inside).padStart(8)}   ${String(r.before).padStart(8)}`);
const bad = rows.filter((r) => !r.ok);
// contact sheet: each scene at hit + settle, so a person can see every move's end state at a glance
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `select='${MEANINGS.map((m, i) => `between(t\\,${(offsets[i] + GALLERY_HIT + GRAMMAR[m].settle).toFixed(2)}\\,${(offsets[i] + GALLERY_HIT + GRAMMAR[m].settle + 0.04).toFixed(2)})`).join('+')}',scale=480:-1,tile=4x4`, '-frames:v', '1', '-fps_mode', 'vfr', join(out, 'gallery.png')]);
console.log(`\n${rows.length - bad.length}/${rows.length} moves show on screen in their window · sheet ${join(out, 'gallery.png')}`);
process.exit(bad.length ? 1 : 0);
