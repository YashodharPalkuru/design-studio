// Presenter rig: poses, faces, outfits and looks. Pure data + maths (no React), so Node tests can import it.
// The character is an original drawing in code. Coordinates are a 400 × 820 viewBox; feet rest on y ≈ 780.
//
// Arms and legs are two-bone chains. a1 = upper-bone angle from straight down, + = away from the body;
// b = lower-bone absolute angle, same convention. u / f scale the bones (< 1 = foreshortened, i.e. reaching
// toward the camera). Degrees.

export type Hand = 'open' | 'fist' | 'point' | 'thumb' | 'palm';
export type ArmPose = { a1: number; b: number; u?: number; f?: number; hand?: Hand; front?: boolean };
export type LegPose = { a1: number; b: number };
export type Pose = {
  l: ArmPose; r: ArmPose;
  head: number; // head tilt, deg
  lean: number; // whole-body lean, deg
  look?: { x: number; y: number }; // gaze -1..1
  lift?: number; // shoulder shrug, viewBox units
  bounce?: number; // whole-body hop, viewBox units
  legs?: { l: LegPose; r: LegPose };
  wave?: 'l' | 'r'; // this forearm oscillates
};

export const POSES = ['idle', 'wave', 'point', 'pointUp', 'hold', 'explain', 'think', 'shrug', 'cheer', 'thumbsUp', 'oops', 'wow'] as const;
export type PoseName = (typeof POSES)[number];

const STAND = { l: { a1: 3, b: 1 }, r: { a1: 3, b: 1 } };

export const POSE_DEFS: Record<PoseName, Pose> = {
  idle: { l: { a1: 9, b: 3, hand: 'open' }, r: { a1: 9, b: 3, hand: 'open' }, head: 0, lean: 0 },
  wave: { l: { a1: 9, b: 3, hand: 'open' }, r: { a1: 112, b: 172, hand: 'open' }, head: 4, lean: 1, wave: 'r', look: { x: 0.3, y: 0 } },
  point: { l: { a1: 10, b: -6, hand: 'fist' }, r: { a1: 92, b: 94, hand: 'point' }, head: 5, lean: 2, look: { x: 1, y: 0 } },
  pointUp: { l: { a1: 10, b: -6, hand: 'fist' }, r: { a1: 128, b: 148, hand: 'point' }, head: 8, lean: -1, look: { x: 0.7, y: -1 } },
  hold: { l: { a1: 9, b: 3, hand: 'open' }, r: { a1: 30, b: 92, hand: 'open' }, head: 4, lean: 1, look: { x: 1, y: 0.3 } },
  explain: { l: { a1: 28, b: 112, hand: 'open' }, r: { a1: 28, b: 112, hand: 'open' }, head: 0, lean: 0 },
  // Hand on chin, other arm folded under the elbow. Upper arms are foreshortened (elbows come toward camera).
  think: { l: { a1: -6, b: -109, u: 1, hand: 'fist', front: true }, r: { a1: -34, b: 187, u: 0.72, hand: 'fist', front: true }, head: -8, lean: -1, look: { x: -0.6, y: -0.8 } },
  shrug: { l: { a1: 22, b: 96, hand: 'open' }, r: { a1: 22, b: 96, hand: 'open' }, head: -6, lean: 0, lift: 16 },
  cheer: { l: { a1: 150, b: 166, hand: 'fist' }, r: { a1: 150, b: 166, hand: 'fist' }, head: 0, lean: 0, bounce: 14, legs: { l: { a1: 12, b: -6 }, r: { a1: 12, b: -6 } } },
  thumbsUp: { l: { a1: 9, b: 3, hand: 'open' }, r: { a1: 24, b: 168, hand: 'thumb' }, head: 5, lean: 1 },
  oops: { l: { a1: 9, b: 3, hand: 'open' }, r: { a1: 145, b: -150, hand: 'open', front: false }, head: 7, lean: 1, look: { x: -0.4, y: 0.6 } },
  wow: { l: { a1: 28, b: 172, hand: 'open' }, r: { a1: 28, b: 172, hand: 'open' }, head: 0, lean: -2, look: { x: 0, y: -0.2 } },
};

export const RIG = {
  shoulderL: { x: 134, y: 280 }, shoulderR: { x: 266, y: 280 }, upper: 112, fore: 100,
  hipL: { x: 177, y: 514 }, hipR: { x: 223, y: 514 }, thigh: 128, shin: 126,
  head: { x: 200, y: 152 },
} as const;

const rad = (d: number) => (d * Math.PI) / 180;

