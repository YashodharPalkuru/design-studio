// Pure maths for the GPS scenes (no React), so Node tests can import it.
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
/** GPS orbit radius in Earth radii: 26,560 km / 6,371 km. */
export const GPS_ORBIT_R = 26560 / 6371;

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

/** @deprecated Use mapStyle({ tiles }). Monodot dark greys; kept until 0.3. */
export const monodotMapStyle = (tiles = 'https://tiles.openfreemap.org/planet') => mapStyle({ tiles });

/** lat/lng (degrees) -> point on a sphere of radius r, matching three's SphereGeometry UVs for an equirectangular map. */
export function latLngToVec(lat: number, lng: number, r = 1) {
  const phi = ((lng + 180) / 360) * 2 * Math.PI, theta = (90 - lat) * DEG;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r, Math.sin(phi) * Math.sin(theta) * r);
}

/** Simplified GPS constellation: 6 planes at 55°, 5 satellites each (about the real 31). */
export const ORBIT = { planes: 6, perPlane: 5, inclination: 55 * DEG, phase: 15 * DEG } as const;

/** Position of satellite k in plane p at orbit angle u (radians). */
export function satPos(p: number, k: number, u: number, r = GPS_ORBIT_R) {
  const raan = p * (2 * Math.PI / ORBIT.planes);
  const m = u + k * (2 * Math.PI / ORBIT.perPlane) + p * ORBIT.phase;
  const v = new THREE.Vector3(Math.cos(m) * r, 0, Math.sin(m) * r);
  v.applyAxisAngle(new THREE.Vector3(1, 0, 0), ORBIT.inclination);
  v.applyAxisAngle(new THREE.Vector3(0, 1, 0), raan);
  return v;
}

/** The n satellites above the receiver's horizon, nearest first. */
export function visibleSats<T extends { v: THREE.Vector3 }>(sats: T[], receiver: THREE.Vector3, n = 4): T[] {
  return sats.filter((s) => s.v.clone().sub(receiver).dot(receiver) > 0).sort((a, b) => a.v.distanceTo(receiver) - b.v.distanceTo(receiver)).slice(0, n);
}
