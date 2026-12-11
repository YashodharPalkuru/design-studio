// Storyboard schema (zod 4). One file holds a whole video in en + hi + te; the `lang` prop picks one at render.
// Export to JSON Schema: npm run bit:schema  → schema/storyboard.schema.json (editor autocomplete + CI validation).
import { z } from 'zod';
import { EXPRESSIONS, OUTFITS, POSE_NAMES } from '../avatar/rig.ts';
import { TRANSITIONS } from '../../video-core/motion/transitions.ts';
import { CAPTION_STYLES } from '../../video-core/captions/style.ts';
import { ICON_NAMES } from '../../video-core/icons/library.ts';
import { WAVES } from '../../video-core/diagrams/math.ts';
import { numberMapProps } from '../../video-core/data-viz/schema.ts';
import { mathProps } from './math-schema.ts';

export const LANGS = ['en', 'hi', 'te'] as const;
export const Lang = z.enum(LANGS);

/** Text in all three languages. hi/te drafts need native review before a real upload. */
export const L = z.object({ en: z.string().min(1), hi: z.string().min(1), te: z.string().min(1) }).describe('Same text in English, Hindi, Telugu').meta({ id: 'L' });
/** On-screen strings may be plain (same in every language: numbers, names) or localized. */
export const Text = z.union([z.string(), L]).meta({ id: 'Text' });

const At = z.union([z.string().describe('voice cue id from {{cue}} in narration'), z.number().describe('delay in ms from scene start')]).meta({ id: 'At' }).optional();
const Box = z.object({ x: z.number().optional(), y: z.number().optional(), w: z.number().optional(), h: z.number().optional() }).describe('1080-reference px; omit = safe area').meta({ id: 'Box' }).optional();
const Pt = z.object({ x: z.number(), y: z.number() });
const Pose = z.enum(POSE_NAMES);
const IconName = z.enum(ICON_NAMES as [string, ...string[]]).meta({ id: 'IconName' });
const Expression = z.enum(EXPRESSIONS);

const FlowProps = z.object({
  paths: z.array(z.object({ points: z.array(Pt).min(2), highlight: z.boolean().optional(), reverse: z.boolean().optional(), cue: z.string().optional() })).min(1),
  parts: z.array(z.object({ icon: IconName, x: z.number(), y: z.number(), size: z.number().optional(), label: Text.optional(), labelDx: z.number().optional(), labelDy: z.number().optional(), cue: z.string().optional() })).optional(),
  flow: z.union([z.boolean(), z.string(), z.number()]).optional().describe('false = no flow; cue id or ms = start flowing then'), speed: z.number().optional(), at: At,
});
const SplitSide = z.object({ title: Text, icon: IconName.optional(), value: Text.optional(), text: Text.optional() });

