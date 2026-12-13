// Public entry of @studio/video-core (published as @<owner>/video-core).
// Channel-agnostic Remotion building blocks: tokens, theme, provider + timing hooks, fonts, components,
// motion, icons, diagram parts, numbers, maps, captions. No storyboard engine, avatar, stories or channel copy.
// Maths lives in @studio/video-math. Bit* names are deprecated aliases of the generic ones (removed in 0.3).
export { default as tokens } from './tokens.ts';
export { scriptLang, scriptOf, registerScript, color, family, numberFace, script, type, space, radius, stroke, shadow, motion } from './tokens.ts';
export type { Mode, Lang, ScriptLang, BuiltInScript, ScriptProfile, ColorSet, TypeName, EaseName, SpringName } from './tokens.ts';
export { grounds, GROUND_NAMES, GROUND_KEYS, ACCENT_GROUND_KEYS, isGround, resolveGround, groundMode, cardGround, canonicalGround, GROUND_ALIASES, type GroundName, type GroundDef, type Texture } from './grounds.ts';
export { buildTheme, fontStacks, type VideoTheme, type TextStyle, type FontFamilies } from './theme.ts';
export { VideoProvider, OnCard, useCardColors, useVideo, useStart, useProgress, useSpring, useEnter, type At } from './context.tsx';
export { loadFonts, fontFiles, FONT_DIR, type FontFile } from './fonts.ts';
export * from './geometry.ts';
export * from './components/index.ts';
export * from './motion/index.ts';
export { Icon, type IconTone } from './icons/Icon.tsx';
export { ICONS, ICON_NAMES, CATEGORIES, iconSvg, registerIcons, getIcon, iconNames, type IconName, type IconDef, type ExtraIconDef, type Category } from './icons/library.ts';
export { Layers, SignalWave, Flow, Circuit, Pipes, CrossSection, Cutaway, Split, ZoomIn } from './diagrams/parts.tsx';
export type { LayerItem, FlowPath, FlowPart, Ring, SplitSide } from './diagrams/parts.tsx';
export * from './data-viz/index.ts';
export * from './maps/index.ts';
export * from './captions/index.ts';
export { Photo, Cutout, Broll, Gif, Credit, useTreatment, mediaSrc, type MediaFrame, type KenBurns } from './media/components.tsx';
export { treatment, TREATMENTS, duotoneTables, greyMatrix, scrimFor, type Treatment, type TreatmentDef } from './media/treatments.ts';
export { Media, MediaSplit, FullBleed, PortraitQuote, Callouts, Compare, CardRow, PhotoTimeline, PinBoard, type MediaSpec } from './layouts/index.tsx';
export { Annotate, HandLabel, Puppet, Headline, Grade, headlineWords, LOOKS, PUPPET_ENTERS, type Look, type PuppetEnter } from './rich/components.tsx';
export { handPaths, roughEllipse, roughLine, smooth, monotone, rng, seedOf, boil, tornEdge, pathWeight, HAND_KINDS, type HandKind, type RBox } from './rich/hand.ts';
export { Parallax, LineChart, Pictogram, type ParallaxLayer, type LinePoint } from './rich/scene.tsx';
export { parallaxLayer, depthBlur, niceTicks, plotPoints, pictogramCells, CAMERA_MOVES, type CameraMove } from './rich/depth.ts';
export { Character, PointerHand } from './rich/character.tsx';
export { POSES, POSE_DEFS, POSE_USE, POSE_FACE, EXPRESSIONS, OUTFITS, OUTFIT_TOPICS, PRESENTER_LOOKS, PRESENTER_COLORS, blendPose, blinking, mouthOpen, type PoseName, type Pose, type Expression, type Outfit, type PresenterLook, type HairStyle } from './rich/poses.ts';
export { MeaningStage, MeaningScene, planStage, stageFrames, type StageScene, type StageProps } from './meaning/Stage.tsx';
export { Actor, type ActorKind, type CastMember, type CastMedia } from './meaning/actors.tsx';
export { MEANINGS, GRAMMAR, MIN_FOCUS_GAP, PROP_DEFAULTS, resolveAt, planActs, buildTracks, planRun, sample, sceneOffsets, ease, tremor, type Meaning, type Act, type SceneSpec, type PlannedAct, type Key, type Tracks, type Props, type Word, type EaseKey } from './meaning/grammar.ts';