/** Elbow + hand positions for one arm. side -1 = screen-left, +1 = screen-right. lift raises the shoulder. */
export function armPoints(p: ArmPose, side: -1 | 1, lift = 0) {
  const s0 = side < 0 ? RIG.shoulderL : RIG.shoulderR; const s = { x: s0.x, y: s0.y - lift };
  const U = RIG.upper * (p.u ?? 1), F = RIG.fore * (p.f ?? 1);
  const e = { x: s.x + side * Math.sin(rad(p.a1)) * U, y: s.y + Math.cos(rad(p.a1)) * U };
  const h = { x: e.x + side * Math.sin(rad(p.b)) * F, y: e.y + Math.cos(rad(p.b)) * F };
  return { s, e, h };
}

export function legPoints(p: LegPose, side: -1 | 1) {
  const s = side < 0 ? RIG.hipL : RIG.hipR;
  const k = { x: s.x + side * Math.sin(rad(p.a1)) * RIG.thigh, y: s.y + Math.cos(rad(p.a1)) * RIG.thigh };
  const a = { x: k.x + side * Math.sin(rad(p.b)) * RIG.shin, y: k.y + Math.cos(rad(p.b)) * RIG.shin };
  return { s, k, a };
}

const m = (x: number, y: number, k: number) => x + (y - x) * k;
const mixArm = (x: ArmPose, y: ArmPose, k: number): ArmPose => ({
  a1: m(x.a1, y.a1, k), b: m(x.b, y.b, k), u: m(x.u ?? 1, y.u ?? 1, k), f: m(x.f ?? 1, y.f ?? 1, k),
  hand: k < 0.5 ? x.hand : y.hand, front: k < 0.5 ? x.front : y.front,
});
const mixLeg = (x: LegPose, y: LegPose, k: number): LegPose => ({ a1: m(x.a1, y.a1, k), b: m(x.b, y.b, k) });

/** Blend two poses. Numbers interpolate; hand shape, front/back and wave switch at the midpoint. */
export function blendPose(a: Pose, b: Pose, k: number): Pose {
  const la = a.legs ?? STAND, lb = b.legs ?? STAND;
  return {
    l: mixArm(a.l, b.l, k), r: mixArm(a.r, b.r, k), head: m(a.head, b.head, k), lean: m(a.lean, b.lean, k),
    look: { x: m(a.look?.x ?? 0, b.look?.x ?? 0, k), y: m(a.look?.y ?? 0, b.look?.y ?? 0, k) },
    lift: m(a.lift ?? 0, b.lift ?? 0, k), bounce: m(a.bounce ?? 0, b.bounce ?? 0, k),
    legs: { l: mixLeg(la.l, lb.l, k), r: mixLeg(la.r, lb.r, k) },
    wave: k < 0.5 ? a.wave : b.wave,
  };
}
export const standLegs = STAND;

// ---------- Face ----------

export const EXPRESSIONS = ['neutral', 'smile', 'grin', 'curious', 'surprised', 'concerned'] as const;
export type Expression = (typeof EXPRESSIONS)[number];
type Brow = { dy: number; rot: number }; // dy: up is negative; rot: + = clockwise
export type Face = { brows: { l: Brow; r: Brow }; eyes: 'dot' | 'happy' | 'wide'; mouth: 'soft' | 'smile' | 'grin' | 'side' | 'o' | 'frown' };

export const FACES: Record<Expression, Face> = {
  neutral: { brows: { l: { dy: 0, rot: 0 }, r: { dy: 0, rot: 0 } }, eyes: 'dot', mouth: 'soft' },
  smile: { brows: { l: { dy: -3, rot: -3 }, r: { dy: -3, rot: 3 } }, eyes: 'dot', mouth: 'smile' },
  grin: { brows: { l: { dy: -7, rot: -4 }, r: { dy: -7, rot: 4 } }, eyes: 'happy', mouth: 'grin' },
  curious: { brows: { l: { dy: 2, rot: 7 }, r: { dy: -12, rot: -8 } }, eyes: 'dot', mouth: 'side' },
  surprised: { brows: { l: { dy: -15, rot: -2 }, r: { dy: -15, rot: 2 } }, eyes: 'wide', mouth: 'o' },
  concerned: { brows: { l: { dy: -4, rot: -14 }, r: { dy: -4, rot: 14 } }, eyes: 'dot', mouth: 'frown' },
};

/** Default expression for each pose, used when the storyboard does not name one. */
export const POSE_FACE: Record<PoseName, Expression> = {
  idle: 'neutral', wave: 'smile', point: 'smile', pointUp: 'curious', hold: 'smile', explain: 'neutral', think: 'curious',
  shrug: 'concerned', cheer: 'grin', thumbsUp: 'grin', oops: 'concerned', wow: 'surprised',
};

