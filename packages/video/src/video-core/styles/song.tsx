// Song styles: a voice's own notes as the picture, for music lessons and songs. Dusk River writes the sung pitch as a
// line of light over a temple tank; Muggu draws a rice-flour floor drawing, one petal for each note. The scenery is a
// canvas (painted once, then moved), the letters are text. Every scene draws from the song's clock (song-notes.ts).
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { W, H, clamp, inOut, back, lerp, rnd, useT, type Look, type SceneProps } from './shared.tsx';
import { DEMO_SONG, ENGLISH, TELUGU, notesIn, petals, scoreOf, type Score, type Song, type SongNote } from './song-notes.ts';

const TE = '"Ramabhadra", "Noto Sans Telugu", sans-serif', EN = '"Tiro Telugu", "Noto Serif", serif';
const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

export const DUSK_RIVER: Look = { id: 'dusk-river', title: 'Dusk River', palette: { ground: '#171038', ground2: '#b23f5c', ink: '#fffaf0', paper: '#ffc078', accent: '#ffb040', dim: '#3a1846' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 430 } };
export const MUGGU: Look = { id: 'muggu', title: 'Muggu', palette: { ground: '#7d3220', ground2: '#3a0f0a', ink: '#fff7e6', paper: '#f2b632', accent: '#ffd890', dim: '#ffe0a6' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'out', maxSpeed: 300 } };

// ---------------------------------------------------------------- canvas plumbing
const Canvas: React.FC<{ draw: (c: Ctx) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); draw(c); } });
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
};
const layers = new Map<string, HTMLCanvasElement>();
/** A picture painted once and kept. */
const layer = (key: string, w: number, h: number, paint: (c: Ctx) => void) => {
  let cv = layers.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d')!); layers.set(key, cv); }
  return cv;
};
const glow = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => {
  const s = layer(`glow ${col}`, 256, 256, (q) => { const k = q.createRadialGradient(128, 128, 0, 128, 128, 128); k.addColorStop(0, col); k.addColorStop(0.25, `${col}99`); k.addColorStop(1, `${col}00`); q.fillStyle = k; q.fillRect(0, 0, 256, 256); });
  c.save(); c.globalAlpha *= clamp(a); c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - r, y - r, 2 * r, 2 * r); c.restore();
};
/** A small clay lamp; `s` 1 = 120 px wide. */
const lamp = (c: Ctx, x: number, y: number, s: number, flicker: number) => {
  const oval = (dx: number, dy: number, rx: number, ry: number, col: string) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, TAU); c.fill(); };
  glow(c, x, y - 30 * s, 210 * s * flicker, '#ffa336', 0.75);
  oval(0, 3, 60, 24, '#4d1c10'); oval(0, 0, 54, 18, '#b0552f'); oval(0, 0, 38, 10, '#e8a33a'); oval(0, -24, 11, 27 * flicker, '#ffd560'); oval(0, -17, 6, 14 * flicker, '#fffbe0');
};

/** The song on this scene's clock: `t` in song seconds, `u` in scene seconds. */
const useSong = (song: Song = DEMO_SONG, at?: number) => {
  const { durationInFrames, fps } = useVideoConfig(), u = useT(at), from = song.from ?? 0;
  const score = useMemo(() => scoreOf(song), [song]);
  return { song, score, u, t: from + u, from, to: from + (song.length ?? durationInFrames / fps), letters: song.letters ?? 'both' };
};

/** A note's letter: Telugu, English or both, with the dot that marks a higher or lower octave. `y` is the baseline. */
const Letter: React.FC<{ note: SongNote; x: number; y: number; size: number; letters: 'te' | 'en' | 'both'; fill: string; op?: number; small?: { y: number; size: number; fill: string } }> = ({ note, x, y, size, letters, fill, op = 1, small }) => {
  if (op <= 0.01 || size < 1) return null;
  const big = letters === 'en' ? ENGLISH[note.n] : TELUGU[note.n], k = letters === 'en' ? 0.86 : 1;
  const dots = Array.from({ length: Math.min(2, Math.abs(note.oct)) }, (_, i) => (i - (Math.abs(note.oct) - 1) / 2) * size * 0.2);
  return (
    <g opacity={op}>
      <text x={x} y={y} textAnchor="middle" fontFamily={letters === 'en' ? EN : TE} fontSize={size * k} fill={fill}>{big}</text>
      {dots.map((dx) => <circle key={dx} cx={x + dx} cy={note.oct > 0 ? y - size * 0.82 : y + size * 0.2} r={size * 0.06} fill={fill} />)}
      {letters === 'both' && small && <text x={x} y={small.y} textAnchor="middle" fontFamily={EN} fontSize={small.size} fill={small.fill}>{ENGLISH[note.n]}</text>}
    </g>
  );
};
const Letters: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>{children}</svg>;

