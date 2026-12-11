// Public entry of @studio/monodot-video (published as @<owner>/monodot-video).
// Scope: tokens, theme, fonts, provider + timing hooks, components, motion, icons, diagram parts.
// Storyboard engine, templates, thumbnails, maps, maths, audio and branding stay repo-only for now.
export * as tokens from './tokens.ts';
export { color, family, numberFace, script, type, space, radius, stroke, shadow, motion, avatar } from './tokens.ts';
export type { Mode, Lang, ColorSet, TypeName, EaseName, SpringName } from './tokens.ts';
export { buildBitTheme, fontStacks, type BitTheme, type TextStyle } from './theme.ts';
export { BitProvider, useBit, useStart, useProgress, useSpring, useEnter, type At } from './context.tsx';
export { loadBitFonts, fontFiles, type FontFile } from './fonts.ts';
export * from './geometry.ts';
export * from './components/index.ts';
export * from './motion/index.ts';
export { Icon, type IconTone } from './icons/Icon.tsx';
export { ICONS, ICON_NAMES, CATEGORIES, iconSvg, type IconName, type IconDef, type Category } from './icons/library.ts';
export { Layers, SignalWave, Flow, Circuit, Pipes, CrossSection, Cutaway, Split, ZoomIn } from './diagrams/parts.tsx';
export type { LayerItem, FlowPath, FlowPart, Ring, SplitSide } from './diagrams/parts.tsx';
