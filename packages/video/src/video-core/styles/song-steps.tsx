// Paper Steps: the notes are cut-paper steps, each as high as its pitch, and a parrot lands exactly where the voice
// lands. A note that is too low or too high misses its step, and the gap is drawn. For children and common mistakes.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, back, clamp, easeOut, inOut, lerp, rnd, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, TAU, TE, across, layer, note, perPart, useSong, write, type Ctx } from './song-canvas.tsx';
import { DEMO_LESSON, partAt, stepsOf, type SongNote } from './song-notes.ts';

export const PAPER_STEPS: Look = { id: 'paper-steps', title: 'Paper Steps', palette: { ground: '#fbe6c0', ground2: '#c8687a', ink: '#fff8ea', paper: '#fbd29a', accent: '#d0200f', dim: '#ec9378' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'overshoot', maxSpeed: 620 } };

const COLOURS = ['#e8553f', '#f2a02e', '#1f9a86', '#3a7fc4', '#8a55b0', '#d6577e', '#5b9a3c', '#c26a2a'];
const paper = (c: Ctx, p: Path2D, col: string, blur = 16, drop = 8) => { c.save(); c.shadowColor = 'rgba(60,30,20,.35)'; c.shadowBlur = blur; c.shadowOffsetY = drop; c.shadowOffsetX = 3; c.fillStyle = col; c.fill(p); c.restore(); };
/** The parrot, its feet at x, y. `flap` 0-1 lifts the wing, `m` opens the beak. */
const parrot = (c: Ctx, x: number, y: number, s: number, flap: number, o: { m?: number; sad?: boolean; turn?: number } = {}) => {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(o.turn ?? 0);
  const P = (d: string, col: string) => paper(c, new Path2D(d), col, 8, 4), m = o.m ?? 0;
  P('M-46-46 C-110-20-150 30-176 74 C-120 50-70 34-26-14Z', '#1d7a3e'); P('M-40-40 C-96 4-120 48-132 92 C-84 56-50 34-14-12Z', '#2f9e4f');
  P('M-60-70 C-66-140-6-176 40-150 C74-130 70-60 40-24 C10 8-50-2-60-70Z', '#43b85c'); P('M-6-30 C-30-60-8-110 30-104 C52-90 50-40 26-22 C14-16 2-20-6-30Z', '#8fdc7c');
  P('M-8-128 C-14-186 36-214 76-190 C108-168 100-122 66-112 C36-104 0-104-8-128Z', '#43b85c');
  c.fillStyle = '#d6304a'; c.beginPath(); c.moveTo(-4, -124); c.quadraticCurveTo(36, -96, 82, -118); c.quadraticCurveTo(36, -110, -4, -124); c.fill();
  P(`M88 ${-176 - m * 3} C128 ${-178 - m * 4} 138-150 118-128 C112-142 100-148 88-148Z`, '#e23a2c'); P(`M90-144 C104-142 110 ${-134 + m * 14} 104 ${-122 + m * 18} C94-126 88-134 90-144Z`, '#b3241b');
  const dot = (dx: number, dy: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill(); };
  dot(58, -162, 13, '#fff'); dot(61, -162, 7, '#22160f'); dot(63, -165, 2.4, '#fff'); c.lineCap = 'round';
  if (o.sad) { c.strokeStyle = '#1d5c30'; c.lineWidth = 5; c.beginPath(); c.moveTo(42, -178); c.lineTo(70, -184); c.stroke(); }
  c.save(); c.translate(-20, -96); c.rotate(-flap * 1.5); P('M0 0 C34 10 40 66-10 100 C-40 74-52 20 0 0Z', '#1d8a45'); P('M-6 14 C14 26 14 60-12 82 C-28 60-30 28-6 14Z', '#2fae5a'); c.restore();
  c.strokeStyle = '#d98a2b'; c.lineWidth = 7; if (flap < 0.2) for (const q of [-6, 22]) { c.beginPath(); c.moveTo(q, -14); c.lineTo(q, 2); c.stroke(); }
  c.restore();
};
const morning = () => layer('paper morning', W, H, (q) => {
  q.fillStyle = across(q, 0, 0, 0, H, [[0, '#fbe6c0'], [1, '#fbd29a']]); q.fillRect(0, 0, W, H);
  for (let r = 0; r < 3; r++) { const p = new Path2D(); p.arc(1560, 260, 250 - r * 50, 0, TAU); paper(q, p, ['#fbd58c', '#fbc060', '#f79b45'][r], 18, 6); }
  for (const [x, y, s] of [[330, 190, 1], [900, 130, 0.8], [1240, 330, 0.6]]) { const p = new Path2D(); p.ellipse(x, y, 120 * s, 38 * s, 0, 0, TAU); p.ellipse(x - 50 * s, y - 28 * s, 58 * s, 44 * s, 0, 0, TAU); p.ellipse(x + 34 * s, y - 38 * s, 70 * s, 54 * s, 0, 0, TAU); paper(q, p, '#fffaf0', 18, 8); }
  const hill = (b: number, a: number, f: number, ph: number) => { const p = new Path2D(); p.moveTo(-20, H + 20); for (let x = -20; x <= W + 20; x += 24) p.lineTo(x, b - a * Math.sin(x * f + ph) - a * 0.35 * Math.sin(x * f * 2.3 + ph) + rnd(x + b) * 3); p.lineTo(W + 20, H + 20); p.closePath(); return p; };
  paper(q, hill(640, 60, 0.004, 1), '#f6b98a'); paper(q, hill(740, 55, 0.0052, 3), '#ec9378'); paper(q, hill(860, 44, 0.0046, 5), '#c8687a');
});
const flowers = (c: Ctx, x: number, y: number, age: number, near = 130, far = 120) => {
  for (let j = 0; j < 10; j++) {
    const a = (-Math.PI * (j + 0.5)) / 10, r = near + far * easeOut(age / 0.6), f = new Path2D(); for (let m = 0; m < 5; m++) f.ellipse(Math.cos((m / 5) * TAU) * 13, Math.sin((m / 5) * TAU) * 13, 12, 8, (m / 5) * TAU, 0, TAU);
    c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a + age); c.globalAlpha = clamp(1.4 - age / 1.1); paper(c, f, COLOURS[j % 5], 6, 3); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); c.restore();
  }
};
const ticket = (c: Ctx, te: string, en: string, col: string, pop: number, enOnly: boolean) => {
  if (pop <= 0) return; const p = new Path2D(); p.roundRect(-300, -105, 600, 210, 30);
  c.save(); c.translate(420, 205); c.rotate(-0.03); c.scale(pop, pop); paper(c, p, col, 24, 10); if (!enOnly) write(c, te, 0, 4, 88, '#fff', TE, 'center', 540); write(c, en, 0, enOnly ? 22 : 78, enOnly ? 66 : 44, '#fff', EN, 'center', 540); c.restore();
};

