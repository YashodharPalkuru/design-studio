// Old Radio: the voice moves the needle over a lit dial that has the notes on it. For "repeat after me": on the
// learner's turn the dial turns green and shows each note at its time. The singer sits in the round speaker.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, inOut, lerp, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, TAU, TE, across, around, glow, layer, note, perPart, useSong, wood, write, type Ctx } from './song-canvas.tsx';
import { DEMO_LESSON, partAt, rowAt, stepsOf, type Score } from './song-notes.ts';

export const OLD_RADIO: Look = { id: 'old-radio', title: 'Old Radio', palette: { ground: '#17211f', ground2: '#6b3216', ink: '#fff1d2', paper: '#f6c670', accent: '#d0200f', dim: '#5a2a10' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 300 } };
const DIAL = 300, SPEAKER = [400, 735, 215] as const, GREEN = '#4fe08a';

const cabinet = () => layer('radio cabinet', W, H, (q) => {
  q.fillStyle = across(q, 0, 0, 0, H, [[0, '#2b3a36'], [1, '#17211f']]); q.fillRect(0, 0, W, H);
  const body = new Path2D(); body.roundRect(70, 40, 1780, 960, 90);
  q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 60; q.shadowOffsetY = 20; q.fillStyle = '#6b3216'; q.fill(body); q.restore();
  q.save(); q.clip(body); q.drawImage(layer('radio wood', W, H, (w) => wood(w, W, H, '#7a4120', '30,8,0', '235,160,90', 260)), 0, 0);
  q.fillStyle = across(q, 0, 40, 0, 1000, [[0, 'rgba(255,190,110,.30)'], [0.1, 'rgba(255,170,90,.10)'], [0.6, 'rgba(60,20,4,.12)'], [1, 'rgba(30,8,0,.55)']]); q.fillRect(0, 0, W, H); q.restore();
  q.strokeStyle = 'rgba(255,205,140,.35)'; q.lineWidth = 5; q.beginPath(); q.roundRect(78, 48, 1764, 944, 84); q.stroke();
  q.fillStyle = '#1c0b04'; q.fillRect(220, 1000, 170, 26); q.fillRect(1530, 1000, 170, 26);
  const brass = across(q, 0, 110, 0, 470, [[0, '#f7dc94'], [0.5, '#b9822c'], [1, '#6f4712']]);
  q.fillStyle = brass; q.beginPath(); q.roundRect(150, 100, 1620, 370, 50); q.fill();
  q.fillStyle = around(q, 960, 285, 80, 900, [[0, '#ffe9b4'], [0.6, '#f6c670'], [1, '#c9863a']]); q.beginPath(); q.roundRect(172, 122, 1576, 326, 36); q.fill();
  // the speaker cloth: what is seen when nobody is on screen
  const [cx, cy, r] = SPEAKER;
  q.fillStyle = brass; q.beginPath(); q.arc(cx, cy, r + 20, 0, TAU); q.fill();
  q.save(); q.beginPath(); q.arc(cx, cy, r, 0, TAU); q.clip(); q.fillStyle = '#c79a5c'; q.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  for (let i = -r; i < r; i += 9) { q.fillStyle = 'rgba(70,30,10,.35)'; q.fillRect(cx + i, cy - r, 4, 2 * r); q.fillStyle = 'rgba(255,230,170,.18)'; q.fillRect(cx - r, cy + i, 2 * r, 4); }
  q.fillStyle = around(q, cx, cy, 20, r, [[0, 'rgba(40,12,0,.55)'], [0.6, 'rgba(40,12,0,.12)'], [1, 'rgba(30,8,0,.65)']]); q.fillRect(cx - r, cy - r, 2 * r, 2 * r); q.restore();
  for (const [x, y, k] of [[1560, 905, 46], [1690, 905, 46]] as const) {
    q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 18; q.shadowOffsetY = 10; q.fillStyle = '#e9d5ae'; q.beginPath(); q.arc(x, y, k, 0, TAU); q.fill(); q.restore();
    q.fillStyle = around(q, x - 14, y - 16, 4, k, [[0, '#fff6dd'], [0.6, '#d9bd8b'], [1, '#94703e']]); q.beginPath(); q.arc(x, y, k, 0, TAU); q.fill();
    q.strokeStyle = '#5a3410'; q.lineWidth = 5; q.beginPath(); q.moveTo(x, y - k + 6); q.lineTo(x, y - k + 22); q.stroke();
  }
});
const shine = () => layer('radio shine', W, H, (q) => { q.fillStyle = 'rgba(255,255,255,.16)'; q.beginPath(); q.moveTo(230, 122); q.lineTo(760, 122); q.lineTo(600, 448); q.lineTo(180, 448); q.lineTo(172, 170); q.fill(); });

