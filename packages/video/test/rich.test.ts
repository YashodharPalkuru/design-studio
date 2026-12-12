// The hand-made layer: marker paths, stop-motion wobble, torn edge, headline parsing, new transitions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAND_KINDS, handPaths, rng, seedOf, boil, tornEdge, pathWeight, roughEllipse } from '../src/video-core/rich/hand.ts';
import { monotone } from '../src/video-core/rich/hand.ts';
import { parallaxLayer, depthBlur, niceTicks, plotPoints, pictogramCells, CAMERA_MOVES } from '../src/video-core/rich/depth.ts';
import { POSES, POSE_DEFS, POSE_USE, POSE_FACE, FACES, OUTFITS, OUTFIT_TOPICS, PRESENTER_LOOKS, RIG, armPoints, legPoints, blendPose, blinking, mouthOpen } from '../src/video-core/rich/poses.ts';
import { transitionFrame, TRANSITION_SPEC, halfFrames } from '../src/video-core/motion/transitions.ts';
import { fontFiles } from '../src/video-core/fonts.ts';
import { fontStacks } from '../src/video-core/theme.ts';

const box = { x: 400, y: 300, w: 260, h: 180 };
const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);

test('hand marks: every kind draws a valid path, repeatable per seed and different between seeds', () => {
  for (const kind of HAND_KINDS) {
    const a = handPaths(kind, box, 7); const b = handPaths(kind, box, 7); const c = handPaths(kind, box, 8);
    assert.ok(a.length >= 1, kind);
    for (const d of a) { assert.match(d, /^M -?\d/, kind); assert.ok(nums(d).every(Number.isFinite), kind); assert.ok(pathWeight(d) > 20, kind); }
    assert.deepEqual(a, b, `${kind} repeatable`);
    if (!['tick'].includes(kind)) assert.notDeepEqual(a, c, `${kind} varies with seed`);
  }
});

test('hand marks stay near what they mark (no wild wobble)', () => {
  for (const kind of HAND_KINDS) for (const seed of [1, 2, 3, 99]) {
    const all = handPaths(kind, box, seed).flatMap(nums); const xs = all.filter((_, i) => i % 2 === 0), ys = all.filter((_, i) => i % 2 === 1);
    const pad = 90;
    assert.ok(Math.min(...xs) > box.x - pad && Math.max(...xs) < box.x + box.w + pad, `${kind} x seed ${seed}`);
    assert.ok(Math.min(...ys) > box.y - pad && Math.max(...ys) < box.y + box.h + pad, `${kind} y seed ${seed}`);
  }
});

test('circle goes round more than once and ends outside where it began', () => {
  const pts = roughEllipse(box, rng(5)); const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const r = (p: [number, number]) => Math.hypot((p[0] - cx) / box.w, (p[1] - cy) / box.h);
  assert.ok(r(pts[pts.length - 1]) > r(pts[0]));
});

test('boil holds for whole steps (on twos at 24, 12 changes a second) and stays small', () => {
  const at = (f: number) => boil(f, 30, 4);
  assert.deepEqual(at(0), at(1)); // 30 fps video, 12 fps boil: frames 0-2 share step 0
  assert.notDeepEqual(at(0), at(3));
  for (let f = 0; f < 300; f++) { const b = at(f); assert.ok(Math.abs(b.dx) <= 1.5 && Math.abs(b.dy) <= 1.5 && Math.abs(b.rot) <= 0.5); }
  assert.equal(seedOf('cold-01'), seedOf('cold-01')); assert.notEqual(seedOf('cold-01'), seedOf('cold-02'));
});

test('torn edge is bounded and not straight', () => {
  const e = tornEdge(28, 11); assert.equal(e.length, 29);
  assert.ok(e.every((v) => v >= -1 && v <= 1)); assert.ok(new Set(e.map((v) => v.toFixed(2))).size > 10);
});

test('whip, push, tear: untouched at rest, hidden or off-frame at the cut', () => {
  for (const name of ['whip', 'push', 'tear'] as const) {
    const rest = transitionFrame(name, 'out', 0), settled = transitionFrame(name, 'in', 1);
    for (const f of [rest, settled]) { assert.equal(f.opacity, 1, name); assert.equal(f.tx, 0, name); assert.ok(!f.ty, name); assert.ok(!f.blur, name); }
    assert.ok(halfFrames(name, 30) >= 6, name); assert.ok(TRANSITION_SPEC[name].about.length > 20);
  }
  assert.ok(Math.abs(transitionFrame('whip', 'out', 1).tx) >= 1); assert.ok(Math.abs(transitionFrame('whip', 'in', 0).tx) >= 1);
  assert.ok(transitionFrame('push', 'out', 1).ty! <= -1); assert.ok(transitionFrame('push', 'in', 0).ty! >= 1); assert.equal(transitionFrame('push', 'out', 0.5).opacity, 1, 'push never dims');
  // Tear: at the cut the sheet (1.3 frames wide, leading edge at x) covers 0..1 on both halves; at rest it is off-frame.
  const cover = (ph: 'out' | 'in', p: number) => (transitionFrame('tear', ph, p).cover as { x: number }).x;
  for (const x of [cover('out', 1), cover('in', 0)]) assert.ok(x >= 1.1 && x - 1.3 <= -0.1, String(x));
  assert.ok(cover('out', 0) <= -0.1); assert.ok(cover('in', 1) - 1.3 >= 1.1);
});

