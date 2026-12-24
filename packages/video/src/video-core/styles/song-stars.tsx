// Star Path: every semitone of the octave is a star in a night sky; only the raga's own stars burn, and the voice, a
// comet, joins them into the raga's shape. The singer stands on the right.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, inOut, lerp, rnd, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, TAU, TE, across, around, glow, layer, note, perPart, useSong, write, type Ctx } from './song-canvas.tsx';
import { DEMO_LESSON, ENGLISH, partAt, stepsOf, type Score, type Song, type SongPart, type Swara } from './song-notes.ts';

export const STAR_PATH: Look = { id: 'star-path', title: 'Star Path', palette: { ground: '#060a22', ground2: '#3a3a78', ink: '#eef3ff', paper: '#ffe3a8', accent: '#ffd27a', dim: '#a9c0ff' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 320 } };

const sky = () => layer('star sky', W, H, (q) => {
  q.fillStyle = across(q, 0, 0, 0, H, [[0, '#060a22'], [0.5, '#122052'], [0.82, '#3a3a78'], [1, '#7a5486']]); q.fillRect(0, 0, W, H);
  q.save(); q.translate(1000, 420); q.rotate(-0.62);
  for (let i = 0; i < 70; i++) { const x = (rnd(i) - 0.5) * 2400, y = (rnd(i + 9) - 0.5) * 230 * (0.5 + rnd(i + 4)), r = 90 + rnd(i + 2) * 190; q.fillStyle = around(q, x, y, 0, r, [[0, `rgba(${rnd(i + 5) > 0.5 ? '170,160,240' : '240,170,200'},.10)`], [1, 'rgba(150,150,240,0)']]); q.fillRect(x - r, y - r, 2 * r, 2 * r); }
  q.restore();
  for (let i = 0; i < 900; i++) { const s = rnd(i + 3); q.fillStyle = `rgba(${s > 0.8 ? '255,226,190' : '226,236,255'},${0.15 + rnd(i + 1) * 0.6})`; q.beginPath(); q.arc(rnd(i * 3 + 1) * W, rnd(i * 7 + 2) * 930, 0.7 + s * s * 1.9, 0, TAU); q.fill(); }
});
const land = () => layer('star land', W, H, (q) => {
  const hill = (b: number, a: number, f: number, col: string) => { q.fillStyle = col; q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 20) q.lineTo(x, b - a * Math.sin(x * f + b) - a * 0.4 * Math.sin(x * f * 2.7)); q.lineTo(W, H); q.fill(); };
  hill(960, 36, 0.0031, '#1d2150'); hill(1010, 30, 0.0042, '#0d1130'); q.fillStyle = '#0d1130';
  for (const [x, b, w] of [[620, 1000, 120], [700, 1005, 66]]) { for (let i = 0; i < 5; i++) { const k = w * (1 - i * 0.17); q.fillRect(x - k / 2, b - (i + 1) * w * 0.26, k, w * 0.27); } q.beginPath(); q.arc(x, b - 5 * w * 0.26, w * 0.13, Math.PI, 0); q.fill(); q.fillRect(x - 2, b - 5 * w * 0.26 - w * 0.24, 4, w * 0.14); }
  for (const [x, h] of [[1010, 130], [1060, 170], [1110, 140]]) { q.strokeStyle = '#0d1130'; q.lineWidth = 9; q.beginPath(); q.moveTo(x, 1010); q.quadraticCurveTo(x + 14, 1010 - h * 0.5, x + 6, 1010 - h); q.stroke(); for (let f = 0; f < 9; f++) { const a = Math.PI + (f * Math.PI) / 8; q.lineWidth = 5; q.beginPath(); q.moveTo(x + 6, 1010 - h); q.quadraticCurveTo(x + 6 + Math.cos(a) * 40, 1010 - h + Math.sin(a) * 40 - 10, x + 6 + Math.cos(a) * 68, 1010 - h + Math.sin(a) * 28 + 22); q.stroke(); } }
});
/** Where a pitch hangs: one octave fills the sky, a wider song squeezes it. A singer on the right keeps that side free. */
const mapOf = (sc: Score, beside?: boolean) => { const lo = Math.min(0, sc.lo), hi = Math.max(12, sc.hi), wide = beside ? 1030 : 1330; return { lo, hi, at: (semi: number): [number, number] => { const u = (semi - lo) / (hi - lo); return [250 + u * wide + Math.sin(u * 5) * 28, 820 - u * 600 + Math.sin(u * TAU) * 60]; } }; };
const spark = (c: Ctx, x: number, y: number, r: number, turn: number, col: string) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = col; c.beginPath(); for (let j = 0; j < 8; j++) { const q = (j / 8) * TAU - Math.PI / 2, k = j % 2 ? r * 0.2 : r; c.lineTo(Math.cos(q) * k, Math.sin(q) * k); } c.fill(); c.restore(); };
const twinkle = (c: Ctx, t: number) => { for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${(0.5 + 0.5 * Math.sin(t * (1 + rnd(i) * 2) + i * 9)) * 0.7})`; c.beginPath(); c.arc(rnd(i + 11) * W, rnd(i + 17) * 820, 2.4, 0, TAU); c.fill(); } };
/** "Five notes. No Ma, no Ni.": what makes this raga itself. */
const inWords = (song: Song): string => {
  const used = new Set(song.notes.map((n) => n.n)), gone = (['S', 'R', 'G', 'M', 'P', 'D', 'N'] as Swara[]).filter((s) => !used.has(s)), count = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'All seven'][used.size];
  return `${count} notes${gone.length && gone.length < 4 ? `. ${gone.map((s, i) => `${i ? 'no' : 'No'} ${ENGLISH[s]}`).join(', ')}.` : ''}`;
};
const under = (song: Song, part?: SongPart) => (part?.kind === 'up' ? inWords(song) : part?.en ?? '');

const RagaShape: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, letters } = useSong(given ?? { ...DEMO_LESSON.raga, beside: true }, at), map = mapOf(sc, song.beside), loud = sc.loud(t), k = sc.at(t), n = sc.notes[k], live = n && t < n.t + n.d, part = song.parts?.[partAt(song, t)];
  const zoom = song.parts ? perPart(song, t, (i) => [1, 1.02, 1.05][Math.min(i, 2)], 1.4) : 1, steps = stepsOf(sc.notes), since = steps.map((s) => sc.notes.find((x) => x.semi === s.semi)!.t);
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.save(); c.translate(700, 540); c.scale(zoom, zoom); c.translate(-700, -540); c.drawImage(sky(), 0, 0); twinkle(c, t); c.lineCap = 'round';
      steps.slice(1).forEach((s, i) => { // two stars join when both have been sung
        const p = inOut((t - Math.max(since[i], since[i + 1]) + 0.02) / 0.28); if (p <= 0) return; const [a, b] = since[i] <= since[i + 1] ? [map.at(steps[i].semi), map.at(s.semi)] : [map.at(s.semi), map.at(steps[i].semi)];
        for (const [w, col] of [[16, 'rgba(140,170,255,.18)'], [5, 'rgba(214,226,255,.9)']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(lerp(a[0], b[0], p), lerp(a[1], b[1], p)); c.stroke(); }
      });
      for (let p = map.lo; p <= map.hi; p++) {
        const [x, y] = map.at(p), i = steps.findIndex((s) => s.semi === p);
        if (i < 0) { c.globalAlpha = 0.8; c.strokeStyle = 'rgba(190,200,240,.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.stroke(); c.globalAlpha = 1; continue; }
        const s = steps[i], lit = t >= since[i], now = !!live && n.semi === p, pop = now ? back((t - n.t) / 0.28) : 0;
        glow(c, x, y, now ? 170 + 90 * loud : lit ? 90 : 40, now ? '#ffd27a' : '#a9c0ff', now ? 0.95 : 0.7); spark(c, x, y, now ? 58 + 20 * loud : lit ? 32 : 14, now ? (t - n.t) * 0.5 : 0, now ? '#fff8df' : lit ? '#eef3ff' : 'rgba(220,228,255,.7)');
        if (lit) { note(c, s, x - 92 - pop * 22, y - 34 - pop * 10, 86 + pop * 54, now ? '#ffffff' : '#ffe3a8', letters); if (letters === 'both') write(c, ENGLISH[s.n], x + 72 + pop * 14, y + 62 + pop * 22, now ? 54 : 42, now ? '#ffd98f' : 'rgba(214,224,255,.9)'); }
      }
      if (live) { // the voice itself
        const at = (x: number) => map.at(clamp(sc.pitch(x), map.lo - 0.4, map.hi + 0.3)); c.fillStyle = '#ffdf9c';
        for (let i = 1; i < 22; i++) { const x = t - i * 0.022; if (x < sc.notes[0].t) break; c.globalAlpha = (1 - i / 22) * 0.5; c.beginPath(); c.arc(...at(x), 13 * (1 - i / 24), 0, TAU); c.fill(); }
        c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(...at(t), 11 + 5 * loud, 0, TAU); c.fill();
      }
      c.restore(); c.drawImage(land(), 0, 0); if (song.beside) glow(c, 1580, 560, 560, '#5a6cd0', 0.28);
      if (song.title) { const te = letters !== 'en'; write(c, te ? song.title.te : song.title.en, 90, 150, 104, '#fff2cf', te ? TE : EN, 'left', 1000); write(c, under(song, part) || (te ? song.title.en : ''), 94, 214, 46, '#cfdcff', EN, 'left', 1000); }
    }} /></AbsoluteFill>
  );
};

/** One long note: its star fills the sky and its light grows with the voice. */
const OneStar: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, u, letters } = useSong(given ?? { ...DEMO_LESSON.raga, beside: true }, at), n = sc.notes[Math.max(0, sc.at(t))], age = t - n.t, loud = sc.loud(t), X = song.beside ? 700 : W / 2, Y = 430;
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      const z = 1.06 + 0.04 * inOut(u / 4); c.save(); c.translate(X, Y); c.scale(z, z); c.translate(-X, -Y); c.drawImage(sky(), 0, 0); twinkle(c, t); c.restore();
      if (age >= 0) {
        const open = back(age / 0.4); glow(c, X, Y, (330 + 170 * loud) * open, '#ffd27a', 0.7);
        for (let i = 0; i < 3; i++) { const q = ((age * 0.45 + i / 3) % 1), a = age < n.d ? (1 - q) * 0.5 * clamp(age * 2) : 0; c.strokeStyle = `rgba(255,226,160,${a})`; c.lineWidth = 5; c.beginPath(); c.arc(X, Y, 180 + q * 420, 0, TAU); c.stroke(); }
        spark(c, X, Y, (330 + 60 * loud) * open, age * 0.12, 'rgba(255,240,200,.55)'); spark(c, X, Y, (230 + 40 * loud) * open, Math.PI / 4 - age * 0.12, 'rgba(255,226,150,.35)');
        c.fillStyle = around(c, X, Y, 0, 250, [[0, 'rgba(10,14,44,.82)'], [0.6, 'rgba(10,14,44,.5)'], [1, 'rgba(10,14,44,0)']]); c.fillRect(X - 250, Y - 250, 500, 500);
        note(c, n, X, Y + 88, 270 * (0.8 + 0.2 * open) * (1 + 0.04 * loud), '#ffffff', letters, { y: Y + 176, size: 72, col: '#ffe3a8' });
      }
      c.drawImage(land(), 0, 0);
    }} /></AbsoluteFill>
  );
};

export const STAR_LOOKS: Look[] = [STAR_PATH];
export const STAR_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'star-path/raga-shape': RagaShape,
  'star-path/one-star': OneStar,
};