const Climb: React.FC<SceneProps> = ({ song: given, at }) => {
  const { song, score: sc, t, letters } = useSong(given ?? DEMO_LESSON.offs, at), notes = sc.notes, steps = stepsOf(notes), k = sc.at(t), n = notes[k], live = n && t < n.t + n.d, loud = sc.loud(t);
  const lo = steps[0]?.semi ?? 0, hi = steps[steps.length - 1]?.semi ?? 7, gap = Math.min(330, 1500 / Math.max(1, steps.length - 1)), wide = Math.min(304, gap * 0.94), up = Math.min(58, 500 / Math.max(1, hi - lo));
  const X = (semi: number) => 300 + steps.findIndex((s) => s.semi === semi) * gap, Y = (semi: number) => 835 - (semi - lo) * up, on = (x: SongNote): [number, number] => [X(x.semi), Y(x.semi + (x.off ?? 0))];
  const parts = song.parts ?? [], pi = partAt(song, t), part = parts[pi], [a, b] = part?.notes ?? [0, notes.length], mine = notes.slice(a, b), partOf = (i: number) => parts.find((p) => i >= p.notes[0] && i < p.notes[1]);
  const miss = part?.kind === 'wrong' ? mine.find((x) => x.off !== undefined) : undefined, missed = miss && t >= miss.t + 0.15;
  // where the parrot is: it flies in for each part, hops from note to note a moment early, and flies off when another part follows
  let i = -1; mine.forEach((x, j) => { if (t >= x.t - 0.16) i = j; });
  let x = -300, y = 420, flap = 0, sad = false, turn = 0; const fly = 0.5 + 0.5 * Math.sin(t * 34);
  if (mine.length) {
    const home = on(mine[0]), done = mine[mine.length - 1], gone = pi >= 0 && pi < parts.length - 1 ? t - done.t - done.d - 0.1 : 0;
    if (i < 0) { const u = inOut((t - (mine[0].t - 0.66)) / 0.5); if (u > 0) { x = lerp(-160, home[0], u); y = lerp(420, home[1], u); flap = u < 1 ? fly : 0; } }
    else {
      const to = on(mine[i]), from = i ? on(mine[i - 1]) : to, u = clamp((t - mine[i].t + 0.16) / 0.2); x = lerp(from[0], to[0], u); y = lerp(from[1], to[1], u) - (i ? Math.sin(u * Math.PI) * 90 : 0); flap = u < 1 && i ? 0.6 : 0; sad = mine[i].off !== undefined && u >= 1;
      if (gone > 0) { const q = inOut(gone / 0.45); x = lerp(x, 2150, q); y -= q * 420; flap = fly; sad = false; }
      if (sad) turn = -0.1;
    }
  }
  const zoom = parts.length ? perPart(song, t, () => 1) * (1 + 0.05 * (miss ? inOut((t - miss.t + 0.05) / 0.7) : 0)) : 1;
  const again = part?.kind === 'right' ? mine[mine.length - 1] : undefined;
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.fillStyle = '#fbe6c0'; c.fillRect(0, 0, W, H); c.save(); c.translate(960, 560); c.scale(zoom, zoom); c.translate(-960, -560); c.drawImage(morning(), 0, 0);
      steps.forEach((s, j) => {
        const first = partOf(notes.findIndex((q) => q.semi === s.semi)), rise = !first || first === parts[0] ? 1 : back((t - first.from + 0.1 - (j % 4) * 0.12) / 0.4); if (rise <= 0) return;
        const now = !!live && n.semi === s.semi, bad = now && n.off !== undefined, age = now ? t - n.t : 0, dx = bad ? Math.sin(t * 46) * 5 * clamp(1 - (age - 0.15) / 0.6) : 0, dy = now && !bad ? 10 * Math.exp(-age * 7) : 0, X0 = X(s.semi), Y0 = Y(s.semi) + (1 - rise) * 700, col = COLOURS[j % COLOURS.length], z = Math.min(128, wide * 0.5);
        const slab = new Path2D(), lip = new Path2D(); slab.roundRect(X0 - wide / 2 + dx, Y0 + dy, wide, 1200 - Y0, 14); lip.roundRect(X0 - wide / 2 + dx, Y0 + dy, wide, 30, 14); paper(c, slab, col, 22, 10); paper(c, lip, 'rgba(255,255,255,.30)', 0, 0);
        note(c, s, X0 + dx, Y0 + dy + 144, now && !bad ? z * 1.17 : z, '#fff8ea', letters, { y: Y0 + dy + 196, size: Math.min(44, z * 0.4), col: '#fff8ea' });
        if (now && !bad && n.d > 0.95) flowers(c, X0, Y0 - 70, age);
      });
      if (missed) { // where it should have landed
        const [X0, low] = on(miss), high = Y(miss.semi), span = wide / 2; c.globalAlpha = clamp((t - miss.t - 0.15) / 0.3); c.save(); c.setLineDash([18, 14]); c.lineWidth = 8;
        c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(X0 - span - 98, high); c.lineTo(X0 + span + 178, high); c.stroke(); c.strokeStyle = '#d0200f'; c.beginPath(); c.moveTo(X0 + 40, low); c.lineTo(X0 + span + 178, low); c.stroke(); c.restore();
        c.fillStyle = '#d0200f'; c.fillRect(X0 + span + 144, Math.min(high, low), 8, Math.abs(low - high)); c.globalAlpha = 1;
      }
      parrot(c, x, y, Math.min(1, 0.55 + wide / 650), flap, { m: live ? loud : 0, sad, turn }); c.restore();
      if (part) {
        const en = letters === 'en', show = (te: string, e: string, col: string, since: number) => ticket(c, te, e, col, pi === 0 && since <= 0 ? back((t + 0.35) / 0.35) : back((t - since) / 0.35), en);
        if (part.kind === 'wrong') { if (missed) show(part.te, part.en, '#c0301f', miss!.t + 0.15); else show('వినండి', 'Listen', '#3a5a8c', part.from); }
        else if (again) { if (t < again.t + 0.15) show('మళ్ళీ', 'Once more', '#3a5a8c', part.from); else show(part.te, part.en, '#1d8a5a', again.t + 0.15); }
        else show(part.te, part.en, part.kind === 'whole' ? '#8a4a9c' : '#3a5a8c', part.from);
      }
    }} /></AbsoluteFill>
  );
};

