// video-geo: pure geometry and orbit maths. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { latLngToVec, mapStyle, metersPerPixel, phoneGeometry } from '../src/video-geo/geo.ts';

test('phone geometry: display fits inside the frame, corners stay rounded', () => {
  const g = phoneGeometry(460, 950);
  assert.equal(g.sw + 2 * g.inset, 460);
  assert.equal(g.sh + 2 * g.inset, 950);
  assert.ok(g.sr >= 8 && g.sr < g.r);
  assert.ok(g.frame >= 3 && g.bezel > g.frame);
});

test('metres per pixel: equator z0 is the whole Earth over 512 px; halves per zoom level', () => {
  assert.ok(Math.abs(metersPerPixel(0, 0) - 40075016.686 / 512) < 1e-6);
  assert.ok(Math.abs(metersPerPixel(41.88, 16) * 2 - metersPerPixel(41.88, 15)) < 1e-9);
});

test('map style: OpenFreeMap tiles, no label layers, greys only', () => {
  const s = mapStyle();
  assert.match(s.sources.omt.url, /openfreemap/);
  assert.ok(s.layers.every((l) => l.type !== 'symbol'));
  for (const l of s.layers) for (const [k, v] of Object.entries(l.paint)) if (k.endsWith('color')) {
    const hex = String(v).slice(1); const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    assert.ok(r === g && g === b, `${l.id} ${k} ${v} is not grey`);
  }
});

test('lat/lng: poles on the y axis, unit radius', () => {
  assert.ok(Math.abs(latLngToVec(90, 0).y - 1) < 1e-9);
  assert.ok(Math.abs(latLngToVec(12.3, 45.6).length() - 1) < 1e-9);
});

test('exports: geo scenes are exported; GPS scenes live in the channel', () => {
  const idx = readFileSync(new URL('../src/video-geo/index.ts', import.meta.url), 'utf8');
  for (const name of ['MapPhone', 'Globe', 'Phone', 'Earth', 'CameraRig', 'mapStyle']) assert.match(idx, new RegExp(`\\b${name}\\b`));
  for (const name of ['Constellation', 'EarthZoom', 'GpsSatellite', 'satPos', 'monodotMapStyle']) assert.doesNotMatch(idx, new RegExp(`\\b${name}\\b`));
});

test('mapStyle: colors override one layer, the rest keep the default palette', async () => {
  const { mapStyle, MONO_DARK_MAP } = await import('../src/video-geo/geo.ts');
  const s = mapStyle({ colors: { water: '#0A2540' } });
  assert.equal((s.layers.find((l) => l.id === 'water')!.paint as any)['fill-color'], '#0A2540');
  assert.equal((s.layers.find((l) => l.id === 'bg')!.paint as any)['background-color'], MONO_DARK_MAP.bg);
});

test('map zoom: camera starts and ends exact, target glides to the centre at a steady screen speed, pins stay on their place', async () => {
  const { flyCamera, projectToScreen, mercator, MONO_PAPER_MAP, MONO_DARK_MAP } = await import('../src/video-geo/geo.ts');
  const from = { center: [78.9, 22.0] as [number, number], zoom: 3.5 }, to = { center: [78.4867, 17.385] as [number, number], zoom: 12 };
  const a = flyCamera(from, to, 0), b = flyCamera(from, to, 1);
  assert.ok(Math.abs(a.center[0] - 78.9) < 1e-6 && Math.abs(a.center[1] - 22) < 1e-6 && a.zoom === 3.5);
  assert.ok(Math.abs(b.center[0] - 78.4867) < 1e-6 && Math.abs(b.center[1] - 17.385) < 1e-6 && b.zoom === 12);
  // Target's distance from the screen centre falls linearly: half way through the move it is half as far.
  const dist = (p: number) => { const c = flyCamera(from, to, p); const [x, y] = projectToScreen(to.center, c, 1920, 1080); return Math.hypot(x - 960, y - 540); };
  assert.ok(Math.abs(dist(0.5) / dist(0) - 0.5) < 0.01, String(dist(0.5) / dist(0)));
  for (let i = 0; i < 10; i++) assert.ok(dist((i + 1) / 10) < dist(i / 10) + 1e-6);
  assert.deepEqual(projectToScreen(to.center, b, 1920, 1080).map(Math.round), [960, 540]);
  assert.deepEqual(mercator([0, 0]), [0.5, 0.5]);
  assert.deepEqual(Object.keys(MONO_PAPER_MAP).sort(), Object.keys(MONO_DARK_MAP).sort());
});

test('3d object: turntable is linear over the scene, camera distance fits the object', async () => {
  const { turntable, fitDistance } = await import('../src/video-geo/geo.ts');
  const a0 = turntable(0, 91, 0.5, -30), a1 = turntable(90, 91, 0.5, -30), mid = turntable(45, 91, 0.5, -30);
  assert.ok(Math.abs(a0 - (-30 * Math.PI) / 180) < 1e-9); assert.ok(Math.abs(a1 - a0 - Math.PI) < 1e-9); assert.ok(Math.abs(mid - (a0 + a1) / 2) < 1e-9);
  assert.ok(fitDistance(2) > fitDistance(1)); assert.ok(Math.abs(fitDistance(1, 30, 1) - 1 / Math.sin((15 * Math.PI) / 180)) < 1e-9);
});

import { surfaceMesh, orbitPos, rampColor } from '../src/video-geo/surface-math.ts';
import { simulate } from '../src/video-geo/physics-sim.ts';

test('surface mesh: grid size, height scale, colour ramp ends', () => {
  const m = surfaceMesh((x, y) => x * y, [-1, 1], [-1, 1], 4, 0.5, ['#000000', '#ffffff']);
  assert.equal(m.pos.length, 25 * 3); assert.equal(m.idx.length, 4 * 4 * 6);
  assert.equal(m.zMax, 0.5); assert.equal(m.zMin, -0.5);
  assert.deepEqual(rampColor(['#000000', '#ffffff'], 1), [1, 1, 1]);
  const p = orbitPos(90, 0, 10); assert.ok(Math.abs(p[0] - 10) < 1e-9 && Math.abs(p[2]) < 1e-9, 'phi 90 = level with the plane');
});

test('physics: a dropped ball lands on the floor, and two runs give identical frames', async () => {
  const spec = { bodies: [{ id: 'ball', shape: 'ball' as const, size: [0.5], pos: [0, 4, 0] as [number, number, number], bounce: 0.2 }, { id: 'box', shape: 'box' as const, size: [1, 1, 1], pos: [0.3, 6, 0] as [number, number, number], rot: [20, 10, 0] as [number, number, number], from: 15 }] };
  const a = await simulate(spec, 120, 30), b = await simulate(spec, 120, 30);
  assert.deepEqual(Array.from(a.ball), Array.from(b.ball)); assert.deepEqual(Array.from(a.box), Array.from(b.box));
  const y = a.ball[119 * 7 + 1]; assert.ok(Math.abs(y - 0.5) < 0.05, `ball rests on the floor (y = ${y})`);
  assert.equal(a.box[0 * 7 + 1], 6, 'before it appears the box holds its start pose');
});