// ---------------------------------------------------------------- Dusk River
const HZ = 770; // the waterline
const tower = (q: Ctx, x: number, w: number, h: number, col: string) => {
  let y = HZ, ww = w;
  for (let i = 0; i < 7; i++) {
    const hh = h * (0.2 - 0.016 * i), doors = 6 - (i >> 1);
    q.fillStyle = col;
    q.beginPath(); q.moveTo(x - ww / 2, y); q.lineTo(x - ww * 0.44, y - hh); q.lineTo(x + ww * 0.44, y - hh); q.lineTo(x + ww / 2, y); q.fill();
    q.fillRect(x - ww / 2 - 7, y - hh * 0.12, ww + 14, hh * 0.12);
    for (let j = 0; j < 8 - i; j++) { const xx = x - ww * 0.42 + j * ((ww * 0.84) / (7 - i || 1)); q.beginPath(); q.arc(xx, y - hh * 1.02, ww * 0.032, Math.PI, 0); q.fill(); q.fillRect(xx - 1.5, y - hh * 1.02 - ww * 0.055, 3, ww * 0.055); }
    q.fillStyle = 'rgba(255,170,110,.20)'; q.fillRect(x - ww / 2 - 7, y - hh * 0.12, ww + 14, 4);
    const door = (xx: number, r: number, top: number, tall: number, fill: string) => { q.fillStyle = fill; q.beginPath(); q.arc(xx, y - hh * top, r, Math.PI, 0); q.rect(xx - r, y - hh * top, r * 2, hh * tall); q.fill(); };
    for (let j = 0; j < doors; j++) door(x - ww * 0.36 + j * ((ww * 0.72) / (doors - 1)), ww * 0.036, 0.58, 0.3, 'rgba(255,180,120,.16)');
    door(x, ww * 0.04, 0.52, 0.32, 'rgba(255,196,120,.85)');
    y -= hh; ww *= 0.84;
  }
  q.fillStyle = col; q.beginPath(); q.ellipse(x, y, ww * 0.5, h * 0.055, 0, Math.PI, 0); q.fill();
  for (let j = -2; j < 3; j++) { q.fillRect(x + j * ww * 0.19 - 2, y - h * 0.1, 4, h * 0.06); q.beginPath(); q.arc(x + j * ww * 0.19, y - h * 0.062, 6, 0, TAU); q.fill(); }
};
const palm = (q: Ctx, x: number, h: number, lean: number) => {
  q.strokeStyle = '#2c123c'; q.lineWidth = 11; q.beginPath(); q.moveTo(x, HZ); q.quadraticCurveTo(x + 22, HZ - h * 0.5, x + lean, HZ - h); q.stroke();
  q.lineWidth = 7;
  for (let f = 0; f < 9; f++) { const a = Math.PI + (f * Math.PI) / 8, X = x + lean, Y = HZ - h; q.beginPath(); q.moveTo(X, Y); q.quadraticCurveTo(X + Math.cos(a) * 70, Y + Math.sin(a) * 70 - 24, X + Math.cos(a) * 118, Y + Math.sin(a) * 52 + 36); q.stroke(); }
};
const duskSky = () => layer('dusk sky', W, HZ, (q) => {
  const k = q.createLinearGradient(0, 0, 0, HZ);
  ([[0, '#171038'], [0.38, '#4b1f5c'], [0.68, '#b23f5c'], [0.88, '#ef8354'], [1, '#ffc078']] as const).forEach(([a, c]) => k.addColorStop(a, c));
  q.fillStyle = k; q.fillRect(0, 0, W, HZ);
  for (let i = 0; i < 110; i++) { q.fillStyle = `rgba(255,240,220,${rnd(i) * 0.7})`; q.fillRect(rnd(i + 9) * W, rnd(i + 77) * 330, 2.5, 2.5); }
  const s = q.createRadialGradient(560, HZ - 70, 0, 560, HZ - 70, 520); s.addColorStop(0, 'rgba(255,236,180,.95)'); s.addColorStop(0.2, 'rgba(255,214,140,.6)'); s.addColorStop(1, 'rgba(255,170,90,0)');
  q.fillStyle = s; q.fillRect(0, 0, W, HZ); q.fillStyle = '#fff0c4'; q.beginPath(); q.arc(560, HZ - 70, 92, 0, TAU); q.fill();
  for (let i = 0; i < 9; i++) { q.fillStyle = `rgba(255,205,160,${0.05 + rnd(i) * 0.08})`; q.beginPath(); q.ellipse(rnd(i + 3) * W, 380 + rnd(i + 5) * 260, 240 + rnd(i) * 260, 9 + rnd(i + 1) * 14, 0, 0, TAU); q.fill(); }
  q.fillStyle = '#8d3a5e'; q.beginPath(); q.moveTo(0, HZ); for (let x = 0; x <= W; x += 40) q.lineTo(x, HZ - 60 - 40 * Math.sin(x * 0.004 + 1) - 22 * Math.sin(x * 0.011)); q.lineTo(W, HZ); q.fill();
  tower(q, 1010, 170, 300, '#6a2a55'); tower(q, 250, 300, 560, '#3a1846'); q.fillStyle = '#3a1846'; q.fillRect(0, HZ - 60, 520, 60);
  for (let p = 0; p < 4; p++) palm(q, 1590 + p * 96, 330 + rnd(p) * 140, 8 + p * 6);
  q.fillStyle = '#2c123c'; q.fillRect(1500, HZ - 22, 420, 22);
});
/** The sky mirrored in the tank, drawn from just above the waterline and dimmed towards the viewer. */
const duskWater = () => layer('dusk water', W, H - HZ, (q) => {
  const h = H - HZ, sky = duskSky();
  q.save(); q.scale(1, -1); q.drawImage(sky, 0, HZ - h * 1.6, W, h * 1.6, 0, -h, W, h); q.restore();
  q.globalCompositeOperation = 'multiply'; q.fillStyle = '#ffb98a'; q.fillRect(0, 0, W, h);
  q.globalCompositeOperation = 'source-over'; const k = q.createLinearGradient(0, 0, 0, h); k.addColorStop(0, 'rgba(60,20,70,.2)'); k.addColorStop(1, 'rgba(18,10,42,.94)'); q.fillStyle = k; q.fillRect(0, 0, W, h);
});
/** The place: sky, rippling water (it shakes with the voice) and floating lamps. */
const river = (c: Ctx, t: number, loud: number) => {
  c.drawImage(duskSky(), 0, 0);
  const water = duskWater();
  for (let i = 0; i < 31; i++) { const y = i * 10, dx = Math.sin(t * 2.2 + i * 0.8) * (2 + i * 0.42) * (1 + loud * 1.6); c.drawImage(water, 0, y, W, 10, dx - 12, HZ + y, W + 24, 10.5); }
  for (let i = 0; i < 13; i++) {
    const y = 850 + rnd(i) * 190, s = 0.5 + (y - 840) / 210, x = ((rnd(i + 40) * W + t * 9 * s) % (W + 100)) - 50, f = 0.75 + 0.25 * Math.sin(t * 9 + i * 4);
    glow(c, x, y - 12 * s, (70 + 60 * loud) * s, '#ffb040', 0.75 * f);
    c.fillStyle = '#7a3322'; c.beginPath(); c.ellipse(x, y, 22 * s, 8 * s, 0, 0, Math.PI); c.fill();
    c.fillStyle = '#fff1b8'; c.beginPath(); c.ellipse(x, y - 11 * s, 4.5 * s, 11 * s * f, 0, 0, TAU); c.fill();
  }
};
/** Where a pitch and a moment sit: the line runs right to left past x = 930, faster when the notes are quick. */
const stave = (sc: Score) => {
  const short = [...sc.notes.map((n) => n.d)].sort((a, b) => a - b)[Math.floor(sc.notes.length * 0.2)] ?? 0.5;
  const speed = clamp(125 / Math.max(short, 0.1), 250, 430), step = Math.min(33, 440 / Math.max(1, sc.hi - sc.lo));
  return { now: 930, speed, x: (at: number, t: number) => 930 + (at - t) * speed, y: (semi: number) => 700 - (semi - sc.lo) * step };
};