/** Where a pitch sits on the dial: one octave fills it, a wider song squeezes it. */
const dialOf = (sc: Score) => { const lo = Math.min(0, sc.lo), hi = Math.max(12, sc.hi), k = 1260 / (hi - lo); return { lo, hi, k, x: (semi: number) => 330 + (semi - lo) * k }; };
const waves = (c: Ctx, t: number, loud: number) => { const [x, y, r] = SPEAKER; for (let i = 0; i < 3; i++) { const w = (t * 0.9 + i / 3) % 1; c.globalAlpha = (1 - w) * 0.6 * clamp(loud * 1.5); c.lineWidth = 6; c.strokeStyle = '#ffd58a'; c.beginPath(); c.arc(x, y, r + 20 + w * 70, 0, TAU); c.stroke(); } c.globalAlpha = 1; };
const plate = (c: Ctx, fill: string) => {
  c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.shadowOffsetY = 8; c.fillStyle = fill; c.beginPath(); c.roundRect(700, 520, 1050, 320, 34); c.fill(); c.restore();
  c.lineWidth = 6; c.strokeStyle = '#c9963f'; c.beginPath(); c.roundRect(700, 520, 1050, 320, 34); c.stroke();
};

const Radio: React.FC<SceneProps & { big?: boolean }> = ({ song: given, at, big }) => {
  const { song, score: sc, t, letters } = useSong(given ?? DEMO_LESSON.turns, at), d = dialOf(sc), notes = song.notes;
  const part = song.parts?.[partAt(song, t)], yours = part?.kind === 'sing', clock = yours ? t - (part.back ?? 0) : t, last = sc.at(clock), n = notes[last];
  const on = n && clock < n.t + n.d && (!yours || (part.notes[0] <= last && last < part.notes[1])) ? last : -1, loud = yours ? 0 : sc.loud(t);
  const zoom = song.parts ? perPart(song, t, (i) => (song.parts![i].kind === 'sing' ? 1 : 1.02)) : 1;
  // the needle: her voice, or the guide on the learner's turn
  const [a, b] = rowAt(song, t), row = notes.slice(a, b), prev = notes[last - 1] ?? n;
  const semi = !n ? notes[0]?.semi ?? 0 : yours ? (last < (part.notes[0] ?? 0) ? notes[part.notes[0]].semi : lerp(prev && last > part.notes[0] ? prev.semi : n.semi, n.semi, inOut((clock - n.t) / 0.14))) : sc.pitch(Math.min(t, sc.end - 0.05));
  const needle = !n && !yours ? lerp(d.x(d.lo) - 90, d.x(semi), inOut((t - (notes[0]?.t ?? 0) + 0.25) / 0.25)) : d.x(clamp(semi, d.lo - 0.6, d.hi + 0.6)), colour = yours ? '#128a4a' : '#d0200f';
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.fillStyle = '#17211f'; c.fillRect(0, 0, W, H); c.save(); c.translate(...SPEAKER.slice(0, 2) as [number, number]); c.scale(zoom, zoom); c.translate(-SPEAKER[0], -SPEAKER[1]); c.drawImage(cabinet(), 0, 0);
      c.strokeStyle = '#5a2a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(230, DIAL); c.lineTo(1690, DIAL); c.stroke();
      for (let p = d.lo * 4; p <= d.hi * 4; p++) { const whole = p % 4 === 0; c.lineWidth = whole ? 4 : 2; c.beginPath(); c.moveTo(d.x(p / 4), DIAL - (whole ? 26 : 12)); c.lineTo(d.x(p / 4), DIAL); c.stroke(); }
      if (on >= 0) { c.save(); c.beginPath(); c.roundRect(172, 122, 1576, 326, 36); c.clip(); glow(c, d.x(n.semi), DIAL + 20, 230, yours ? '#c8ffce' : '#fff6d8', 0.42); c.restore(); }
      c.save(); c.shadowColor = 'rgba(60,10,0,.5)'; c.shadowBlur = 8; c.shadowOffsetX = 6; c.fillStyle = colour; c.fillRect(needle - 4, 134, 8, 302); c.restore();
      c.fillStyle = colour; c.beginPath(); c.moveTo(needle - 18, 436); c.lineTo(needle + 18, 436); c.lineTo(needle, 404); c.fill(); c.drawImage(shine(), 0, 0);
      const steps = stepsOf(notes), tight = steps.reduce((m, s, i) => (i ? Math.min(m, d.x(s.semi) - d.x(steps[i - 1].semi)) : m), 200), size = Math.min(78, tight * 0.78);
      for (const s of steps) { const now = on >= 0 && n.semi === s.semi, pop = now ? back((clock - n.t) / 0.25) : 0; note(c, s, d.x(s.semi), DIAL - 44, size + pop * size * 0.38, now ? (yours ? '#0c6b38' : '#b3160f') : '#5a2a10', letters, { y: DIAL + 52, size: Math.min(34, size * 0.46), col: now ? '#2a0d04' : '#7a4520' }); }
      const [x, y, r] = SPEAKER;
      c.lineWidth = 10; c.strokeStyle = yours ? GREEN : '#ff9a3c'; c.beginPath(); c.arc(x, y, r + 7, 0, TAU); c.stroke();
      if (yours) { c.lineWidth = 14; c.lineCap = 'round'; c.strokeStyle = GREEN; c.beginPath(); c.arc(x, y, r + 24, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((t - part.from) / (part.to - part.from))); c.stroke(); } else waves(c, t, loud);
      plate(c, yours ? '#0f5a36' : '#f4e5c4');
      if (big && n) {
        const held = clamp((t - n.t) / n.d);
        note(c, n, 1225, letters === 'both' ? 738 : 756, 200 * (0.8 + 0.2 * back((t - n.t) / 0.3)) * (1 + 0.04 * loud), '#c0200f', letters, { y: 812, size: 64, col: '#4a1d0c' });
        c.fillStyle = 'rgba(192,32,15,.16)'; c.fillRect(1440, 664, 260, 14); c.fillStyle = '#c0200f'; c.fillRect(1440, 664, 260 * held, 14);
      } else row.forEach((s, i) => {
        const gap = 980 / row.length, cx = 735 + gap * (i + 0.5), now = a + i === on, seen = clock >= s.t, z = Math.min(140, gap * 0.72);
        const col = yours ? (now ? '#ffffff' : seen ? '#9fe6bd' : 'rgba(220,255,232,.55)') : now ? '#c0200f' : seen ? '#4a1d0c' : 'rgba(90,42,16,.28)';
        note(c, s, cx, 692, now ? z * 1.32 : z, col, letters, { y: 780, size: Math.min(now ? 56 : 46, gap * 0.4), col });
      });
      const say = part ?? song.title;
      if (say) { write(c, say.te, 720, 930, 72, yours ? '#7df0a8' : '#ffdf9e', TE, 'left'); c.font = `72px ${TE}`; const w = c.measureText(say.te).width; write(c, say.en, 720 + w + 34, 926, 50, yours ? '#d9ffe6' : '#fff1d2', EN, 'left', 1490 - 754 - w); }
      c.restore();
    }} /></AbsoluteFill>
  );
};
const Dial: React.FC<SceneProps> = ({ song, at }) => <Radio song={song} at={at} />;
const TunedIn: React.FC<SceneProps> = ({ song, at }) => <Radio song={song} at={at} big />;

export const RADIO_LOOKS: Look[] = [OLD_RADIO];
export const RADIO_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'old-radio/dial': Dial,
  'old-radio/tuned-in': TunedIn,
};
