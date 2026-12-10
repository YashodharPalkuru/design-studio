// Map data shape written by scripts/bit-maps/build.py. Coordinates are SVG user units in viewBox space.
export type MapRegion = {
  id: string; // ISO 3166-2, e.g. IN-TG, US-TX
  abbr: string;
  kind: 'state' | 'ut' | 'district';
  name: { en: string; hi: string; te: string };
  bbox: [number, number, number, number]; // x, y, w, h (main polygons)
  label: [number, number]; // pole of inaccessibility of the largest polygon
  d: string;
};
export type MapProjection =
  | { type: 'conicEqualArea'; lon0: number; parallels: [number, number]; center: [number, number]; k: number; tx: number; ty: number }
  | { type: 'albersUsa'; k: number; tx: number; ty: number };
export type MapData = {
  id: 'india' | 'us';
  viewBox: [number, number, number, number];
  projection: MapProjection;
  source: string;
  regions: MapRegion[];
  outline?: string;
  context: Array<{ id: string; d: string }>;
  checks: Array<{ name: string; lon: number; lat: number; region: string; x: number; y: number }>;
  notes: string[];
};
