import type { MapData, MapRegion } from './types.ts';
/** Find a region by ISO id (IN-TG), code (TG, TS) or English name, case-insensitive. */
export function findRegion(map: MapData, key: string): MapRegion | undefined {
  const k = key.trim().toLowerCase();
  return map.regions.find((r) => r.id.toLowerCase() === k) ?? map.regions.find((r) => r.abbr.toLowerCase() === k || r.id.slice(3).toLowerCase() === k) ?? map.regions.find((r) => r.name.en.toLowerCase() === k);
}
export const findRegionId = (map: MapData, key: string) => findRegion(map, key)?.id;