const RiverLine: React.FC<SceneProps> = ({ song: given, at }) => {
  const { score: sc, t, letters } = useSong(given, at), s = useMemo(() => stave(sc), [sc]);
  const k = sc.at(t), loud = sc.loud(t), first = sc.notes[0]?.t ?? 0;
  const path = (c: Ctx, a: number, b: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = a; x <= b; x += 0.016) c.lineTo(s.x(x, t), s.y(sc.pitch(x))); c.stroke(); };
  return (
    <AbsoluteFill>
      <Canvas draw={(c) => {
        river(c, t, loud);
        c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([4, 14]); c.lineWidth = 2; c.strokeStyle = 'rgba(255,235,210,.16)';
        for (const semi of [-12, -5, 0, 7, 12, 19]) if (semi >= sc.lo - 0.5 && semi <= sc.hi + 0.5) { c.beginPath(); c.moveTo(0, s.y(semi)); c.lineTo(W, s.y(semi)); c.stroke(); }
        c.setLineDash([]);
        const a = Math.max(first + 0.05, t - 4.2), b = Math.min(t, sc.end);
        if (b > a) { path(c, a, b, 34, 'rgba(255,170,70,.16)'); path(c, a, b, 18, 'rgba(255,196,96,.35)'); path(c, a, b, 7, '#fff3cf'); }
        c.fillStyle = 'rgba(255,240,215,.4)';
        for (let x = Math.max(t, first + 0.05); x < Math.min(t + 4, sc.end); x += 0.07) { c.beginPath(); c.arc(s.x(x, t), s.y(sc.pitch(x)), 2.6, 0, TAU); c.fill(); }
        const n = sc.notes[k];
        if (n && t < n.t + n.d) glow(c, s.x(n.t + Math.min(n.d, 0.62) / 2, t), s.y(n.semi) - 107, 170, '#ff9a3c', 0.38 + 0.2 * loud);
        if (t > first && t < sc.end) { const y = s.y(sc.pitch(t)); glow(c, s.now, y, 50 + 70 * loud, '#ffd27a', 0.9); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.now, y, 13 + 6 * loud, 0, TAU); c.fill(); }
      }} />
      <Letters>
        {sc.notes.map((n, i) => {
          const x = s.x(n.t + Math.min(n.d, 0.62) / 2, t);
          if (x < -150 || x > W + 150) return null;
          // quick notes sit close together: their letters shrink so that they do not touch
          const room = Math.min(1, (n.d * s.speed) / 118), now = i === k && t < n.t + n.d, past = t >= n.t, y = s.y(n.semi) - 62;
          const size = now ? lerp(96, 176, back((t - n.t) / 0.3)) * lerp(0.75, 1, room) : (past ? 112 : 92) * room;
          return <Letter key={i} note={n} x={x} y={y} size={size} letters={letters} fill={now ? '#fffaf0' : past ? 'rgba(255,238,205,.92)' : 'rgba(255,238,215,.42)'}
            small={{ y: s.y(n.semi) + 62, size: (now ? 46 : past ? 40 : 40) * Math.max(0.8, room), fill: now ? '#ffffff' : past ? '#ffe2ae' : 'rgba(255,226,180,.45)' }} />;
        })}
      </Letters>
    </AbsoluteFill>
  );
};

