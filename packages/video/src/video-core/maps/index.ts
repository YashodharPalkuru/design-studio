import india from './data/india.ts';
import us from './data/us.ts';
import type { MapData } from './types.ts';
/** Built-in maps (india, us) plus any added with registerMap(). */
export const MAPS: Record<string, MapData> = { india, us };
/** Add or replace a map (same shape as scripts/maps/build.py writes). Call before rendering, e.g. in the Remotion entry. */
export function registerMap(map: MapData) { MAPS[map.id] = map; }
export * from './types.ts';
export { project, projector, focusBox } from './projection.ts';
export { findRegion, findRegionId } from './find.ts';
