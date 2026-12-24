// Palm Leaf: a song's words are cut into a palm leaf with a steel stylus as they are sung, the notes above them and
// their meaning below. A finished line moves up and stays. Without words the notes themselves are cut in.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, inOut, lerp, rnd, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, TAU, TE, across, around, glow, layer, note, perPart, useSong, wood, write, type Ctx } from './song-canvas.tsx';
import { DEMO_LESSON, partAt, rowAt, type Song } from './song-notes.ts';

const CUT = '"Tiro Telugu", "Ramabhadra", "Noto Sans Telugu", serif';
export const PALM_LEAF: Look = { id: 'palm-leaf', title: 'Palm Leaf', palette: { ground: '#2a140c', ground2: '#0f0503', ink: '#38170a', paper: '#ecca90', accent: '#c0200f', dim: '#8a4a1c' }, fonts: { display: CUT, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 260 } };

const LW = 1980, LH = 350;
const leaf = (seed: number) => layer(`leaf ${seed}`, LW, LH, (q) => {
  const p = new Path2D(); p.moveTo(14, 26);
  for (let x = 14; x <= 1966; x += 28) p.lineTo(x, 22 + rnd(x + seed) * 7 + Math.sin(x * 0.004 + seed) * 7);
  p.quadraticCurveTo(1978, 170, 1962, 318);
  for (let x = 1962; x >= 14; x -= 28) p.lineTo(x, 322 + rnd(x + seed + 5) * 7 + Math.sin(x * 0.004 + seed) * 7);
  p.quadraticCurveTo(2, 170, 14, 26);
  q.save(); q.shadowColor = 'rgba(0,0,0,.55)'; q.shadowBlur = 22; q.shadowOffsetY = 9; q.fillStyle = '#d9b071'; q.fill(p); q.restore();
  q.save(); q.clip(p); q.fillStyle = across(q, 0, 0, 0, LH, [[0, '#b98a4c'], [0.12, '#e2bf82'], [0.5, '#ecca90'], [0.88, '#d3a766'], [1, '#8f6430']]); q.fillRect(0, 0, LW, LH);
  for (let i = 0; i < 190; i++) { q.strokeStyle = `rgba(${rnd(i + seed) > 0.45 ? '110,66,22' : '255,238,196'},${0.05 + rnd(i + 1) * 0.15})`; q.lineWidth = 1 + rnd(i + 2) * 2.4; const y = rnd(i * 3 + seed) * LH; q.beginPath(); q.moveTo(0, y); for (let x = 0; x <= LW; x += 90) q.lineTo(x, y + Math.sin(x * 0.003 + i) * 4); q.stroke(); }
  for (let i = 0; i < 26; i++) { const x = rnd(i + seed * 3) * LW, y = rnd(i + 31 + seed) * LH, r = 6 + rnd(i + 7) * 46; q.fillStyle = around(q, x, y, 0, r, [[0, 'rgba(96,54,16,.22)'], [1, 'rgba(96,54,16,0)']]); q.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (const x of [0, LW]) { q.fillStyle = across(q, x, 0, x ? LW - 140 : 140, 0, [[0, 'rgba(60,28,6,.75)'], [1, 'rgba(60,28,6,0)']]); q.fillRect(x ? LW - 140 : 0, 0, 140, LH); }
  q.restore();
  q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(250, 175, 17, 0, TAU); q.fill();
  q.globalCompositeOperation = 'source-over'; q.strokeStyle = 'rgba(70,34,8,.7)'; q.lineWidth = 5; q.beginPath(); q.arc(250, 175, 20, 0, TAU); q.stroke();
});
const table = () => layer('leaf table', W, H, (q) => {
  wood(q, W, H, '#2a140c', '0,0,0', '190,100,50');
  q.fillStyle = around(q, 760, 420, 50, 1300, [[0, 'rgba(255,186,100,.34)'], [1, 'rgba(10,3,2,.75)']]); q.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { // marigolds in the corner
    const r = 38 + rnd(i + 9) * 22; q.save(); q.translate(40 + rnd(i + 2) * 300, 960 + rnd(i + 6) * 110); q.shadowColor = 'rgba(0,0,0,.5)'; q.shadowBlur = 14; q.shadowOffsetY = 6;
    for (let ring = 4; ring > 0; ring--) { q.fillStyle = ['#ffd24a', '#fbb224', '#f0921a', '#d9720f'][ring - 1]; q.beginPath(); for (let j = 0; j <= 40; j++) { const a = (j / 40) * TAU, k = ((r * ring) / 4) * (1 + 0.13 * Math.sin(((j * TAU) / 40) * 11 + ring)); q.lineTo(Math.cos(a) * k, Math.sin(a) * k); } q.fill(); q.shadowColor = 'transparent'; }
    q.restore();
  }
});
const stylus = (c: Ctx, x: number, y: number) => {
  c.save(); c.translate(x, y); c.rotate(0.62); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14; c.shadowOffsetX = 16; c.shadowOffsetY = 14;
  c.fillStyle = across(c, -9, 0, 9, 0, [[0, '#3c3a3a'], [0.45, '#d9d4cc'], [1, '#4a4644']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(7, -46); c.lineTo(9, -250); c.lineTo(-9, -250); c.lineTo(-7, -46); c.fill();
  c.fillStyle = across(c, -14, 0, 14, 0, [[0, '#7a4a12'], [0.5, '#ffe09a'], [1, '#7a4a12']]); c.beginPath(); c.roundRect(-13, -340, 26, 96, 10); c.fill(); c.beginPath(); c.arc(0, -352, 19, 0, TAU); c.fill(); c.restore();
};
/** Lines of the song: its parts, cut again where a line has more notes than a leaf holds. [first note, one past the last, when it comes in]. */
const linesOf = (song: Song): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (const [a, b] of song.parts?.length ? song.parts.map((p) => p.notes) : [[0, song.notes.length]]) for (let i = a; i < b;) { const [, e] = rowAt({ ...song, parts: [{ kind: 'line', te: '', en: '', from: 0, to: 0, notes: [i, b] }] }, -1, 10); out.push([i, e, song.notes[i].t]); i = e; }
  return out;
};

const CutInLeaf: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, letters } = useSong(given ?? DEMO_LESSON.words, at), lines = linesOf(song), k = sc.at(t), loud = sc.loud(t);
  // a line comes in just before its first note; how far the leaves have moved up by now
  let li = 0; for (let i = 1; i < lines.length; i++) if (t >= lines[i][2] - 0.95) li = i;
  const move = li ? inOut((t - lines[li][2] + 0.95) / 0.8) : 1, part = song.parts?.[partAt(song, t)], zoom = song.parts ? perPart(song, t, (i) => 1 + (i % 2) * 0.03) : 1;
  const row = (c: Ctx, i: number, place: number) => { // place 0: being cut; 1: the finished line above it; -1: still below
    if (place > 1.9 || place < -1) return;
    const y = place < 0 ? lerp(li ? 512 : 420, 1330, -place) : lerp(i ? 512 : 420, 186 - Math.max(0, place - 1) * 420, Math.min(1, place)), s = lerp(1, 0.86, clamp(place)), [a, b] = lines[i], n = b - a, gap = Math.min(192, 1560 / Math.max(1, n)), z = Math.min(1, gap / 172), x0 = (-(n - 1) / 2) * gap + (n > 8 ? 130 : 110);
    c.save(); c.translate(960, y); c.rotate(lerp(0.003, -0.012, clamp(place))); c.scale(s, s); c.drawImage(leaf(3 + 14 * (i % 2)), -LW / 2, -LH / 2);
    let pen: [number, number] | undefined;
    for (let j = 0; j < n; j++) {
      const m = song.notes[a + j], x = x0 + j * gap, p = clamp((t - m.t) / Math.min(m.d, 0.45)), live = a + j === k && t < m.t + m.d; if (p <= 0) continue;
      if (live) glow(c, x, 30, 140 + 40 * loud, '#ffb75a', 0.32);
      c.save(); c.beginPath(); c.rect(x - gap * 0.75, -170, gap * 1.5 * p, 340); c.clip();
      const ink = live ? '#7c1408' : '#38170a', small = live ? '#c0200f' : '#8a4a1c';
      if (m.w) {
        const te = letters !== 'en'; write(c, te ? m.w.te : m.w.en, x + 2, 47, 120 * z, 'rgba(255,240,205,.75)', te ? CUT : EN, 'center', gap * 1.02); write(c, te ? m.w.te : m.w.en, x, 44, 120 * z, ink, te ? CUT : EN, 'center', gap * 1.02);
        if (letters === 'both') write(c, m.w.en, x, 124, 40, live ? '#7c1408' : '#6b3a17', EN, 'center', gap * 0.9);
        note(c, m, x, -90, (live ? 56 : 48) * Math.max(0.8, z), small, letters);
      } else { note(c, m, x + 2, 55, 140 * z, 'rgba(255,240,205,.75)', letters); note(c, m, x, 52, 140 * z, ink, letters, { y: 120, size: 40, col: '#6b3a17' }); }
      c.restore();
      if (live) pen = p < 1 ? [x - gap * 0.42 + gap * 0.84 * p, 20 + Math.sin(p * 18) * 26] : [x + gap * 0.45, 40];
    }
    if (pen) stylus(c, ...pen); c.restore();
  };
  const first = part ? song.notes[part.notes[0]].t : 0, meaning = part?.meaning, a = clamp((t - first - 1.1) / 0.6);
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.save(); c.translate(760, 460); c.scale(zoom, zoom); c.translate(-760, -460); c.drawImage(table(), -40, -30, W + 80, H + 60);
      const under = (seed: number, x: number, y: number, r: number) => { c.save(); c.translate(960 + x, y); c.rotate(r); c.scale(0.98, 0.98); c.drawImage(leaf(seed), -LW / 2, -LH / 2); c.restore(); };
      const down = li > 1 ? 1 : li ? move : 0; under(29, -14, lerp(150, 60, down), -0.012); under(41, 16, lerp(690, 770, down), 0.01);
      for (let i = Math.max(0, li - 2); i <= li; i++) row(c, i, i === li ? move - 1 : li - i - 1 + move);
      const y = lerp(420, 512, down); c.strokeStyle = '#8e1f1a'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(218, -20); c.bezierCurveTo(232, 180, 206, 460, 222, y); c.stroke(); c.restore();
      if (meaning && a > 0) { c.globalAlpha = a; c.fillStyle = 'rgba(26,10,5,.72)'; c.beginPath(); c.roundRect(370, 858, 1030, 150, 26); c.fill(); write(c, 'MEANING', 410, 908, 30, '#ffc46a', EN, 'left'); write(c, meaning, 410, 970, 52, '#fff3dc', EN, 'left', 950); c.globalAlpha = 1; }
      else if (!meaning && song.title) write(c, letters === 'en' ? song.title.en : song.title.te, 410, 950, 66, '#ffd58a', letters === 'en' ? EN : TE, 'left', 950);
    }} /></AbsoluteFill>
  );
};

