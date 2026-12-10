export interface SeriesStyle { color: string; dash: string | undefined; marker: 'circle' | 'square' | 'triangle' | 'diamond' | 'cross' | 'plus' }
export function seriesStyle(i: number): SeriesStyle;
export function monoStyle(i: number): SeriesStyle;
export const highlight: string;
export const other: string;
export function sequential(k: number): string;
export function diverging(v: number, max?: number): string;
export const chrome: { grid: string; axis: string; label: string };
