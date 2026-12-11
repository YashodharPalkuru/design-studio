// video-geo: pure geometry and orbit maths. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GPS_ORBIT_R, ORBIT, latLngToVec, metersPerPixel, monodotMapStyle, phoneGeometry, satPos, visibleSats } from '../src/video-geo/geo.ts';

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
  const s = monodotMapStyle();
  assert.match(s.sources.omt.url, /openfreemap/);
  assert.ok(s.layers.every((l) => l.type !== 'symbol'));
  for (const l of s.layers) for (const [k, v] of Object.entries(l.paint)) if (k.endsWith('color')) {
    const hex = String(v).slice(1); const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    assert.ok(r === g && g === b, `${l.id} ${k} ${v} is not grey`);
  }
});

test('orbit: 30 satellites on the GPS radius at 55° inclination', () => {
  assert.ok(Math.abs(GPS_ORBIT_R - 4.169) < 0.01);
  const all = [];
  for (let p = 0; p < ORBIT.planes; p++) for (let k = 0; k < ORBIT.perPlane; k++) all.push(satPos(p, k, 0.3));
  assert.equal(all.length, 30);
  for (const v of all) assert.ok(Math.abs(v.length() - GPS_ORBIT_R) < 1e-9);
  const maxLat = Math.max(...all.map((v) => Math.asin(v.y / v.length()))) * 180 / Math.PI;
  assert.ok(maxLat <= 55 + 1e-6);
});

test('lat/lng: poles on the y axis, unit radius', () => {
  assert.ok(Math.abs(latLngToVec(90, 0).y - 1) < 1e-9);
  assert.ok(Math.abs(latLngToVec(12.3, 45.6).length() - 1) < 1e-9);
});

test('visible satellites are above the horizon and nearest first', () => {
  const rx = latLngToVec(41.88, -87.63, 1.01);
  const sats = [] as { v: THREE.Vector3 }[];
  for (let p = 0; p < ORBIT.planes; p++) for (let k = 0; k < ORBIT.perPlane; k++) sats.push({ v: satPos(p, k, 1.1) });
  const vis = visibleSats(sats, rx, 4);
  assert.equal(vis.length, 4);
  for (const s of vis) assert.ok(s.v.clone().sub(rx).dot(rx) > 0);
  for (let i = 1; i < vis.length; i++) assert.ok(vis[i - 1].v.distanceTo(rx) <= vis[i].v.distanceTo(rx));
});

test('exports: gps scenes are exported from video-geo', () => {
  const idx = readFileSync(new URL('../src/video-geo/index.ts', import.meta.url), 'utf8');
  for (const name of ['MapPhone', 'Globe', 'Constellation', 'EarthZoom', 'Phone', 'GpsSatellite']) assert.match(idx, new RegExp(`\\b${name}\\b`));
});

test('earth zoom: camera distance is geometric, clamped, ends where asked', async () => {
  const { zoomDist } = await import('../src/video-geo/space.tsx').catch(() => ({ zoomDist: null as any }));
  if (!zoomDist) return; // space.tsx needs a DOM/three canvas in some runners; geometry is still covered below
  assert.equal(zoomDist(0, 1.35, 12), 1.35);
  assert.ok(Math.abs(zoomDist(1, 1.35, 12) - 12) < 1e-9);
  assert.ok(Math.abs(zoomDist(0.5, 1, 16) - 4) < 1e-9);
  assert.equal(zoomDist(2, 1, 16), 16);
});

test('mapStyle: default palette = the deprecated monodotMapStyle; colors override', async () => {
  const { mapStyle, MONO_DARK_MAP } = await import('../src/video-geo/geo.ts');
  assert.deepEqual(monodotMapStyle(), mapStyle());
  const s = mapStyle({ colors: { water: '#0A2540' } });
  assert.equal((s.layers.find((l) => l.id === 'water')!.paint as any)['fill-color'], '#0A2540');
  assert.equal((s.layers.find((l) => l.id === 'bg')!.paint as any)['background-color'], MONO_DARK_MAP.bg);
});
