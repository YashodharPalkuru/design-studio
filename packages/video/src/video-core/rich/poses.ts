// Presenter character: poses, costumes, pose blending and blinking. Pure data and maths (no React).
import { rng, type Pt } from './hand.ts';

export const POSES = ['idle', 'point', 'think', 'surprised', 'happy', 'shrug', 'wave', 'facepalm'] as const;
export type Pose = (typeof POSES)[number];
export const COSTUMES = ['none', 'cap', 'hardhat', 'crown', 'headphones', 'glasses', 'labcoat', 'tie'] as const;
export type Costume = (typeof COSTUMES)[number];

type Eyes = 'open' | 'wide' | 'up' | 'closed' | 'happy' | 'side';
type Mouth = 'flat' | 'smile' | 'o' | 'grin' | 'wavy';
/** Joints in a 200 x 320 box: elbows and hands per arm (left = the viewer's left), head tilt in degrees, body lift in px. */
export type PoseDef = { le: Pt; lh: Pt; re: Pt; rh: Pt; eyes: Eyes; mouth: Mouth; tilt: number; lift: number; use: string;
  /** The right arm is drawn over the head (hand on chin or face). */
  front?: boolean };

export const POSE_DEFS: Record<Pose, PoseDef> = {
  idle: { le: [48, 206], lh: [44, 250], re: [152, 206], rh: [156, 250], eyes: 'open', mouth: 'smile', tilt: 0, lift: 0, use: 'Listening, neutral. Default.' },
  point: { le: [50, 208], lh: [46, 250], re: [166, 176], rh: [198, 150], eyes: 'side', mouth: 'smile', tilt: 4, lift: 0, use: 'Points at the thing beside it (set `facing`). "Look at this".' },
  think: { le: [50, 208], lh: [78, 224], re: [150, 214], rh: [116, 122], eyes: 'up', mouth: 'flat', tilt: -6, lift: 0, front: true, use: 'Hand to chin, eyes up. Asking the question.' },
  surprised: { le: [34, 170], lh: [22, 128], re: [166, 170], rh: [178, 128], eyes: 'wide', mouth: 'o', tilt: 0, lift: -10, use: 'Hands up, eyes wide. The twist, a big number.' },
  happy: { le: [36, 150], lh: [14, 108], re: [164, 150], rh: [186, 108], eyes: 'happy', mouth: 'grin', tilt: 0, lift: -8, use: 'Arms up. It worked; the payoff.' },
  shrug: { le: [34, 196], lh: [10, 178], re: [166, 196], rh: [190, 178], eyes: 'open', mouth: 'wavy', tilt: 8, lift: -3, use: 'Palms out. Nobody knows; a trade-off.' },
  wave: { le: [48, 206], lh: [44, 250], re: [168, 160], rh: [176, 112], eyes: 'happy', mouth: 'smile', tilt: -3, lift: 0, use: 'Hello and goodbye: the open and the close.' },
  facepalm: { le: [50, 208], lh: [46, 250], re: [148, 180], rh: [106, 84], eyes: 'closed', mouth: 'flat', tilt: 10, lift: 2, front: true, use: 'Hand over face. The mistake, the bad idea.' },
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixPt = (a: Pt, b: Pt, k: number): Pt => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
/** Blend two poses' joints (faces switch at the half-way point). Pure. */
export function blendPose(a: PoseDef, b: PoseDef, k: number): PoseDef {
  const c = Math.min(1, Math.max(0, k));
  return { le: mixPt(a.le, b.le, c), lh: mixPt(a.lh, b.lh, c), re: mixPt(a.re, b.re, c), rh: mixPt(a.rh, b.rh, c), tilt: mix(a.tilt, b.tilt, c), lift: mix(a.lift, b.lift, c), eyes: c < 0.5 ? a.eyes : b.eyes, mouth: c < 0.5 ? a.mouth : b.mouth, use: b.use, front: c < 0.5 ? a.front : b.front };
}
/** Blink: eyes close for 3 video-frames-at-30 about every 3 s, at a time that depends on the seed (two characters never blink together). */
export function blinking(frame: number, fps: number, seed: number) {
  const period = Math.round(fps * (2.6 + rng(seed)() * 1.2)); const offset = Math.round(rng(seed + 1)() * period);
  return (frame + offset) % period < Math.max(2, Math.round(fps * 0.1));
}