/** The note a held scene shows: the one being sung, and before that the longest one it is about to hear. */
const heldNow = (sc: Score, t: number, from: number, to: number) => { const here = notesIn(sc.notes, from, to), now = sc.notes[sc.at(t)]; return now && here.includes(now) ? now : here.reduce<SongNote | undefined>((a, n) => (!a || n.d > a.d ? n : a), undefined); };

const HeldNote: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, u, from, to, letters } = useSong(given, at), loud = sc.loud(t);
  const now = heldNow(sc, t, from, to), X = song.beside ? 700 : W / 2;
  if (!now) return <AbsoluteFill><Canvas draw={(c) => river(c, t, 0)} /></AbsoluteFill>;
  const age = t - now.t, live = age >= 0 && age < now.d, pop = age < 0 ? 0.001 : back(age / 0.35), size = 470 * (0.75 + 0.25 * pop) * (1 + 0.05 * loud);
  return (
    <AbsoluteFill>
      <Canvas draw={(c) => {
        const z = 1.08 + 0.02 * inOut(u / 4);
        c.save(); c.translate(W / 2, HZ); c.scale(z, z); c.translate(-W / 2, -HZ); river(c, t, loud); c.restore();
        // the note lands on the water: rings spread for as long as it is held
        c.save(); c.beginPath(); c.rect(0, HZ + 6, W, H); c.clip();
        for (let i = 0; live && i * 0.55 < age; i++) { const q = (age - i * 0.55) / 2.6; if (q > 1) continue; c.strokeStyle = `rgba(255,226,170,${(1 - q) * 0.75 * clamp(0.35 + loud)})`; c.lineWidth = 7 * (1 - q) + 1.5; c.beginPath(); c.ellipse(X, 905, 60 + q * 900, 14 + q * 190, 0, 0, TAU); c.stroke(); }
        c.restore();
        if (live) { glow(c, X, 430, 380 + 140 * loud, '#ff9a3c', 0.3); glow(c, X, 905, 150 + 130 * loud, '#ffd27a', 0.8); }
        // the voice itself, under the letter: it grows as long as the note is held and shakes as the voice does
        c.lineCap = 'round'; c.lineJoin = 'round';
        const line = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = now.t; x <= Math.min(t, now.t + now.d); x += 0.016) c.lineTo(X + ((x - now.t) / now.d - 0.5) * 1000, 712 - clamp(sc.pitch(x) - now.semi, -1.4, 1.4) * 34); c.stroke(); };
        if (age > 0.05) { line(26, 'rgba(255,170,70,.18)'); line(14, 'rgba(255,196,96,.35)'); line(6, '#fff3cf'); }
      }} />
      <Letters>{age >= 0 && <Letter note={now} x={X} y={560} size={size} letters={letters} fill="#fffaf0" op={clamp(age / 0.1)} small={{ y: 648, size: 84, fill: '#ffffff' }} />}</Letters>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Muggu
