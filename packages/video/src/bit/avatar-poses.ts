// Bit Explorer presenter: an original geometric character (not traced from any library).
// Arms are two-bone chains. a1 = upper-arm angle from straight down, + = away from the body;
// b = forearm absolute angle on the same convention. Degrees. Pure data + maths, so it is testable.
export type ArmPose = { a1: number; b: number };
export type Pose = { l: ArmPose; r: ArmPose; head: number; lean: number; finger?: 'l' | 'r' };
export type PoseName = 'idle' | 'point' | 'think' | 'explain' | 'cheer';

export const POSES: Record<PoseName, Pose> = {
  idle: { l: { a1: 8, b: 4 }, r: { a1: 8, b: 4 }, head: 0, lean: 0 },
  point: { l: { a1: 8, b: 6 }, r: { a1: 96, b: 100 }, head: 6, lean: 2, finger: 'r' },
  think: { l: { a1: -42, b: 95 }, r: { a1: -55, b: 152 }, head: -9, lean: -1 },
  explain: { l: { a1: 34, b: 118 }, r: { a1: 34, b: 118 }, head: 0, lean: 0 },
  cheer: { l: { a1: 150, b: 165 }, r: { a1: 150, b: 165 }, head: 0, lean: 0 },
};

export const RIG = { shoulderL: { x: 140, y: 322 }, shoulderR: { x: 260, y: 322 }, upper: 120, fore: 108, head: { x: 200, y: 212, r: 64 } };

const rad = (d: number) => (d * Math.PI) / 180;
/** Elbow + hand positions for one arm. side -1 = screen-left, +1 = screen-right. */
export function armPoints(p: ArmPose, side: -1 | 1) {
  const s = side < 0 ? RIG.shoulderL : RIG.shoulderR;
  const e = { x: s.x + side * Math.sin(rad(p.a1)) * RIG.upper, y: s.y + Math.cos(rad(p.a1)) * RIG.upper };
  const h = { x: e.x + side * Math.sin(rad(p.b)) * RIG.fore, y: e.y + Math.cos(rad(p.b)) * RIG.fore };
  return { s, e, h };
}

export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const m = (x: number, y: number) => x + (y - x) * k;
  const arm = (x: ArmPose, y: ArmPose) => ({ a1: m(x.a1, y.a1), b: m(x.b, y.b) });
  return { l: arm(a.l, b.l), r: arm(a.r, b.r), head: m(a.head, b.head), lean: m(a.lean, b.lean), finger: k < 0.5 ? a.finger : b.finger };
}