/** One long note: its word fills the leaf, and the voice cuts its own line under it. */
const OneWord: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, u, letters } = useSong(given ?? DEMO_LESSON.words, at), n = song.notes[Math.max(0, sc.at(t))], loud = sc.loud(t), age = t - n.t, p = clamp(age / Math.min(0.6, n.d * 0.5)), te = letters !== 'en';
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      const z = 1.62 + 0.05 * inOut(u / 4); c.drawImage(table(), 0, 0);
      c.save(); c.translate(960, 470); c.rotate(-0.012); c.scale(z, z * 1.5); c.drawImage(leaf(17), -LW / 2, -LH / 2); c.restore();
      if (age < 0) return;
      glow(c, 860, 420, 420 + 90 * loud, '#ffb75a', 0.34); c.save(); c.beginPath(); c.rect(420, 60, 880 * p, 860); c.clip();
      const k = 1 + 0.03 * loud, ink = '#7c1408';
      if (n.w) { write(c, te ? n.w.te : n.w.en, 864, 566, 380 * k, 'rgba(255,240,205,.75)', te ? CUT : EN); write(c, te ? n.w.te : n.w.en, 860, 560, 380 * k, ink, te ? CUT : EN); note(c, n, 860, 200, 90, '#c0200f', letters); }
      else { note(c, n, 864, 566, 380 * k, 'rgba(255,240,205,.75)', letters); note(c, n, 860, 560, 380 * k * (0.9 + 0.1 * back(age / 0.35)), ink, letters, { y: 200, size: 80, col: '#6b3a17' }); }
      c.restore();
      const end = Math.min(age, n.d), X = (x: number) => 420 + (x / n.d) * 880, Y = (x: number) => 700 - clamp(sc.pitch(n.t + x) - n.semi, -1.4, 1.4) * 30;
      for (const [w, col, dy] of [[9, 'rgba(255,240,205,.7)', 3], [7, '#7c1408', 0]] as const) { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); for (let x = 0; x <= end; x += 0.016) c.lineTo(X(x), Y(x) + dy); c.stroke(); }
      if (age < n.d) stylus(c, X(end), Y(end));
    }} /></AbsoluteFill>
  );
};

export const LEAF_LOOKS: Look[] = [PALM_LEAF];
export const LEAF_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'palm-leaf/cut-in-leaf': CutInLeaf,
  'palm-leaf/one-word': OneWord,
};