const CY = 540;
const earth = () => layer('muggu earth', W, H, (q) => {
  q.fillStyle = '#7d3220'; q.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { q.fillStyle = rnd(i) > 0.5 ? `rgba(255,190,140,${rnd(i + 1) * 0.1})` : `rgba(40,8,4,${rnd(i + 2) * 0.16})`; const r = 1 + rnd(i + 3) * 6; q.beginPath(); q.ellipse(rnd(i + 4) * W, rnd(i + 5) * H, r * 2.2, r, rnd(i + 6) * 3, 0, TAU); q.fill(); }
  q.strokeStyle = 'rgba(50,12,6,.14)'; q.lineWidth = 2;
  for (let i = 0; i < 40; i++) { let x = rnd(i) * W, y = rnd(i + 50) * H; q.beginPath(); q.moveTo(x, y); for (let j = 0; j < 5; j++) q.lineTo((x += rnd(i * 7 + j) * 70 - 20), (y += rnd(i * 9 + j) * 50 - 25)); q.stroke(); }
  const k = q.createRadialGradient(W / 2, CY, 100, W / 2, CY, 1050); k.addColorStop(0, 'rgba(255,190,110,.30)'); k.addColorStop(1, 'rgba(25,4,6,.72)'); q.fillStyle = k; q.fillRect(0, 0, W, H);
});
/** Rice flour falls in grains: a mask that breaks every line a little. */
const grains = () => layer('muggu grains', W, H, (q) => { const d = q.createImageData(W, H); for (let i = 0; i < W * H; i++) d.data[i * 4 + 3] = rnd(i) > 0.22 ? 255 : 60 + rnd(i + 1) * 90; q.putImageData(d, 0, 0); });
const COLOURS = ['#f2b632', '#e2553f', '#2f9e8f', '#f08bb0'];
/** Draws in rice flour: everything `paint` lays down gets the grain and a small shadow on the earth. */
const flour = (c: Ctx, paint: (q: Ctx) => void) => {
  const cv = layer('muggu flour', W, H, () => {}), q = cv.getContext('2d')!;
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H);
  q.save(); q.lineCap = 'round'; q.lineJoin = 'round'; q.strokeStyle = '#fff7e6'; paint(q); q.restore();
  q.globalCompositeOperation = 'destination-in'; q.drawImage(grains(), 0, 0);
  c.save(); c.globalAlpha = 0.35; c.filter = 'brightness(0)'; c.drawImage(cv, 4, 6); c.restore(); c.drawImage(cv, 0, 0);
};
/** The grid of dots a muggu starts from. */
const dots = (q: Ctx, u: number, to: number) => { for (let r = 2; r * 108 + 20 < to; r++) for (let i = 0; i < 8 * r; i++) { const a = (i / (8 * r)) * TAU - Math.PI / 2, R = 108 * r + 20; q.fillStyle = `rgba(255,248,232,${0.7 * clamp(u * 3 - r * 0.2 - i * 0.008)})`; q.beginPath(); q.arc(Math.cos(a) * R, Math.sin(a) * R, 5.5, 0, TAU); q.fill(); } };
/** One petal pointing up from R0 to R1, drawn as far as `p`; returns where the hand is. */
const petal = (q: Ctx, R0: number, R1: number, w: number, p: number, fill: string, filled: number): [number, number] => {
  const at = (i: number): [number, number] => { const a = (i / 60) * TAU; return [Math.sin(a) * w * (1 - 0.35 * Math.cos(a)), -((R0 + R1) / 2 - (Math.cos(a) * (R1 - R0)) / 2)]; };
  if (filled > 0) { q.fillStyle = fill; q.globalAlpha = filled; q.beginPath(); for (let i = 0; i <= 60; i++) q.lineTo(...at(i)); q.fill(); q.globalAlpha = 1; }
  const n = Math.floor(clamp(p) * 60);
  q.beginPath(); for (let i = 0; i <= n; i++) q.lineTo(...at(i)); q.stroke();
  return at(n);
};
const lamps = (c: Ctx, t: number, loud: number) => { for (const [x, y, s] of [[150, 960, 1.5], [1770, 960, 1.5], [120, 140, 1.1], [1800, 140, 1.1]]) lamp(c, x, y, s, 0.85 + 0.15 * Math.sin(t * 11 + x) + loud * 0.25); };
const polar = (a: number, r: number): [number, number] => [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r];

