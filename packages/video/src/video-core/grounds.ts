// Grounds: the backgrounds a scene can sit on. Videos change ground between sections (video-platform variety gate);
// websites keep Monodot's single neutral ground.
//
// The brand core (accent red, ink, fonts, sizes, strokes, motion) never changes with the ground. A ground may only
// change the GROUND_KEYS below. Two documented exceptions: the `accent` ground is the red itself, so its signal colour
// becomes ink and its text white (ACCENT_GROUND_KEYS). test/grounds.test.ts enforces both rules.
import { color, type ColorSet, type Mode } from './tokens.ts';

/** Colour keys a ground may set. Everything else is brand core. */
export const GROUND_KEYS = ['bg', 'surface', 'surface2', 'line', 'lineStrong', 'dot'] as const;
/** Extra keys the accent ground (a full red field) may set, so text and the signal stay visible on red. */
export const ACCENT_GROUND_KEYS = ['ink', 'ink2', 'ink3', 'accent', 'accentText', 'accentSoft', 'onAccent'] as const;

/** Background texture drawn by <Ground>. `none` = flat colour (media or a full-bleed field fills the frame). */
export type Texture = 'dots' | 'grid' | 'circuit' | 'grain' | 'none';

export type GroundDef = {
  /** Light or dark palette underneath: decides ink colours and shadows. */
  base: Mode;
  /** Default texture for this ground. */
  texture: Texture;
  /** Ground for cards (<OnCard>) on this ground. Unset = same ground. The red field uses white cards with dark text. */
  card?: 'light' | 'paper' | 'ink' | 'blueprint' | 'deep' | 'photo';
  /** Overrides of the base palette (GROUND_KEYS only, plus ACCENT_GROUND_KEYS on `accent`). */
  colors?: Partial<ColorSet>;
  /** When to use it: one line for the visuals skill. */
  use: string;
};

export const grounds = {
  light: { base: 'light', texture: 'dots', use: 'Default light ground (Monodot off-white). Calm explanation.' },
  paper: {
    base: 'light', texture: 'dots',
    colors: { bg: '#F8EFDC', surface: '#FFFFFF', surface2: '#F0E6D0', line: '#E3D7BF', lineStrong: '#857A64', dot: 'rgba(90,60,20,0.2)' },
    use: 'Warm cream paper (clearly warmer than light). Main teaching ground: words, cards, diagrams, treated photos and cutouts.',
  },
  ink: { base: 'dark', texture: 'dots', use: 'Near-black. Hooks, tension, space and night scenes, big numbers.' },
  accent: {
    base: 'dark', texture: 'none', card: 'light',
    colors: {
      // Red has a narrow readable band: white needs L <= 0.18, black needs L >= 0.13. Cards stay inside it.
      bg: '#D02A06', surface: '#D42E0A', surface2: '#C62805', line: '#E0573A', lineStrong: '#FFD6CB', dot: 'rgba(255,255,255,0.16)',
      ink: '#FFFFFF', ink2: '#FFF1ED', ink3: '#FFE0D8', accent: '#000000', accentText: '#000000', accentSoft: '#8F1C04', onAccent: '#FFFFFF',
    },
    use: 'Full red field. At most one or two beats per video: the thesis, the twist, a section title.',
  },
  blueprint: {
    base: 'dark', texture: 'grid',
    colors: { bg: '#0E1A2B', surface: '#14233A', surface2: '#132236', line: '#22385A', lineStrong: '#5F7899', dot: 'rgba(140,180,230,0.16)' },
    use: 'Navy engineering grid. Mechanisms, cutaways, measurements, how a part is built.',
  },
  deep: {
    base: 'dark', texture: 'circuit',
    colors: { bg: '#1C0B08', surface: '#2E140E', surface2: '#361711', line: '#3A1A13', lineStrong: '#925D52', dot: 'rgba(255,120,90,0.14)' },
    use: 'Dark red with circuit traces. Electronics, computing, data, "inside the machine".',
  },
  photo: { base: 'dark', texture: 'none', use: 'The scene fills the frame with treated media (photo, b-roll, map). Colours are the dark palette for overlays.' },
} as const satisfies Record<string, GroundDef>;

/** Old names that draw the same ground. `dark` was pixel-identical to `ink` (design audit 12 Dec): one ground, two names. */
export const GROUND_ALIASES = { dark: 'ink' } as const;
type Alias = keyof typeof GROUND_ALIASES;

export type GroundName = keyof typeof grounds | Alias;
/** Distinct grounds (aliases left out), for sheets, tests and the variety gate. */
export const GROUND_NAMES = Object.keys(grounds) as Array<keyof typeof grounds>;

export const isGround = (g: unknown): g is GroundName => typeof g === 'string' && (g in grounds || g in GROUND_ALIASES);
/** The ground an alias stands for (`dark` -> `ink`); other names unchanged. */
export const canonicalGround = <T extends string>(g: T): T | 'ink' => ((GROUND_ALIASES as Record<string, string>)[g] ?? g) as T | 'ink';

/** Palette for a ground: base mode colours, then brand colours, then the ground's own keys. */
export function resolveGround(name: GroundName, brand?: Partial<ColorSet>): { mode: Mode; texture: Texture; colors: ColorSet; card?: GroundName } {
  const g: GroundDef = grounds[canonicalGround(name) as keyof typeof grounds];
  return { mode: g.base, texture: g.texture, colors: { ...color[g.base], ...brand, ...g.colors } as ColorSet, card: g.card };
}

/** Ground a card sits in on this ground (itself unless the ground says otherwise). */
export const cardGround = (name: GroundName): GroundName => (grounds[canonicalGround(name) as keyof typeof grounds] as GroundDef).card ?? name;

/** light/dark of a ground, for renderers that only know two themes. */
export const groundMode = (name: string): Mode | undefined => (isGround(name) ? grounds[canonicalGround(name) as keyof typeof grounds].base : undefined);
