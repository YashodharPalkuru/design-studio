// What every song style is drawn with: a canvas for the scenery (painted once, then moved), the note letters, and the
// song on the scene's own clock (song-notes.ts).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { continueRender, delayRender, useVideoConfig } from 'remotion';
import { W, H, clamp, inOut, lerp, rnd, useT } from './shared.tsx';
import { DEMO_SONG, ENGLISH, TELUGU, partAt, scoreOf, type Song, type SongNote } from './song-notes.ts';

export const TE = '"Ramabhadra", "Noto Sans Telugu", sans-serif', EN = '"Tiro Telugu", "Noto Serif", serif';
export const TAU = Math.PI * 2;
export type Ctx = CanvasRenderingContext2D;

/** A canvas does not redraw by itself when a font arrives, so scenes that write on it wait for the letters once. */
let fonts: Promise<void> | undefined;
const songFonts = () => (fonts ??= new Promise((done) => {
  const c = document.createElement('canvas').getContext('2d')!, wide = (font: string, s: string) => { c.font = `80px ${font}`; return c.measureText(s).width; };
  const has = (font: string, s: string) => ['serif', 'monospace'].some((f) => Math.abs(wide(`"${font}", ${f}`, s) - wide(f, s)) > 0.5);
  const till = Date.now() + 8000, look = () => (Date.now() > till || (has('Ramabhadra', 'రిగ') && has('Tiro Telugu', 'Sa Ri Ga') && has('Tiro Telugu', 'వీణా')) ? done() : void setTimeout(look, 40));
  look();
}));
const useSongFonts = () => {
  const [, ready] = useState(false), [hold] = useState(() => delayRender('song letters'));
  useEffect(() => { songFonts().then(() => { ready(true); requestAnimationFrame(() => continueRender(hold)); }); }, [hold]);
};

export const Canvas: React.FC<{ draw: (c: Ctx) => void }> = ({ draw }) => {
  const ref = useRef<HTMLCanvasElement>(null); useSongFonts();
  useLayoutEffect(() => { const c = ref.current?.getContext('2d'); if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); draw(c); } });
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
};
const layers = new Map<string, HTMLCanvasElement>();
/** A picture painted once and kept. */
export const layer = (key: string, w: number, h: number, paint: (c: Ctx) => void) => {
  let cv = layers.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d')!); layers.set(key, cv); }
  return cv;
};
export const glow = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) => {
  const s = layer(`glow ${col}`, 256, 256, (q) => { const k = q.createRadialGradient(128, 128, 0, 128, 128, 128); k.addColorStop(0, col); k.addColorStop(0.25, `${col}99`); k.addColorStop(1, `${col}00`); q.fillStyle = k; q.fillRect(0, 0, 256, 256); });
  c.save(); c.globalAlpha *= clamp(a); c.globalCompositeOperation = 'lighter'; c.drawImage(s, x - r, y - r, 2 * r, 2 * r); c.restore();
};
/** A small clay lamp; `s` 1 = 120 px wide. */
export const lamp = (c: Ctx, x: number, y: number, s: number, flicker: number) => {
  const oval = (dx: number, dy: number, rx: number, ry: number, col: string) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, TAU); c.fill(); };
  glow(c, x, y - 30 * s, 210 * s * flicker, '#ffa336', 0.75);
  oval(0, 3, 60, 24, '#4d1c10'); oval(0, 0, 54, 18, '#b0552f'); oval(0, 0, 38, 10, '#e8a33a'); oval(0, -24, 11, 27 * flicker, '#ffd560'); oval(0, -17, 6, 14 * flicker, '#fffbe0');
};

/** The song on this scene's clock: `t` in song seconds, `u` in scene seconds. */
export const useSong = (song: Song = DEMO_SONG, at?: number) => {
  const { durationInFrames, fps } = useVideoConfig(), u = useT(at), from = song.from ?? 0;
  const score = useMemo(() => scoreOf(song), [song]);
  return { song, score, u, t: from + u, from, to: from + (song.length ?? durationInFrames / fps), letters: song.letters ?? 'both' };
};