const Petals: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, u, from, to, letters } = useSong(given, at), loud = sc.loud(t), CX = song.beside ? 640 : W / 2;
  const notes = useMemo(() => notesIn(sc.notes, from, to), [sc, from, to]), seat = useMemo(() => petals(notes.length), [notes]);
  const rings = (seat.at(-1)?.ring ?? 0) + 1, last = notes.at(-1), out = rings === 1 ? 400 : 480;
  // ring r runs from R0 to R1; one ring is wide and calm, more are thinner
  const span = (out - 150) / rings, R = (r: number): [number, number] => [150 + r * span * 0.92, 150 + (r + 1) * span];
  const zoom = lerp(1.18, 1, inOut(u / Math.max(2, to - from - 1)));
  const place = notes.map((n, i) => { const s = seat[i], a = ((s.k + (s.ring % 2) * 0.5) / s.of) * TAU, [r0, r1] = R(s.ring); return { n, i, a, r0, r1, w: Math.min(72, (Math.PI * (r0 + r1) * 0.5 * 0.86) / Math.max(6, s.of)), colour: COLOURS[(i + s.ring) % 4] }; });
  const k = notes.reduce((a, n, i) => (n.t <= t ? i : a), -1), now = notes[k];
  return (
    <AbsoluteFill>
      <Canvas draw={(c) => {
        c.drawImage(earth(), 0, 0);
        let hand: [number, number] | undefined;
        flour(c, (q) => {
          q.translate(CX, CY); q.scale(zoom, zoom); dots(q, u + 0.4, 520);
          for (const { n, i, a, r0, r1, w, colour } of place) {
            if (t < n.t) continue;
            const p = inOut(((t - n.t) / n.d) * 1.05);
            q.save(); q.rotate(a); q.lineWidth = rings > 2 ? 6 : 9;
            const [x, y] = petal(q, r0, r1, w, p, colour, 0.76 * clamp((t - n.t - n.d * 0.7) / 0.4));
            if (i === k && p < 1) hand = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
            q.restore();
          }
          // the last note of the phrase closes the border
          const done = last ? clamp((t - last.t) / last.d) : 0;
          q.lineWidth = 7; for (let i = 0; i < 32 && i / 32 < done; i++) { const a = (i / 32) * TAU - Math.PI / 2; q.beginPath(); q.arc(Math.cos(a) * (out + 18), Math.sin(a) * (out + 18), 34, a - 1.45, a + 1.45); q.stroke(); }
        });
        c.save(); c.translate(CX, CY); c.scale(zoom, zoom); if (now) glow(c, 0, 0, 190 + 120 * loud, '#ff9a3c', 0.55); if (hand) glow(c, hand[0], hand[1], 60 + 50 * loud, '#ffd890', 1); c.restore();
        lamps(c, t, loud);
      }} />
      <Letters>
        <g transform={`translate(${CX} ${CY}) scale(${zoom})`}>
          {place.map(({ n, i, a, r0, r1, w }) => { if (t < n.t) return null; const [x, y] = polar(a, r0 + (r1 - r0) * 0.56), size = Math.min(80, w * 1.15) * back((t - n.t) / 0.35) * (i === k ? 1.15 : 1); return <Letter key={i} note={n} x={x} y={y + size * 0.32} size={size} letters={letters === 'both' ? 'te' : letters} fill="#fffaf0" />; })}
          {now && <Letter note={now} x={0} y={letters === 'both' ? 42 : 58} size={165 * (0.8 + 0.2 * back((t - now.t) / 0.28)) * (1 + 0.05 * loud)} letters={letters} fill="#ffffff" small={{ y: 104, size: 46, fill: '#ffe0a6' }} />}
        </g>
      </Letters>
    </AbsoluteFill>
  );
};

