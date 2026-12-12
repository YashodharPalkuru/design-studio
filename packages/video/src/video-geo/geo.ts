// Pure maths for the geo scenes (no React), so Node tests can import it.
import * as THREE from 'three';

const DEG = Math.PI / 180;

/** Phone geometry shared by Phone and anything on its screen: metal frame, glass bezel, display size and radii. */
export function phoneGeometry(w: number, h: number) {
  const frame = Math.max(3, Math.round(w * 0.014));
  const bezel = Math.round(w * 0.034);
  const inset = frame + bezel;
  const r = Math.round(w * 0.15);
  return { frame, bezel, inset, r, sr: Math.max(8, r - inset), sw: w - 2 * inset, sh: h - 2 * inset };
}

/** Metres per CSS pixel at a latitude and zoom (MapLibre uses 512 px tiles). */
export const metersPerPixel = (lat: number, zoom: number) => (40075016.686 * Math.cos(lat * DEG)) / (512 * Math.pow(2, zoom));

export const OSM_ATTRIBUTION = '© OpenStreetMap contributors · OpenFreeMap';
export const EARTH_CREDIT = 'Earth: NASA Blue Marble';

/** Colours of a MapLibre street map. Defaults = Monodot dark greys. */
export type MapPalette = { bg: string; park: string; landcover: string; water: string; building: string; buildingLine: string; roadMinor: string; roadMid: string; roadMajor: string; rail: string };
export const MONO_DARK_MAP: MapPalette = { bg: '#151515', park: '#1b1b1b', landcover: '#181818', water: '#000000', building: '#202020', buildingLine: '#2c2c2c', roadMinor: '#2e2e2e', roadMid: '#444444', roadMajor: '#6a6a6a', rail: '#333333' };

/** MapLibre style: OpenFreeMap vector tiles (OpenStreetMap, ODbL), no labels, in the given palette (a channel's brand). */
export const mapStyle = ({ tiles = 'https://tiles.openfreemap.org/planet', colors = {} }: { tiles?: string; colors?: Partial<MapPalette> } = {}) => {
  const c = { ...MONO_DARK_MAP, ...colors };
  return {
  version: 8 as const,
  sources: { omt: { type: 'vector' as const, url: tiles } },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': c.bg } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': c.park } },
    { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', paint: { 'fill-color': c.landcover, 'fill-opacity': 0.6 } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': c.water } },
    { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': c.building, 'fill-outline-color': c.buildingLine } },
    { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track', 'path']]],
      paint: { 'line-color': c.roadMinor, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, 0.5, 17, 7] } },
    { id: 'road-mid', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary']]],
      paint: { 'line-color': c.roadMid, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 0.8, 17, 12] } },
    { id: 'road-major', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
      paint: { 'line-color': c.roadMajor, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 8, 1, 17, 16] } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': c.rail, 'line-width': 1.5, 'line-dasharray': [3, 3] } },
  ],
  };
};

/** lat/lng (degrees) -> point on a sphere of radius r, matching three's SphereGeometry UVs for an equirectangular map. */
export function latLngToVec(lat: number, lng: number, r = 1) {
  const phi = ((lng + 180) / 360) * 2 * Math.PI, theta = (90 - lat) * DEG;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}

/** Paper-ground street map: warm off-white land, grey roads, ink water. Pairs with the `paper` ground. */
export const MONO_PAPER_MAP: MapPalette = { bg: '#F8EFDC', park: '#EFE6D0', landcover: '#F3EAD6', water: '#D9CFB8', building: '#EDE3CC', buildingLine: '#D9CDB2', roadMinor: '#FFFFFF', roadMid: '#FFFFFF', roadMajor: '#B9AE96', rail: '#A89D86' };

const TILE = 512;
/** Web-mercator world position (0..1 on both axes) of a [lng, lat]. */
export const mercator = ([lng, lat]: [number, number]): [number, number] => {
  const s = Math.sin(Math.max(-85.0511, Math.min(85.0511, lat)) * DEG);
  return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
};
const unmercator = ([x, y]: [number, number]): [number, number] => [(x - 0.5) * 360, (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI];

/**
 * Camera for a zoom-in (or out) between two views at progress p (0..1, already eased). Zoom changes linearly (that is
 * a steady perceived speed); the centre moves in screen space, so the target glides to the middle instead of rushing
 * there in the first frames (a plain lng/lat lerp does that when the zoom range is large).
 */
export function flyCamera(from: { center: [number, number]; zoom: number }, to: { center: [number, number]; zoom: number }, p: number) {
  const zoom = from.zoom + (to.zoom - from.zoom) * p; const a = mercator(from.center), b = mercator(to.center);
  const k0 = 2 ** from.zoom, k1 = 2 ** to.zoom, k = 2 ** zoom;
  // Offset of the target from the centre in screen units shrinks linearly: 1 at the start, 0 at the end.
  const w = k1 === k0 ? p : 1 - ((1 - p) * k0) / k;
  return { center: unmercator([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]), zoom };
}

/** Screen position (px from the map box's top-left) of a [lng, lat] for a north-up, unpitched camera. */
export function projectToScreen(lngLat: [number, number], camera: { center: [number, number]; zoom: number }, width: number, height: number): [number, number] {
  const scale = TILE * 2 ** camera.zoom; const c = mercator(camera.center), m = mercator(lngLat);
  return [width / 2 + (m[0] - c[0]) * scale, height / 2 + (m[1] - c[1]) * scale];
}

/** Turntable angle (radians) at a frame: `turns` full turns over the scene, starting at `from` degrees. Linear: a turntable does not ease. */
export const turntable = (frame: number, total: number, turns = 0.5, from = -30) => from * DEG + (frame / Math.max(1, total - 1)) * turns * 2 * Math.PI;
/** Camera distance that fits a sphere of radius r in a vertical field of view (degrees) with `margin` (1.2 = 20% air). */
export const fitDistance = (r: number, fov = 30, margin = 1.25) => (r * margin) / Math.sin((fov * DEG) / 2);