/** One long note: the parrot stands on its step and flowers keep opening. */
const Landing: React.FC<SceneProps> = ({ song: given, at }) => {
  const { score: sc, t, letters } = useSong(given ?? DEMO_LESSON.offs, at), n = sc.notes[Math.max(0, sc.at(t))], age = t - n.t, loud = sc.loud(t), j = Math.max(0, stepsOf(sc.notes).findIndex((s) => s.semi === n.semi)), land = back((age + 0.16) / 0.4), y = 560;
  return (
    <AbsoluteFill><Canvas draw={(c) => {
      c.drawImage(morning(), 0, 0); const dy = age > 0 ? 14 * Math.exp(-age * 6) : 0, slab = new Path2D(), lip = new Path2D(); slab.roundRect(560, y + dy, 700, 700, 22); lip.roundRect(560, y + dy, 700, 44, 22); paper(c, slab, COLOURS[j % COLOURS.length], 30, 12); paper(c, lip, 'rgba(255,255,255,.30)', 0, 0);
      note(c, n, 910, y + dy + 300, 270 * (1 + 0.04 * loud), '#fff8ea', letters, { y: y + dy + 400, size: 84, col: '#fff8ea' });
      if (age > 0 && age < n.d + 0.8) for (let i = 0; i * 1.1 < Math.min(age, n.d); i++) if (age - i * 1.1 < 1.6) flowers(c, 910, y - 170, age - i * 1.1, 230, 210);
      parrot(c, 890, lerp(-60, y + dy, clamp(land, 0, 1)), 1.7 * (1 + 0.02 * loud), age < 0 ? 0.6 : 0, { m: age > 0 && age < n.d ? loud : 0 });
    }} /></AbsoluteFill>
  );
};

export const STEP_LOOKS: Look[] = [PAPER_STEPS];
export const STEP_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'paper-steps/climb': Climb,
  'paper-steps/landing': Landing,
};
