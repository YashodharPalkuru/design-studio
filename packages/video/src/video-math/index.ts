// Public entry of @studio/video-math (published as @<owner>/video-math): maths animation on top of @studio/video-core.
export { Equation, Tex } from './Equation.tsx';
export { Axes, Plot, Segment, TrackerDot } from './Graph.tsx';
export { Camera } from './Camera.tsx';
export { Morph } from './Shapes.tsx';
export { VectorPlane, Arrow as VectorArrow } from './VectorPlane.tsx';
export { WarpGrid, type WarpGridProps, type WarpStep, type WarpShape } from './WarpGrid.tsx';
export { warpAt, matMap, type PlaneMap } from './warp.ts';
export { axisTicks, piTex, type TickStep } from './plot.ts';
export { Brace, AngleMark, Dimension } from './Marks.tsx';
export * from './rate.ts';
export { VAR_COLORS } from './colors.ts';