/** Eyes closed for a 3-frame blink every ~3.4 s (offset so two avatars do not blink together). */
export function blinking(frame: number, fps: number, seed = 0) {
  if (fps < 10) return false; // stills (fps 1) never blink
  const period = Math.round(fps * 3.4); const f = (frame + seed * 17) % period;
  return f >= period - 3;
}

/** Mouth openness 0..1 while speaking. words = [{start,end}] in seconds from scene start. */
export function mouthOpen(frame: number, fps: number, talk: boolean | 'voice', words: Array<{ start: number; end: number }> = []) {
  if (!talk) return 0;
  const s = frame / fps;
  const speaking = talk === true && !words.length ? true : words.some((w) => s >= w.start && s <= w.end);
  if (!speaking) return 0;
  // Two incommensurate sines: reads as syllables without looking like a metronome.
  return Math.max(0, Math.min(1, 0.55 + 0.3 * Math.sin(s * 2 * Math.PI * 4.1) + 0.25 * Math.sin(s * 2 * Math.PI * 6.7 + 1)));
}

// ---------- Outfits + looks ----------

export const OUTFITS = ['casual', 'lab', 'site', 'workshop', 'space'] as const;
export type Outfit = (typeof OUTFITS)[number];
/** Which topics each outfit suits (docs + storyboard hints). */
export const OUTFIT_TOPICS: Record<Outfit, string> = {
  casual: 'default, computing, software, explainers',
  lab: 'chemistry, materials, batteries, semiconductors, biology',
  site: 'civil, bridges, buildings, dams, roads, mining',
  workshop: 'mechanical, engines, manufacturing, electronics bench',
  space: 'aerospace, rockets, satellites, aviation',
};

/**
 * A look = the swappable face + hair parts. The pose and expression rig never changes, so a likeness drawn
 * from a photo is just a new PresenterLook. Hair paths are functions of the head ellipse so they follow tilt and size.
 */
export type HairStyle = 'quiff' | 'crop' | 'wavy' | 'side' | 'bald';
export type PresenterLook = {
  id: string;
  head: { rx: number; ry: number; jaw?: number }; // jaw: 0 round … 1 squarer chin
  hair: HairStyle;
  glasses: 'round' | 'square' | 'none';
  beard: 'none' | 'stubble' | 'short' | 'full';
  moustache: boolean;
  /** viewBox units, + = taller hair */
  hairHeight?: number;
};

export const PRESENTER_LOOKS: Record<string, PresenterLook> = {
  bit: { id: 'bit', head: { rx: 80, ry: 86, jaw: 0.2 }, hair: 'quiff', glasses: 'round', beard: 'none', moustache: false },
  // Variants show the parts kit; a photo-based likeness is added the same way.
  crop: { id: 'crop', head: { rx: 78, ry: 88, jaw: 0.5 }, hair: 'crop', glasses: 'square', beard: 'stubble', moustache: false },
  wavy: { id: 'wavy', head: { rx: 82, ry: 84, jaw: 0.1 }, hair: 'wavy', glasses: 'none', beard: 'short', moustache: true },
  side: { id: 'side', head: { rx: 78, ry: 90, jaw: 0.6 }, hair: 'side', glasses: 'round', beard: 'full', moustache: true },
};

/** When to use each pose (storyboard hints; the platform's library catalogue repeats these). */
export const POSE_USE: Record<PoseName, string> = {
  idle: 'Listening, neutral. Default.', wave: 'Hello and goodbye: the open and the close.', point: 'Points at the thing beside it (set `facing`). "PresenterLook at this".',
  pointUp: 'Points at a title or number above.', hold: 'Palm out, presenting an object or card next to the hand.', explain: 'Both hands out: walking through how it works.',
  think: 'Hand on chin, eyes up. Asking the question.', shrug: 'Palms out. Nobody knows; a trade-off.', cheer: 'Arms up, a hop. It worked; the payoff.',
  thumbsUp: 'Approval, a correct answer.', oops: 'Hand behind the head. The mistake, the bad idea.', wow: 'Hands up, eyes wide. The twist, a big number.',
};

/** Figure colours per mode (Monodot neutrals; the badge takes the accent). Dark grounds: light figure, dark features, so the face reads. */
export const PRESENTER_COLORS = {
  light: { body: '#000000', skin: '#FFFFFF', line: '#000000', hair: '#000000', coat: '#FFFFFF', pants: '#555555', shoe: '#000000', tape: '#8C8C8C' },
  dark: { body: '#E8E8E8', skin: '#FFFFFF', line: '#111111', hair: '#8C8C8C', coat: '#FFFFFF', pants: '#A6A6A6', shoe: '#8C8C8C', tape: '#8C8C8C' },
} as const;
