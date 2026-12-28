// Lamp Hall: the beats of the tala are brass lamps hanging in a temple hall. The beat walks round them and the notes
// sung on it stand under its lamp, so twice the speed is seen as twice the letters. The singer stands in the middle.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, inOut, lerp, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, TAU, TE, across, around, glow, layer, note, perPart, useSong, write, type Ctx } from './song-canvas.tsx';
import { DEMO_LESSON, partAt, type Song, type SongBeat } from './song-notes.ts';

export const LAMP_HALL: Look = { id: 'lamp-hall', title: 'Lamp Hall', palette: { ground: '#1a0d0d', ground2: '#4a2620', ink: '#fffdf2', paper: '#ffdf9e', accent: '#ff9a3c', dim: '#8d6424' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 220 } };

const hall = () => layer('lamp hall', W, H, (q) => {
  q.fillStyle = across(q, 0, 0, 0, H, [[0, '#120a10'], [0.45, '#2b1519'], [0.5, '#4a2620'], [1, '#1a0d0d']]); q.fillRect(0, 0, W, H);
  const pillar = (x: number, w: number, y0: number, y1: number, c: string, c2: string) => {
    q.fillStyle = across(q, x - w / 2, 0, x + w / 2, 0, [[0, '#150a0c'], [0.4, c], [1, '#120809']]); q.fillRect(x - w / 2, y0, w, y1 - y0); q.fillStyle = c2;
    for (const [yy, ww, hh] of [[y1 - w * 0.35, 1.5, 0.35], [y1 - w * 0.6, 1.25, 0.2], [y0 + w * 0.1, 1.7, 0.3], [y0 + w * 0.42, 1.35, 0.22], [(y0 + y1) / 2 - w * 0.2, 1.2, 0.4]]) q.fillRect(x - (w * ww) / 2, yy, w * ww, w * hh);
    q.strokeStyle = 'rgba(255,180,110,.12)'; q.lineWidth = 2; for (let j = 1; j < 5; j++) { q.beginPath(); q.moveTo(x - w / 2 + (j * w) / 5, y0 + w * 0.7); q.lineTo(x - w / 2 + (j * w) / 5, y1 - w * 0.7); q.stroke(); }
  };
  q.fillStyle = around(q, 960, 300, 10, 620, [[0, 'rgba(255,170,90,.42)'], [1, 'rgba(255,140,70,0)']]); q.fillRect(0, 0, W, 620);
  for (const [d, c, c2] of [[0.34, '#5a3026', '#6a3a2c'], [0.56, '#4a251f', '#5a2f26'], [0.86, '#371a17', '#46231d']] as const) for (const s of [-1, 1]) pillar(960 + s * d * 1050, 150 * d + 20, 40 - 60 * d, 500 + 110 * d, c, c2);
  q.fillStyle = '#1b0d0e'; q.fillRect(0, 0, W, 46); q.fillStyle = '#4a251f'; for (let i = 0; i < 48; i++) { q.beginPath(); q.arc(20 + i * 40, 46, 17, 0, Math.PI); q.fill(); }
  q.fillStyle = across(q, 0, 520, 0, H, [[0, '#4b2a22'], [1, '#1f1010']]); q.fillRect(0, 520, W, 560); q.strokeStyle = 'rgba(0,0,0,.35)'; q.lineWidth = 3;
  for (let i = -14; i <= 14; i++) { q.beginPath(); q.moveTo(960 + i * 60, 520); q.lineTo(960 + i * 260, H); q.stroke(); }
  for (let i = 0; i < 7; i++) { const y = 520 + (i / 6) ** 1.8 * 520; q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }
});
/** Lamp i of `of`, on a hanging arc. */
const place = (i: number, of: number): [number, number] => { const u = of > 1 ? ((i - (of - 1) / 2) / ((of - 1) / 2)) * Math.min(1, 0.55 + of * 0.06) : 0; return [960 + u * 785, 215 + u * u * 125]; };
const lampAt = (c: Ctx, x0: number, y: number, on: number, t: number, i: number) => {
  const x = x0 + Math.sin(t * 0.9 + i) * 3, f = 0.9 + 0.1 * Math.sin(t * 13 + i * 3);
  c.save(); c.translate(x, y); c.strokeStyle = '#8d6424'; c.lineWidth = 5; c.setLineDash([9, 6]);
  for (const q of [-46, 0, 46]) { c.beginPath(); c.moveTo(q, -4); c.lineTo(0, -86); c.stroke(); } c.beginPath(); c.moveTo(0, -86); c.lineTo(0, -420); c.stroke(); c.setLineDash([]);
  c.fillStyle = across(c, -70, 0, 70, 0, [[0, '#6d4210'], [0.3, '#f4cf73'], [0.5, '#fff0b8'], [0.7, '#c98f2c'], [1, '#5d360b']]);
  c.beginPath(); c.moveTo(-72, -10); c.quadraticCurveTo(-46, 34, 0, 36); c.quadraticCurveTo(46, 34, 72, -10); c.quadraticCurveTo(0, 6, -72, -10); c.fill();
  c.beginPath(); c.moveTo(-14, 34); c.lineTo(14, 34); c.lineTo(6, 48); c.lineTo(0, 62); c.lineTo(-6, 48); c.fill(); c.beginPath(); c.arc(0, -88, 11, 0, TAU); c.fill();
  c.fillStyle = '#3a1f08'; c.beginPath(); c.ellipse(0, -8, 62, 10, 0, 0, TAU); c.fill(); c.fillStyle = '#e9a93a'; c.beginPath(); c.ellipse(0, -6, 52, 6, 0, 0, TAU); c.fill();
  if (on > 0.02) {
    c.globalAlpha = on; const flame = (h: number, w: number, low: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, -h * f); c.quadraticCurveTo(w, -h * 0.42, 0, low); c.quadraticCurveTo(-w, -h * 0.42, 0, -h * f); c.fill(); };
    flame(92, 32, -6, '#ff9a2e'); flame(62, 16, -8, '#fff6c8');
  }
  c.restore(); if (on > 0.02) glow(c, x, y - 40, 150 + 90 * on, '#ffab3d', 0.6 * on);
};
/** The song's beats; a song without a tala lights one lamp for each note. */
const beatsOf = (song: Song): SongBeat[] => song.beats ?? song.notes.map((n, i) => ({ t: n.t, n: i % 8, hand: '' }));

