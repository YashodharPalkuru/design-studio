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