/** A note's letter: Telugu, English or both, with the dot that marks a higher or lower octave. `y` is the baseline. */
export const Letter: React.FC<{ note: SongNote; x: number; y: number; size: number; letters: 'te' | 'en' | 'both'; fill: string; op?: number; small?: { y: number; size: number; fill: string } }> = ({ note, x, y, size, letters, fill, op = 1, small }) => {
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
export const Letters: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>{children}</svg>;


/** The line of the song's words being sung, low in the picture. It stays until the next one comes. Inside <Letters>. */
export const Lyric: React.FC<{ song: Song; t: number; x?: number; y?: number; room?: number }> = ({ song, t, x = W / 2, y = 918, room = W - 200 }) => {
  const l = song.lyrics?.find((p) => t >= p.from && t < p.to); if (!l) return null;
  const te = song.letters !== 'en' && l.te, big = te || l.en, small = te && song.letters !== 'te' ? l.en : '', long = [...big].length;
  // a sung line is large; a spoken sentence is a caption (Telugu signs share a letter's width, so its lines run shorter than they count)
  const size = Math.min(te ? (long > 20 ? 70 : 108) : 84, (room / Math.max(1, long)) * (te ? 2.3 : 1.7));
  const op = clamp((t - l.from) / 0.35) * clamp((l.to - t) / 0.2), edge = { stroke: 'rgba(18,8,30,.8)', strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const };
  return (
    <g opacity={op}>
      <text x={x} y={y} textAnchor="middle" fontFamily={te ? TE : EN} fontSize={size} fill="#fff6e2" strokeWidth={14} {...edge}>{big}</text>
      {small && <text x={x} y={y + 78} textAnchor="middle" fontFamily={EN} fontSize={Math.min(50, Math.max(40, size * 0.8))} fill="#ffd9a0" strokeWidth={10} {...edge}>{small}</text>}
    </g>
  );
};

// ---------------------------------------------------------------- writing and colour on the canvas
export const across = (c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => { const k = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([a, col]) => k.addColorStop(a, col)); return k; };
export const around = (c: Ctx, x: number, y: number, r0: number, r1: number, stops: [number, string][]) => { const k = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([a, col]) => k.addColorStop(a, col)); return k; };
export const write = (c: Ctx, s: string, x: number, y: number, size: number, col: string, font = EN, align: CanvasTextAlign = 'center', room = Infinity) => {
  c.font = `${size}px ${font}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = col;
  const w = room < Infinity ? c.measureText(s).width : 0;
  if (w > room) c.font = `${(size * room) / w}px ${font}`;
  c.fillText(s, x, y);
};
export type Letterset = 'te' | 'en' | 'both';
/** A note's letter with its octave dots; `name`: its English name underneath, when both are asked for. */
export const note = (c: Ctx, n: Pick<SongNote, 'n' | 'oct'>, x: number, y: number, size: number, col: string, letters: Letterset, name?: { y: number; size: number; col: string }) => {
  if (size < 1) return;
  if (letters === 'en') write(c, ENGLISH[n.n], x, y, size * 0.8, col); else write(c, TELUGU[n.n], x, y, size, col, TE);
  for (let i = 0; i < Math.min(2, Math.abs(n.oct)); i++) { c.beginPath(); c.arc(x + (i - (Math.abs(n.oct) - 1) / 2) * size * 0.2, n.oct > 0 ? y - size * 0.84 : y + size * 0.2, size * 0.06, 0, TAU); c.fill(); }
  if (name && letters === 'both') write(c, ENGLISH[n.n], x, name.y, name.size, name.col);
};
/** A value that moves to each part's own as the part begins. */
export const perPart = (song: Song, t: number, of: (i: number) => number, d = 0.8) => {
  const i = partAt(song, t); if (i <= 0) return of(Math.max(0, i));
  return lerp(of(i - 1), of(i), inOut((t - song.parts![i].from) / d));
};
export const wood = (q: Ctx, w: number, h: number, base: string, dark: string, light: string, n = 240) => {
  q.fillStyle = base; q.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { q.strokeStyle = `rgba(${rnd(i) > 0.5 ? dark : light},${0.03 + rnd(i + 1) * 0.11})`; q.lineWidth = 1 + rnd(i + 2) * 4.5; const y = rnd(i + 3) * h; q.beginPath(); q.moveTo(0, y); for (let x = 0; x <= w; x += 50) q.lineTo(x, y + Math.sin(x * 0.0028 + i * 0.15) * 19 + Math.sin(x * 0.012 + i) * 3); q.stroke(); }
};