const BeatLamps: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, letters } = useSong(given ?? DEMO_LESSON.beats, at), beats = beatsOf(song), of = song.beats ? song.tala?.beats ?? 8 : 8, part = song.parts?.[partAt(song, t)];
  let b = -1; beats.forEach((x, i) => { if (t >= x.t) b = i; });
  const first = b < 0 ? 0 : b - beats[b].n, over = t > sc.end + 0.3, k = sc.at(t), zoom = song.parts ? perPart(song, t, (i) => 1 + 0.012 * Math.min(i, 3), 1.2) : 1;
  const shown = beats.slice(Math.max(0, first), b + 1), most = Math.max(1, Math.round(part?.rate ?? 1));
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.save(); c.translate(W / 2, 560); c.scale(zoom, zoom); c.translate(-W / 2, -560); c.drawImage(hall(), 0, 0);
      const now = b < 0 ? -1 : beats[b].n;
      for (let i = 0; i < of; i++) { const [x, y] = place(i, of); lampAt(c, x, y, over ? 1 : i < now ? 0.4 : i === now ? 1 : 0, t, i); }
      glow(c, 960, 760, 520, '#ff9a4a', 0.2);
      shown.forEach((beat, j) => {
        const here = beat.n === now, next = beats[Math.max(0, first) + j + 1]?.t ?? beat.t + 9, edge = 0.09, set = sc.notes.filter((n) => n.t >= beat.t - edge && n.t < next - edge), [x, y] = place(beat.n, of), m = Math.max(set.length, 1);
        const z = (m > 2 ? 66 : m > 1 ? 98 : 150) * (here ? 1 : 0.82), gap = m > 2 ? 232 / m : 108;
        set.forEach((n, i) => {
          if (t < n.t) return; const live = sc.notes[k] === n && t < n.t + n.d, X = x + (i - (m - 1) / 2) * gap; if (live) glow(c, X, y + 190 - z * 0.3, z * 1.2, '#ff9a3c', 0.5);
          note(c, n, X, y + 190, z * (live ? 1 + 0.14 * back((t - n.t) / 0.15) : 1), live ? '#fffdf2' : here ? '#ffdf9e' : 'rgba(255,215,150,.62)', letters, m > 2 ? undefined : { y: y + 240, size: m > 1 ? 36 : 44, col: live ? '#ffe6b8' : 'rgba(255,215,150,.6)' });
        });
        if (here && !over && beat.hand) write(c, beat.hand, clamp(x, 200, 1720), y + (most > 2 ? 252 : letters === 'both' ? 290 : 250), 40, '#ff9f45');
      });
      c.restore();
      const say = part ?? song.title;
      if (say) {
        c.fillStyle = 'rgba(20,8,8,.62)'; c.beginPath(); c.roundRect(50, 868, 540, 160, 26); c.fill(); write(c, say.te, 86, 945, 66, '#ffd58a', TE, 'left', 470); write(c, say.en, 88, 1000, 44, '#fff3dc', EN, 'left', 300);
        for (let i = 0; i < (part?.rate ?? 0); i++) { c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(430 + i * 36, 986, 11, 0, TAU); c.fill(); }
      }
    }} /></AbsoluteFill>
  );
};

/** One long note: the lamps are lit from the middle out for as long as it is held. */
const AllLit: React.FC<SceneProps> = ({ song: given, at }) => {
  const { score: sc, t, u, letters } = useSong(given ?? DEMO_LESSON.beats, at), n = sc.notes[Math.max(0, sc.at(t))], age = t - n.t, loud = sc.loud(t), z = 1 + 0.03 * inOut(u / 4);
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.save(); c.translate(W / 2, 300); c.scale(z, z); c.translate(-W / 2, -300); c.drawImage(hall(), 0, 0);
      for (let i = 0; i < 8; i++) { const [x, y] = place(i, 8), rank = Math.floor(Math.abs(i - 3.5)); lampAt(c, x, y, clamp((clamp(age / n.d) * 4.4 - rank) * 2) * (0.8 + 0.2 * loud), t, i); }
      if (age >= 0) { glow(c, 960, 430, 260 + 120 * loud, '#ff9a3c', 0.5); note(c, n, 960, 486, 190 * lerp(0.75, 1, back(age / 0.35)) * (1 + 0.05 * loud), '#fffdf2', letters, { y: 556, size: 56, col: '#ffe6b8' }); }
      c.restore();
    }} /></AbsoluteFill>
  );
};

export const LAMP_LOOKS: Look[] = [LAMP_HALL];
export const LAMP_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'lamp-hall/beat-lamps': BeatLamps,
  'lamp-hall/all-lit': AllLit,
};