test('accent serif ships upright + italic and is in the font stacks', () => {
  const serif = fontFiles.filter((f) => f.family === 'Instrument Serif');
  assert.equal(serif.length, 4); assert.equal(serif.filter((f) => f.style === 'italic').length, 2);
  assert.match(fontStacks('en').serif, /^'Instrument Serif', serif$/);
  assert.match(fontStacks('en').hand, /^'Caveat', cursive$/); assert.equal(fontFiles.filter((f) => f.family === 'Caveat').length, 2);
  assert.match(fontStacks('hi').serif, /Noto Sans Devanagari/);
  assert.match(fontStacks('en', { serif: 'Fraunces' }).serif, /^'Fraunces'/);
});

test('parallax: near layers move more than far ones, far layers still move, nothing shows the frame edge', () => {
  for (const move of CAMERA_MOVES) {
    const far0 = parallaxLayer(0, 0, move), far1 = parallaxLayer(0, 1, move), near0 = parallaxLayer(1, 0, move), near1 = parallaxLayer(1, 1, move);
    const travel = (a: typeof far0, b: typeof far0) => Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty) + Math.abs(a.scale - b.scale);
    assert.ok(travel(near0, near1) > travel(far0, far1) * 3, move); assert.ok(travel(far0, far1) > 0, move);
    for (const p of [0, 0.5, 1]) for (const d of [0, 0.5, 1]) { const l = parallaxLayer(d, p, move); assert.ok((l.scale - 1) / 2 >= Math.abs(l.tx) - 1e-9 && (l.scale - 1) / 2 >= Math.abs(l.ty) - 1e-9, `${move} covers the frame`); }
  }
  assert.ok(depthBlur(0) > depthBlur(0.2)); assert.equal(depthBlur(0.5), 0);
});

test('chart maths: round ticks, points inside the plot, a monotone line never overshoots', () => {
  assert.deepEqual(niceTicks(0, 100), [0, 20, 40, 60, 80, 100]); assert.deepEqual(niceTicks(0, 7), [0, 2, 4, 6]);
  const vals = [{ x: 1971, y: 2 }, { x: 1980, y: 30 }, { x: 1990, y: 1200 }, { x: 2000, y: 42000 }, { x: 2020, y: 110000 }];
  const { pts, ticks } = plotPoints(vals, 1000, 500);
  for (const [x, y] of pts) assert.ok(x >= 0 && x <= 1000 && y >= 0 && y <= 500);
  assert.equal(ticks[0].y, 500);
  const ys = monotone(pts).match(/-?\d+(\.\d+)?/g)!.map(Number).filter((_, i) => i % 2 === 1);
  assert.ok(Math.max(...ys) <= 500.05, 'never below the axis'); assert.ok(Math.min(...ys) >= Math.min(...pts.map((p) => p[1])) - 0.05);
  const cells = pictogramCells(20, 7, 10); assert.equal(cells.filter((c) => c.on).length, 7); assert.deepEqual([cells[19].col, cells[19].row], [9, 1]);
});

test('character: 12 poses stay inside the figure box, blends land exactly, blinks and lip flap behave', () => {
  assert.equal(POSES.length, 12);
  for (const p of POSES) {
    const d = POSE_DEFS[p]; assert.ok(POSE_USE[p].length > 10, p); assert.ok(FACES[POSE_FACE[p]], p);
    for (const side of [-1, 1] as const) {
      const { e, h } = armPoints(side < 0 ? d.l : d.r, side, d.lift ?? 0);
      // 400 x 820 viewBox; arms may reach a little past the sides (a pointing hand), never off the top or below the feet
      for (const pt of [e, h]) assert.ok(pt.x >= -80 && pt.x <= 480 && pt.y >= 0 && pt.y <= 780, `${p} arm ${pt.x.toFixed(0)},${pt.y.toFixed(0)}`);
      const { a } = legPoints((d.legs ?? { l: { a1: 3, b: 1 }, r: { a1: 3, b: 1 } })[side < 0 ? 'l' : 'r'], side);
      assert.ok(a.y <= 780 && a.y > RIG.hipL.y, `${p} foot`);
    }
  }
  const a = POSE_DEFS.idle, b = POSE_DEFS.cheer;
  assert.equal(blendPose(a, b, 0).r.a1, a.r.a1); assert.equal(blendPose(a, b, 1).r.a1, b.r.a1); assert.equal(blendPose(a, b, 0.4).r.hand, a.r.hand); assert.equal(blendPose(a, b, 0.6).r.hand, b.r.hand);
  const closed = Array.from({ length: 306 }, (_, f) => blinking(f, 30, 9)).filter(Boolean).length;
  assert.equal(closed, 9); assert.equal(blinking(101, 1, 0), false, 'stills never blink');
  assert.notDeepEqual(Array.from({ length: 150 }, (_, f) => blinking(f, 30, 1)), Array.from({ length: 150 }, (_, f) => blinking(f, 30, 2)));
  assert.equal(mouthOpen(10, 30, false), 0); assert.equal(mouthOpen(10, 30, 'voice', [{ start: 2, end: 3 }]), 0); assert.ok(mouthOpen(70, 30, 'voice', [{ start: 2, end: 3 }]) >= 0);
  assert.equal(OUTFITS.length, 5); for (const o of OUTFITS) assert.ok(OUTFIT_TOPICS[o]);
  assert.equal(PRESENTER_LOOKS.bit.beard, 'none'); assert.equal(PRESENTER_LOOKS.bit.glasses, 'round');
});