const Bloom: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, u, from, to, letters } = useSong(given, at), loud = sc.loud(t), CX = song.beside ? 640 : W / 2;
  const now = heldNow(sc, t, from, to);
  if (!now) return <AbsoluteFill><Canvas draw={(c) => c.drawImage(earth(), 0, 0)} /></AbsoluteFill>;
  // the held note opens ring after ring for as long as it lasts
  const age = t - now.t, held = clamp(age / now.d), open = held * 3, breath = 1 + 0.025 * loud;
  return (
    <AbsoluteFill>
      <Canvas draw={(c) => {
        c.drawImage(earth(), 0, 0);
        flour(c, (q) => {
          q.translate(CX, CY); q.scale(breath, breath); dots(q, u + 1, 540); q.lineWidth = 8;
          for (let r = 0; r < 3; r++) { const of = 8 + r * 4, R0 = 192 + r * 106, w = [56, 54, 50][r]; for (let i = 0; i < of; i++) { const p = clamp((open - r) * 1.6 - (i / of) * 0.6); if (p <= 0) continue; q.save(); q.rotate(((i + (r % 2) * 0.5) / of) * TAU); petal(q, R0, R0 + 104, w, inOut(p), COLOURS[(i + r) % 4], 0.78 * clamp(p * 2 - 1)); q.restore(); } }
          q.lineWidth = 9; q.beginPath(); q.arc(0, 0, 186, -Math.PI / 2, -Math.PI / 2 + TAU * inOut(age / 0.6)); q.stroke();
        });
        glow(c, CX, CY, 330 + 190 * loud, '#ff9a3c', 0.6); lamps(c, t, loud);
      }} />
      <Letters>{age >= 0 && <Letter note={now} x={CX} y={CY + (letters === 'both' ? 58 : 84)} size={250 * (0.75 + 0.25 * back(age / 0.35)) * breath} letters={letters} fill="#ffffff" small={{ y: CY + 134, size: 60, fill: '#ffe0a6' }} />}</Letters>
    </AbsoluteFill>
  );
};

export const SONG_LOOKS: Look[] = [DUSK_RIVER, MUGGU];
export const SONG_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'dusk-river/river-line': RiverLine,
  'dusk-river/held-note': HeldNote,
  'muggu/petals': Petals,
  'muggu/bloom': Bloom,
};
