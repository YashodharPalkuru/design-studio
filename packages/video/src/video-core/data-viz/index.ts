// Number + map pieces for the storyboard: components by schema name, and the prop each takes a scene's `text` as.
import type React from 'react';
import { BigReveal, Counter, ScaleLadder, UnitConvert } from './numbers.tsx';
import { RegionMap } from '../maps/RegionMap.tsx';
export { NUMBER_MAP_TEXT_PROP } from './schema.ts';
export const NUMBER_MAP_COMPONENTS: Record<'Counter' | 'BigReveal' | 'UnitConvert' | 'ScaleLadder' | 'Map', React.ComponentType<any>> = { Counter, BigReveal, UnitConvert, ScaleLadder, Map: RegionMap };
export * from './format.ts';
export { convert, UNITS } from './units.ts';
export { BigReveal, Counter, ScaleLadder, UnitConvert, RegionMap };