const PropsRaw = {
  Title: z.object({ kicker: Text.optional(), text: Text.optional(), accent: Text.optional(), size: z.enum(['h1', 'h2', 'h3']).optional(), align: z.enum(['left', 'center']).optional(), at: At, box: Box }),
  BigNumber: z.object({ value: z.number(), from: z.number().optional(), decimals: z.number().int().min(0).max(3).optional(), prefix: Text.optional(), suffix: Text.optional(), label: Text.optional(), accent: z.boolean().optional(), size: z.enum(['number', 'numberS']).optional(), align: z.enum(['left', 'center']).optional(), at: At, box: Box }),
  LowerThird: z.object({ label: Text.optional(), text: Text.optional(), at: At, box: Box }),
  Chip: z.object({ text: Text, tone: z.enum(['neutral', 'accent', 'inverse']).optional(), x: z.number().optional(), y: z.number().optional(), at: At }),
  Arrow: z.object({ from: Pt, to: Pt, bend: z.number().optional(), tone: z.enum(['ink', 'accent', 'muted']).optional(), weight: z.enum(['hair', 'thin', 'base', 'bold']).optional(), at: At }),
  Timeline: z.object({
    events: z.array(z.object({ at: z.number(), year: z.string().optional(), label: Text, sub: Text.optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(1),
    from: z.number().optional(), to: z.number().optional(), tickStep: z.number().positive().optional(), title: Text.optional(), at: At, box: Box,
  }),
  BarChart: z.object({
    bars: z.array(z.object({ label: Text, value: z.number().positive(), display: Text.optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(1),
    scale: z.enum(['linear', 'log']).optional(), title: Text.optional(), note: Text.optional(), at: At, box: Box,
  }),
  Diagram: z.object({
    nodes: z.array(z.object({ id: z.string(), label: Text, sub: Text.optional(), x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().optional(), h: z.number().optional(), shape: z.enum(['box', 'circle', 'pill']).optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(1),
    edges: z.array(z.object({ from: z.string(), to: z.string(), label: Text.optional(), bend: z.number().optional(), highlight: z.boolean().optional(), dashed: z.boolean().optional(), cue: z.string().optional() })).optional(),
    at: At, box: Box,
  }),
  Avatar: z.object({
    pose: Pose.optional(), poses: z.array(z.object({ pose: Pose, at: At })).optional(),
    expression: Expression.optional().describe('default: the pose\'s own face'), expressions: z.array(z.object({ expression: Expression, at: At })).optional(),
    outfit: z.enum(OUTFITS).optional(), look: z.string().optional().describe('face + hair parts preset id (avatar/rig.ts LOOKS)'),
    talk: z.union([z.boolean(), z.literal('voice')]).optional().describe("'voice' = lip flap while this scene's words are spoken"),
    x: z.number().optional(), y: z.number().optional(), height: z.number().optional(), facing: z.enum(['left', 'right']).optional(), src: z.string().optional().describe('image mode: file in public/ or https URL'), badge: z.boolean().optional(), at: At,
  }),
  PointerHand: z.object({ x: z.number(), y: z.number(), angle: z.number().optional().describe('0 = points right, 90 = down'), size: z.number().optional(), tap: z.boolean().optional(), at: At }),
  Lanes: z.object({ lanes: z.array(z.object({ label: Text, items: z.array(z.object({ label: Text, span: z.number().positive().optional(), highlight: z.boolean().optional(), cue: z.string().optional() })) })).min(1), at: At, box: Box }),
  Rows: z.object({ rows: z.array(z.object({ label: Text, value: Text.optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(1), title: Text.optional(), at: At, box: Box }),
  Breath: z.object({ text: Text.optional(), at: At, box: Box }),
  Caption: z.object({ text: Text.optional(), box: Box }),
  Icon: z.object({ name: IconName, x: z.number().optional(), y: z.number().optional(), size: z.number().optional(), tone: z.enum(['ink', 'muted', 'accent', 'inverse']).optional(), accent: z.boolean().optional(), draw: z.boolean().optional(), at: At }),
  Layers: z.object({ layers: z.array(z.object({ label: Text, sub: Text.optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(1), x: z.number().optional(), y: z.number().optional(), w: z.number().optional(), depth: z.number().optional(), thick: z.number().optional(), gap: z.number().optional(), explode: At, at: At }),
  SignalWave: z.object({ kind: z.enum(WAVES).optional(), compare: z.enum(WAVES).optional(), x: z.number().optional(), y: z.number().optional(), w: z.number().optional(), amp: z.number().optional(), cycles: z.number().optional(), speed: z.number().optional(), label: Text.optional(), axis: z.boolean().optional(), accent: z.boolean().optional(), at: At }),
  Circuit: FlowProps,
  Pipes: FlowProps,
  CrossSection: z.object({ rings: z.array(z.object({ label: Text, highlight: z.boolean().optional(), cue: z.string().optional() })).min(1), x: z.number().optional(), y: z.number().optional(), r: z.number().optional(), shape: z.enum(['circle', 'square']).optional(), at: At }),
  Cutaway: z.object({ title: Text.optional(), parts: z.array(z.object({ icon: IconName, label: Text.optional(), highlight: z.boolean().optional() })).min(1), x: z.number().optional(), y: z.number().optional(), w: z.number().optional(), h: z.number().optional(), open: At, at: At }),
  Split: z.object({ left: SplitSide, right: SplitSide, y: z.number().optional(), h: z.number().optional(), at: At }),
  ZoomIn: z.object({ icon: IconName, zoomIcon: IconName, x: z.number().optional(), y: z.number().optional(), size: z.number().optional(), focus: z.object({ dx: z.number(), dy: z.number(), r: z.number() }).optional(), to: z.object({ x: z.number(), y: z.number(), r: z.number() }).optional(), label: Text.optional(), at: At }),
  // Scene templates (templates/scenes.tsx). Timeline template = Timeline above.
  ColdOpen: z.object({ text: Text.optional(), accent: Text.optional(), kicker: Text.optional(), icon: IconName.optional(), inverse: z.boolean().optional(), at: At }),
  Hook: z.object({ question: Text.optional(), accent: Text.optional(), promises: z.array(z.union([Text, z.object({ text: Text, cue: z.string().optional() })])).min(1).max(3), label: Text.optional(), icon: IconName.optional(), at: At }),
  Steps: z.object({ title: Text.optional(), steps: z.array(z.object({ icon: IconName, label: Text, sub: Text.optional(), cue: z.string().optional() })).min(2).max(4), stepLabel: Text.optional(), at: At }),
  MythFact: z.object({ myth: Text, fact: Text, icon: IconName.optional(), reveal: At, mythLabel: Text.optional(), factLabel: Text.optional(), at: At }),
  Compare: z.object({ a: z.object({ title: Text, icon: IconName.optional() }), b: z.object({ title: Text, icon: IconName.optional() }), rows: z.array(z.object({ label: Text, a: Text, b: Text, win: z.enum(['a', 'b']).optional(), cue: z.string().optional() })).min(1).max(5), vsLabel: Text.optional(), at: At }),
  Recap: z.object({ title: Text.optional(), points: z.array(z.union([Text, z.object({ text: Text, icon: IconName.optional(), cue: z.string().optional() })])).min(1).max(5), at: At }),
  Outro: z.object({ text: Text.optional(), accent: Text.optional(), next: Text.optional(), handle: z.string().optional(), subscribeLabel: Text.optional(), nextLabel: Text.optional(), guides: z.boolean().optional().describe('dashed end-screen slots (preview only)'), at: At }),
  ...mathProps({ Text, At }), // Equation, Graph, Morph, VectorPlane, Brace, Angle, Dimension (src/video-math)
  ...numberMapProps({ Text, At, Box }), // Counter, BigReveal, UnitConvert, ScaleLadder, Map (src/video-core/data-viz)
  Sources: z.object({
    title: Text.optional(), note: Text.optional(),
    more: Text.optional().describe('Footer word after the count of sources not shown (evidence variant)'),
    variant: z.enum(['evidence', 'index', 'list']).optional().describe('evidence (default): up to 3 documents with the quote highlighted; index: count + publishers; list: numbered list'),
    items: z.array(z.object({ publisher: z.string(), title: z.string(), url: z.string().optional(), quote: z.string().optional(), type: z.enum(['primary', 'secondary', 'tertiary']).optional() })).min(1).describe('From the claims sheet: npm run bit:facts -- sources <story>'),
    at: At, box: Box,
  }),
  Cite: z.object({ text: Text.describe('Claim onScreenCite, e.g. "Source: Intel"'), at: At, box: Box }),
} as const;
/** Same schemas, registered with ids so the JSON Schema has one $defs entry per component. */
export const Props = Object.fromEntries(Object.entries(PropsRaw).map(([k, v]) => [k, v.meta({ id: `${k}Props` })])) as unknown as typeof PropsRaw;
export type ComponentName = keyof typeof Props;
export const COMPONENTS = Object.keys(Props) as ComponentName[];

const layer = <K extends ComponentName>(k: K) => z.object({ component: z.literal(k), props: Props[k] });
export const Layer = z.discriminatedUnion('component', COMPONENTS.map(layer) as unknown as [ReturnType<typeof layer>, ...ReturnType<typeof layer>[]]);

/** Script skeleton beats, in order (see src/bit/script/script-template.md). */
export const SECTIONS = ['cold_open', 'primer', 'problem', 'mechanism', 'history', 'twist', 'big_picture', 'close', 'sources'] as const;

export const Motion = z.object({
  enter: z.enum(['fade', 'rise', 'cut']).default('fade'),
  exit: z.enum(['fade', 'cut']).default('fade'),
  camera: z.enum(['push', 'static']).default('push').describe('slow push-in over the scene'),
  transition: z.enum(TRANSITIONS).optional().describe('Signature transition into the next scene (overrides this exit and the next enter). See docs/bit-explorer.md#motion'),
}).default({ enter: 'fade', exit: 'fade', camera: 'push' });

// Sound (optional; old storyboards stay valid). Built-in ids come from src/bit/audio (npm run bit:audio); other values are files in public/.
const SoundRef = z.string().min(1).describe('built-in: click | tick | pop | whoosh (sfx), focus | curious | build (beds); or a file in public/ (log third-party files in NOTICE.md)');
export const Sfx = z.object({ sound: SoundRef, at: At, gain: z.number().max(0).optional().describe('dB; default per sound in audio/mix.ts') }).meta({ id: 'Sfx' });
export const Music = z.object({
  bed: SoundRef,
  under: z.number().max(0).optional().describe('dB while voice is audible (default -18)'),
  open: z.number().max(0).optional().describe('dB with no voice (default -8)'),
  duck: z.boolean().optional().describe('duck under voice (default true)'),
  fadeIn: z.number().min(0).optional().describe('ms'), fadeOut: z.number().min(0).optional().describe('ms'),
}).meta({ id: 'Music' });

const SceneBase = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'kebab-case id'),
  section: z.enum(SECTIONS).optional().describe('Script beat (bit-explorer-script skeleton); the fact checker uses it for hook and structure checks'),
  narration: L.describe('Voice-over. Mark sync points inline with {{cueId}}; stripped before TTS and captions.'),
  text: L.optional().describe("Main on-screen text; becomes the component's text prop (label for BigNumber)"),
  layers: z.array(Layer).default([]).describe('Extra components over the main one (Avatar, LowerThird, Chip, Arrow...)'),
  motion: Motion,
  duration: z.number().positive().optional().describe('Seconds. Minimum length; with voice the scene is at least as long as its narration'),
  captions: z.union([z.boolean(), z.enum(CAPTION_STYLES)]).default(false).describe('Burn narration in as captions: true = karaoke on vertical, standard on landscape; or a style name. Long videos upload .srt instead'),
  sfx: z.array(Sfx).optional().describe('Sound effects; at = voice cue id or ms from scene start'),
  music: z.enum(['on', 'open', 'off']).optional().describe("Music bed in this scene: on (ducks under voice, default), open (no duck), off"),
});
const sceneOf = <K extends ComponentName>(k: K) => SceneBase.extend({ component: z.literal(k), props: Props[k] });
const cueList = (txt: string) => [...txt.matchAll(/\{\{([a-z0-9-]+)\}\}/g)].map((m) => m[1]).sort().join(',');
export const Scene = z.discriminatedUnion('component', COMPONENTS.map(sceneOf) as unknown as [ReturnType<typeof sceneOf>, ...ReturnType<typeof sceneOf>[]])
  .superRefine((s, ctx) => {
    for (const lang of ['hi', 'te'] as const) if (cueList(s.narration[lang]) !== cueList(s.narration.en)) ctx.addIssue({ code: 'custom', path: ['narration', lang], message: `cue markers differ from en (${cueList(s.narration.en) || 'none'})` });
    const cues = new Set(cueList(s.narration.en).split(','));
    (s.sfx ?? []).forEach((x, i) => { if (typeof x.at === 'string' && !cues.has(x.at)) ctx.addIssue({ code: 'custom', path: ['sfx', i, 'at'], message: `cue "${x.at}" is not in the narration` }); });
  });

export const Story = z.object({
  $schema: z.string().optional(),
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: L,
  fps: z.number().int().default(30),
  format: z.enum(['landscape', 'vertical']).default('landscape'),
  mode: z.enum(['light', 'dark']).default('light'),
  voice: z.object({ en: z.string().optional(), hi: z.string().optional(), te: z.string().optional() }).default({}).describe('Timing JSON per language, path in public/ (see voice.ts)'),
  music: Music.optional().describe('Music bed under the whole video (loops), ducked under voice'),
  scenes: z.array(Scene).min(1),
}).superRefine((s, ctx) => {
  const seen = new Set<string>();
  s.scenes.forEach((sc, i) => { if (seen.has(sc.id)) ctx.addIssue({ code: 'custom', path: ['scenes', i, 'id'], message: `duplicate id ${sc.id}` }); seen.add(sc.id); });
});

export type StoryT = z.infer<typeof Story>;
export type SceneT = z.infer<typeof Scene>;
export type LangT = z.infer<typeof Lang>;

export const CUE = /\{\{([a-z0-9-]+)\}\}/g;
/** Narration without {{cue}} markers, for TTS and captions. */
export const speakable = (s: string) => s.replace(CUE, '').replace(/\s{2,}/g, ' ').trim();

/** Replace every {en,hi,te} object in a props tree with the string for `lang`. */
export function localize<T>(v: T, lang: LangT): T {
  if (Array.isArray(v)) return v.map((x) => localize(x, lang)) as T;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.en === 'string' && typeof o.hi === 'string' && typeof o.te === 'string' && Object.keys(o).length === 3) return o[lang] as T;
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, localize(x, lang)])) as T;
  }
  return v;
}

export function toJsonSchema() {
  return z.toJSONSchema(Story, { io: 'input', unrepresentable: 'any' });
}
