import india from './data/india.ts';
import us from './data/us.ts';
import type { MapData } from './types.ts';
export const MAPS: Record<'india' | 'us', MapData> = { india, us };
export * from './types.ts';
export { project, projector, focusBox } from './projection.ts';
export { findRegion, findRegionId } from './find.ts';
