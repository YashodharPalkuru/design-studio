// Story Scroll: a long vertical cloth scroll of stacked painted panels, in the Telangana Cheriyal scroll-painting
// tradition. Each panel is a solid deep red ground with flat bright figures in bold black outline (profile faces with a
// full almond eye), every gap filled with stylised trees and flowers; a floral border band runs between panels and
// down both sides. The storyteller unrolls one panel per beat and the camera travels down the cloth. Words are
// lettered inside the border bands; the one accent (turmeric yellow) marks what the teller is telling now: the
// diamonds beside the band in use, and the pointer to a figure. The cloth has a weave, pigment blotches, hanging folds
// and a rolled end. Pass the generated panel paintings as `images` (landscape): [court, village, battle]; without
// them each panel is drawn in code in the same manner.
import React from 'react';
import { W, H, HeroImage, clamp, easeOut, lerp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';
import { ENGRAVED, HUMANIST, fit, isIndic, mix } from './type.ts';

export const STORY_SCROLL: Look = { id: 'story-scroll', title: 'Story Scroll', fonts: { display: ENGRAVED, text: HUMANIST, mono: HUMANIST },
  palette: { ground: '#a3221a', ground2: '#1c120d', ink: '#161012', paper: '#f2e2bd', accent: '#ffc531', dim: '#7a5534' }, feel: { ease: 'in-out', maxSpeed: 0.3 } };
// ground = the painted red of the cloth; ground2 = the dim room behind it; ink = outlines and band base; paper = cream
// lettering and highlights; accent = what the teller is telling now; dim = the wooden rod and the cloth's back.

/** Paint colours inside the panels (the tradition's mineral palette); the scene palette drives ground, ink and paper. */
const C = { blue: '#2e62ad', ochre: '#df9b33', white: '#f3ead4', green: '#357a3a', leaf: '#72a84c', brown: '#6a3317', pink: '#e8957a', deep: '#741410', red: '#cf3a24', sky: '#6fb7d8' };
const OL = 10; // outline width in panel units
const sine = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u));
const ls = (s: string, px: number) => (isIndic(s) ? 0 : px);

// ---------------------------------------------------------------- the scroll's geometry (world units, cloth top = 0)

const SW = 1240, SIDE = 34, PW = SW - 2 * SIDE, PH = 560, BH = 150, TBH = 170, X0 = (W - SW) / 2;
const panelTop = (i: number) => TBH + i * (PH + BH);
const bandTop = (i: number) => (i === 0 ? 0 : panelTop(i) - BH);
const bandH = (i: number) => (i === 0 ? TBH : BH);
const panelMid = (i: number) => (bandTop(i) + panelTop(i) + PH) / 2;

// ---------------------------------------------------------------- shared defs: cloth, roll, rod, room

const Defs: React.FC<{ p: Palette }> = ({ p }) => (
  <defs>
    <filter id="ss-grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feColorMatrix type="saturate" values="0" /></filter>
    <filter id="ss-blotch" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.009" numOctaves={3} seed={11} /><feColorMatrix type="saturate" values="0" /></filter>
    <filter id="ss-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={22} /></filter>
    <pattern id="ss-weave" width={5} height={5} patternUnits="userSpaceOnUse"><rect width={5} height={1.5} fill="#000" opacity={0.05} /><rect width={1.5} height={5} fill="#fff" opacity={0.035} /></pattern>
    <filter id="ss-hand" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={7} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={7} xChannelSelector="R" yChannelSelector="G" /></filter>
    <pattern id="ss-dots" width={18} height={18} patternUnits="userSpaceOnUse"><circle cx={5} cy={5} r={3} fill={C.white} /><circle cx={14} cy={14} r={3} fill={C.white} /></pattern>
    <pattern id="ss-dotsr" width={18} height={18} patternUnits="userSpaceOnUse"><circle cx={5} cy={5} r={3} fill={C.red} /><circle cx={14} cy={14} r={3} fill={C.red} /></pattern>
    <pattern id="ss-thatch" width={22} height={22} patternUnits="userSpaceOnUse"><rect width={22} height={22} fill={C.brown} /><path d="M 0 22 L 11 0 M 11 22 L 22 0" stroke={p.ink} strokeWidth={4} /></pattern>
    <linearGradient id="ss-folds" x1="0" y1="0" x2="1" y2="0">
      {[[0, 0.42], [0.05, 0.08], [0.16, 0], [0.3, 0.14], [0.44, 0], [0.58, 0.12], [0.72, 0], [0.86, 0.12], [0.95, 0.06], [1, 0.42]].map(([o, a], i) => <stop key={i} offset={o} stopColor="#000" stopOpacity={a} />)}
    </linearGradient>
    <linearGradient id="ss-sheen" x1="0" y1="0" x2="1" y2="0">
      {[[0, 0], [0.1, 0.10], [0.23, 0], [0.37, 0.08], [0.51, 0], [0.65, 0.09], [0.79, 0], [1, 0]].map(([o, a], i) => <stop key={i} offset={o} stopColor="#fff3d8" stopOpacity={a} />)}
    </linearGradient>
    <linearGradient id="ss-roll" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={mix(p.dim, '#000', 0.55)} /><stop offset="0.3" stopColor={mix('#d8c296', p.dim, 0.2)} /><stop offset="0.45" stopColor="#efe0bb" /><stop offset="0.75" stopColor={mix('#d8c296', p.dim, 0.45)} /><stop offset="1" stopColor={mix(p.dim, '#000', 0.6)} />
    </linearGradient>
    <linearGradient id="ss-curl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.55} /></linearGradient>
    <linearGradient id="ss-rod" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={mix(p.dim, '#000', 0.5)} /><stop offset="0.35" stopColor={mix(p.dim, '#f0c890', 0.45)} /><stop offset="0.6" stopColor={p.dim} /><stop offset="1" stopColor={mix(p.dim, '#000', 0.65)} />
    </linearGradient>
    <radialGradient id="ss-room" cx="50%" cy="42%" r="70%"><stop offset="0" stopColor={mix(p.ground2, '#c0773a', 0.32)} /><stop offset="0.55" stopColor={p.ground2} /><stop offset="1" stopColor={mix(p.ground2, '#000', 0.6)} /></radialGradient>
  </defs>
);

/** The dim room the scroll hangs in: a warm lamp glow on a dark wall. */
const Room: React.FC<{ p: Palette }> = ({ p }) => (
  <g>
    <rect width={W} height={H} fill="url(#ss-room)" />
    <rect width={W} height={H} filter="url(#ss-blotch)" opacity={0.25} style={{ mixBlendMode: 'overlay' }} />
  </g>
);

// ---------------------------------------------------------------- painted motifs (panel units, black outline)

/** A limb or stick: an ink stroke under a colour stroke, so it reads as an outlined shape. */
const Limb: React.FC<{ pts: number[][]; w: number; fill: string; ink: string }> = ({ pts, w, fill, ink }) => {
  const d = `M ${pts.map((q) => q.join(' ')).join(' L ')}`;
  return <><path d={d} fill="none" stroke={ink} strokeWidth={w + 2 * OL} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={fill} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></>;
};

/** A six-petal flower: the filler that crowds every gap of the red ground. */
const Flower: React.FC<{ x: number; y: number; r: number; c1: string; c2: string; ink: string; n?: number; k?: number }> = ({ x, y, r, c1, c2, ink, n = 6, k = 1 }) => k <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {Array.from({ length: n }, (_, i) => <ellipse key={i} cx={0} cy={-r * 0.55} rx={r * 0.32} ry={r * 0.55} transform={`rotate(${(i * 360) / n})`} fill={c1} stroke={ink} strokeWidth={Math.max(3, r * 0.13)} />)}
    <circle r={r * 0.3} fill={c2} stroke={ink} strokeWidth={Math.max(3, r * 0.12)} />
  </g>
);

/** A sprig: a curved stem with paired leaves and a bud, for narrow gaps. */
const Sprig: React.FC<{ x: number; y: number; s: number; rot: number; ink: string; bud: string }> = ({ x, y, s, rot, ink, bud }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M 0 0 Q 10 -40 0 -80" fill="none" stroke={ink} strokeWidth={9} strokeLinecap="round" /><path d="M 0 0 Q 10 -40 0 -80" fill="none" stroke={C.green} strokeWidth={4} strokeLinecap="round" />
    {[-22, -48].map((yy, i) => [-1, 1].map((sd) => <ellipse key={`${i}${sd}`} cx={sd * 16} cy={yy} rx={15} ry={7} transform={`rotate(${sd * -30} ${sd * 16} ${yy})`} fill={C.leaf} stroke={ink} strokeWidth={4} />))}
    <ellipse cx={0} cy={-92} rx={11} ry={16} fill={bud} stroke={ink} strokeWidth={4.5} />
  </g>
);

/** A tree in the tradition: a tapering trunk, a crown of outlined lobes patterned with leaves and a few blossoms. */
const Tree: React.FC<{ x: number; y: number; s: number; ink: string; crown?: string; seed?: number }> = ({ x, y, s, ink, crown = C.green, seed = 1 }) => {
  const lobes = [[0, -300, 92], [-82, -262, 70], [82, -262, 70], [-56, -360, 64], [56, -360, 64], [0, -405, 58], [-110, -320, 50], [110, -320, 50]];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -22 0 Q -12 -90 -20 -190 L 20 -190 Q 12 -90 22 0 Z" fill={C.brown} stroke={ink} strokeWidth={OL} strokeLinejoin="round" />
      <path d="M -8 -170 Q -50 -210 -80 -240 M 8 -175 Q 50 -210 84 -236" fill="none" stroke={ink} strokeWidth={16} strokeLinecap="round" />
      {lobes.map(([cx, cy, r], i) => <circle key={`o${i}`} cx={cx} cy={cy} r={r} fill={ink} stroke={ink} strokeWidth={2 * OL} />)}
      {lobes.map(([cx, cy, r], i) => <circle key={`f${i}`} cx={cx} cy={cy} r={r} fill={crown} />)}
      {lobes.map(([cx, cy, r], i) => Array.from({ length: 6 }, (_, j) => {
        const a = (j / 6) * Math.PI * 2 + rnd(seed * 31 + i * 7) * 2, rr = r * 0.55;
        return <ellipse key={`l${i}${j}`} cx={cx + Math.cos(a) * rr} cy={cy + Math.sin(a) * rr} rx={r * 0.2} ry={r * 0.09} transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr})`} fill={C.leaf} stroke={ink} strokeWidth={3.5} />;
      }))}
      {lobes.slice(0, 6).map(([cx, cy], i) => <circle key={`b${i}`} cx={cx + (rnd(seed + i) - 0.5) * 30} cy={cy + (rnd(seed * 3 + i) - 0.5) * 30} r={10} fill={i % 2 ? C.white : C.red} stroke={ink} strokeWidth={4} />)}
    </g>
  );
};

type Pose = 'stand' | 'bow' | 'seat' | 'ride';
type HeadGear = 'crown' | 'turban' | 'bun' | 'veil' | 'helm';
type Prop = 'pot' | 'spear' | 'fan' | 'letter' | 'sword' | 'bless' | null;
/** A figure facing right (flip to face left): profile face with the full almond eye, flat skin, patterned garment. */
const Person: React.FC<{ x: number; y: number; s?: number; flip?: boolean; skin: string; cloth: string; sash?: string; pose?: Pose; head?: HeadGear; prop?: Prop; ink: string; paper: string }> = ({ x, y, s = 1, flip, skin, cloth, sash = C.red, pose = 'stand', head = 'turban', prop = null, ink, paper }) => {
  const ol = { stroke: ink, strokeWidth: OL, strokeLinejoin: 'round' as const };
  const seated = pose === 'seat' || pose === 'ride';
  const lower = seated ? (
    <g>
      <Limb pts={pose === 'ride' ? [[0, -150], [46, -120], [40, -40]] : [[0, -150], [66, -132], [66, -20]]} w={44} fill={cloth} ink={ink} />
      <path d={pose === 'ride' ? 'M 26 -122 L 54 -112 L 50 -60 L 28 -70 Z' : 'M 20 -150 L 84 -142 L 84 -112 L 20 -118 Z'} fill="url(#ss-dots)" opacity={0.85} />
      <ellipse cx={pose === 'ride' ? 54 : 82} cy={pose === 'ride' ? -30 : -12} rx={22} ry={10} fill={skin} {...ol} />
    </g>
  ) : (
    <g>
      <ellipse cx={-14} cy={-8} rx={20} ry={9} fill={skin} {...ol} /><ellipse cx={24} cy={-8} rx={20} ry={9} fill={skin} {...ol} />
      <path d="M -34 -152 L 34 -152 L 50 -18 L -48 -18 Z" fill={cloth} {...ol} />
      <path d="M -30 -140 L 30 -140 L 44 -26 L -42 -26 Z" fill="url(#ss-dots)" opacity={0.8} />
      <path d="M 0 -150 L 6 -22 M 16 -150 L 26 -24" fill="none" stroke={ink} strokeWidth={4.5} />
    </g>
  );
  const frontArm: Record<string, number[][]> = {
    none: [[24, -222], [44, -184], [60, -200]], letter: [[24, -222], [58, -200], [96, -208]], spear: [[24, -222], [48, -194], [66, -214]],
    pot: [[24, -222], [42, -268], [30, -318]], fan: [[24, -222], [52, -196], [70, -214]], sword: [[24, -222], [50, -262], [60, -310]], bless: [[24, -222], [46, -190], [58, -236]],
  };
  const arm = frontArm[prop ?? 'none'];
  const hand = arm[arm.length - 1];
  const upper = (
    <g transform={pose === 'bow' ? 'rotate(24 0 -150)' : undefined}>
      <Limb pts={seated ? [[-22, -222], [-26, -180], [8, -160]] : [[-22, -222], [-32, -180], [-28, -150]]} w={20} fill={skin} ink={ink} />
      {head === 'veil' && <path d="M -30 -296 Q -60 -250 -54 -160 L -24 -150 L -20 -236 Z" fill={cloth} {...ol} />}
      <path d="M -32 -232 Q 0 -244 34 -232 L 28 -150 L -28 -150 Z" fill={skin} {...ol} />
      {(head === 'veil' || head === 'bun') && <path d="M -32 -230 Q 0 -246 34 -230 L 30 -186 Q 0 -178 -30 -190 Z" fill={sash} {...ol} />}
      <rect x={-30} y={-164} width={60} height={16} fill={sash} {...ol} />
      <path d="M -18 -232 Q 6 -200 28 -230" fill="none" stroke={paper} strokeWidth={6} strokeDasharray="2 9" strokeLinecap="round" />
      <rect x={-8} y={-252} width={20} height={24} fill={skin} {...ol} />
      {/* head in profile, eye drawn whole */}
      <path d="M -26 -262 Q -32 -306 6 -308 Q 30 -306 32 -288 L 44 -268 L 34 -264 Q 38 -258 33 -254 Q 36 -246 28 -242 Q 12 -236 -4 -240 Q -24 -246 -26 -262 Z" fill={skin} {...ol} />
      <path d="M 2 -276 Q 18 -292 36 -277 Q 18 -266 2 -276 Z" fill={C.white} stroke={ink} strokeWidth={4.5} />
      <circle cx={20} cy={-277} r={6} fill={ink} />
      <path d="M 0 -292 Q 18 -302 36 -292" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      <circle cx={-10} cy={-258} r={6} fill="none" stroke={C.ochre} strokeWidth={4} />
      {head !== 'helm' && <path d="M -28 -262 Q -34 -306 6 -310 Q 28 -308 32 -294 L 22 -294 Q 2 -296 -8 -282 Q -12 -266 -28 -262 Z" fill={ink} />}
      {head === 'bun' && <><circle cx={-34} cy={-284} r={16} fill={ink} /><circle cx={-40} cy={-296} r={8} fill={C.white} stroke={ink} strokeWidth={3.5} /></>}
      {head === 'veil' && <path d="M -32 -262 Q -38 -316 6 -318 Q 32 -316 34 -300 L 20 -296 Q 0 -304 -12 -286 Q -18 -268 -32 -262 Z" fill={cloth} {...ol} />}
      {head === 'crown' && <g>
        <path d="M -26 -298 L -22 -350 L -8 -338 L 4 -372 L 16 -338 L 30 -350 L 30 -298 Z" fill={C.ochre} {...ol} />
        <path d="M -26 -306 L 30 -306" stroke={ink} strokeWidth={5} />
        {[-12, 4, 20].map((cx, i) => <circle key={i} cx={cx} cy={-322} r={6} fill={i === 1 ? C.red : C.white} stroke={ink} strokeWidth={3.5} />)}
      </g>}
      {head === 'turban' && <path d="M -30 -284 Q -34 -322 2 -326 Q 34 -324 34 -296 Q 4 -304 -30 -284 Z" fill={C.white} {...ol} />}
      {head === 'helm' && <g><path d="M -30 -276 Q -34 -326 4 -328 Q 36 -326 34 -292 L 22 -294 Q 0 -298 -10 -280 Z" fill={C.ochre} {...ol} /><path d="M 4 -328 Q -10 -360 -40 -350" fill="none" stroke={ink} strokeWidth={14} strokeLinecap="round" /><path d="M 4 -328 Q -10 -360 -40 -350" fill="none" stroke={C.red} strokeWidth={6} strokeLinecap="round" /></g>}
      {/* props held in the front hand */}
      {prop === 'spear' && <><path d={`M ${hand[0] - 26} ${hand[1] + 200} L ${hand[0] + 22} ${hand[1] - 170}`} stroke={ink} strokeWidth={9} strokeLinecap="round" /><path d={`M ${hand[0] + 22} ${hand[1] - 170} l -12 4 l 18 -46 l 8 48 Z`} fill={C.white} {...ol} strokeWidth={4.5} /></>}
      {prop === 'sword' && <path d={`M ${hand[0]} ${hand[1]} Q ${hand[0] + 60} ${hand[1] - 40} ${hand[0] + 110} ${hand[1] - 30} L ${hand[0] + 4} ${hand[1] - 10} Z`} fill={C.white} {...ol} strokeWidth={5} />}
      {prop === 'fan' && <><path d={`M ${hand[0]} ${hand[1] + 40} L ${hand[0] + 12} ${hand[1] - 90}`} stroke={ink} strokeWidth={9} strokeLinecap="round" /><path d={`M ${hand[0] + 12} ${hand[1] - 90} q -40 -30 -16 -90 q 30 30 40 -10 q 26 60 -24 100 Z`} fill={C.white} {...ol} strokeWidth={5} /></>}
      {prop === 'letter' && <rect x={hand[0] - 4} y={hand[1] - 34} width={22} height={58} rx={6} fill={paper} {...ol} strokeWidth={5} transform={`rotate(-14 ${hand[0]} ${hand[1]})`} />}
      {prop === 'pot' && <g><ellipse cx={4} cy={-340} rx={46} ry={38} fill={C.red} {...ol} /><path d="M -40 -346 Q 4 -330 48 -346" fill="none" stroke={paper} strokeWidth={6} /><rect x={-16} y={-388} width={40} height={16} rx={4} fill={C.red} {...ol} /></g>}
      <Limb pts={arm} w={20} fill={skin} ink={ink} />
    </g>
  );
  return <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>{lower}{upper}</g>;
};

/** A horse in gallop facing right (flip to face left), with saddle cloth and a rider. */
const Horse: React.FC<{ x: number; y: number; s?: number; flip?: boolean; coat: string; saddle: string; ink: string; paper: string; rider: React.ReactNode }> = ({ x, y, s = 1, flip, coat, saddle, ink, paper, rider }) => {
  const ol = { stroke: ink, strokeWidth: OL, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -118 -206 Q -190 -200 -206 -120 Q -170 -150 -150 -160 Q -170 -120 -160 -96 Q -128 -160 -112 -180 Z" fill={ink} />
      <Limb pts={[[-84, -168], [-118, -96], [-160, -34]]} w={24} fill={mix(coat, '#000', 0.12)} ink={ink} />
      <Limb pts={[[64, -166], [104, -124], [148, -138]]} w={24} fill={mix(coat, '#000', 0.12)} ink={ink} />
      <ellipse cx={0} cy={-196} rx={128} ry={54} fill={coat} {...ol} />
      <Limb pts={[[-70, -168], [-76, -86], [-50, -14]]} w={26} fill={coat} ink={ink} />
      <Limb pts={[[74, -168], [80, -84], [100, -10]]} w={26} fill={coat} ink={ink} />
      <path d="M 70 -226 Q 100 -290 124 -318 L 168 -294 Q 144 -236 118 -174 Z" fill={coat} {...ol} />
      <path d="M 118 -324 Q 152 -344 178 -306 L 214 -258 Q 220 -240 202 -236 L 162 -250 Q 140 -272 118 -300 Z" fill={coat} {...ol} />
      <path d="M 126 -322 L 132 -352 L 146 -330 Z" fill={coat} {...ol} strokeWidth={5} />
      <path d="M 68 -230 L 56 -254 L 82 -258 L 76 -282 L 98 -282 L 98 -306 L 118 -306" fill="none" stroke={ink} strokeWidth={9} strokeLinejoin="round" />
      <path d="M 150 -300 Q 162 -310 176 -298 Q 162 -290 150 -300 Z" fill={C.white} stroke={ink} strokeWidth={4} /><circle cx={164} cy={-299} r={4.5} fill={ink} />
      <path d="M 134 -300 L 196 -252 M 134 -300 L 104 -246" fill="none" stroke={C.red} strokeWidth={6} />
      <path d="M -66 -250 L 52 -250 L 60 -158 L -74 -158 Z" fill={saddle} {...ol} />
      <path d="M -60 -240 L 46 -240 L 52 -168 L -66 -168 Z" fill="url(#ss-dots)" opacity={0.85} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${-70 + i * 16} -158 l 0 18`} stroke={paper} strokeWidth={5} strokeLinecap="round" />)}
      <g transform="translate(-6 -94)">{rider}</g>
    </g>
  );
};

/** A small humped cow facing right. */
const Cow: React.FC<{ x: number; y: number; s?: number; flip?: boolean; ink: string }> = ({ x, y, s = 1, flip, ink }) => {
  const ol = { stroke: ink, strokeWidth: OL, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {[-70, -40, 52, 80].map((lx, i) => <Limb key={i} pts={[[lx, -110], [lx + (i % 2 ? 4 : -4), -10]]} w={18} fill={i % 2 ? C.white : mix(C.white, '#000', 0.1)} ink={ink} />)}
      <path d="M -110 -120 Q -140 -90 -126 -40" fill="none" stroke={ink} strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={0} cy={-130} rx={112} ry={46} fill={C.white} {...ol} />
      <path d="M 30 -170 Q 50 -206 74 -168 Z" fill={C.white} {...ol} />
      <path d="M 90 -150 Q 120 -190 150 -170 L 164 -120 Q 160 -100 144 -104 L 100 -116 Z" fill={C.white} {...ol} />
      <path d="M 116 -176 Q 100 -214 120 -226 M 140 -178 Q 150 -214 136 -228" fill="none" stroke={ink} strokeWidth={10} strokeLinecap="round" />
      <path d="M 120 -160 Q 132 -168 146 -158 Q 132 -150 120 -160 Z" fill={C.white} stroke={ink} strokeWidth={4} /><circle cx={133} cy={-159} r={4} fill={ink} />
      <path d="M -60 -150 Q 0 -110 60 -150" fill="none" stroke={C.red} strokeWidth={8} strokeDasharray="1 14" strokeLinecap="round" />
      <path d="M 96 -130 Q 100 -100 120 -98" fill="none" stroke={C.ochre} strokeWidth={8} strokeLinecap="round" />
    </g>
  );
};

/** Flowers and sprigs that fill a panel's empty red: positions chosen by hand to sit between the figures. */
const Fill: React.FC<{ at: Array<[number, number, number]>; ink: string; seed: number }> = ({ at, ink, seed }) => (
  <g>{at.map(([x, y, r], i) => {
    const pal = [[C.white, C.red], [C.ochre, C.white], [C.sky, C.white], [C.pink, C.ochre]][(i + seed) % 4];
    return r < 0 ? <Sprig key={i} x={x} y={y} s={-r / 30} rot={(rnd(i + seed) - 0.5) * 50} ink={ink} bud={pal[0]} /> : <Flower key={i} x={x} y={y} r={r} c1={pal[0]} c2={pal[1]} ink={ink} />;
  })}</g>
);

/** A generated panel painting (16:9) placed so its painted field fills the panel: the picture's own top and bottom
 * border bands (about 13% each) fall outside, since the scroll draws its own bands. */
const CROP: [number, number] = [0.12, 0.88];
const PanelPicture: React.FC<{ href: string; i: number }> = ({ href, i }) => {
  const hd = Math.max(PH / (CROP[1] - CROP[0]), PW / (16 / 9)), wd = hd * (16 / 9);
  return <HeroImage href={href} x={(PW - wd) / 2} y={-CROP[0] * hd - (hd * (CROP[1] - CROP[0]) - PH) / 2} w={wd} h={hd} id={`ss-img-${i}`} />;
};

/** The code-drawn panel paintings, drawn in 1172 x 680 units and fitted to the panel: 0 court, 1 village, 2 battle. */
const PanelArt: React.FC<{ kind: number; p: Palette }> = ({ kind, p }) => {
  const k = PH / 680, ink = p.ink;
  return (
    <g>
      <rect width={PW} height={PH} fill={p.ground} />
      <rect y={612 * k} width={PW} height={PH - 612 * k} fill={kind % 3 === 1 ? C.green : C.deep} /><path d={`M 0 ${612 * k} L ${PW} ${612 * k}`} stroke={ink} strokeWidth={OL} />
      {Array.from({ length: 36 }, (_, i) => <path key={i} d={`M ${i * 34 + 4} ${PH} l 16 -30 l 16 30 Z`} fill={mix(kind % 3 === 1 ? C.green : C.deep, '#000', 0.25)} />)}
      <Fill ink={ink} seed={kind + 4} at={[[44, 80, 22], [52, 300, -26], [PW - 44, 90, 22], [PW - 50, 320, -26], [40, 200, 16], [PW - 40, 210, 16]]} />
      <g transform={`translate(${(PW - PW * k) / 2} 0) scale(${k})`} filter="url(#ss-hand)"><PanelArtBody kind={kind} p={p} /></g>
    </g>
  );
};
const PanelArtBody: React.FC<{ kind: number; p: Palette }> = ({ kind, p }) => {
  const ink = p.ink, paper = p.paper;
  if (kind % 3 === 0) return (
    <g>
      <rect width={PW} height={PH} fill={p.ground} />
      <Fill ink={ink} seed={1} at={[[300, 80, 34], [560, 70, 30], [210, 260, 26], [600, 150, 24], [700, 70, -40], [150, 140, -34], [380, 200, -36], [1130, 560, 24], [520, 560, 22]]} />
      <Tree x={88} y={612} s={1.05} ink={ink} seed={2} />
      {/* the canopy over the king */}
      <path d="M 690 612 L 690 150 M 1100 612 L 1100 150" stroke={ink} strokeWidth={34} /><path d="M 690 612 L 690 150 M 1100 612 L 1100 150" stroke={C.green} strokeWidth={20} />
      {[220, 330, 440, 550].map((yy) => <path key={yy} d={`M 680 ${yy} L 700 ${yy} M 1090 ${yy} L 1110 ${yy}`} stroke={C.white} strokeWidth={10} />)}
      <path d="M 660 160 Q 690 70 790 110 Q 840 50 895 96 Q 950 50 1000 110 Q 1100 70 1130 160 Z" fill={C.ochre} stroke={ink} strokeWidth={OL} strokeLinejoin="round" />
      <path d="M 660 160 L 1130 160 L 1130 186 L 660 186 Z" fill={C.red} stroke={ink} strokeWidth={OL} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${672 + i * 38} 186 q 19 30 38 0`} fill={C.white} stroke={ink} strokeWidth={4.5} />)}
      <circle cx={895} cy={120} r={16} fill={C.red} stroke={ink} strokeWidth={5} />
      {/* throne */}
      <path d="M 790 612 L 790 300 Q 860 260 950 300 L 950 612 Z" fill={C.red} stroke={ink} strokeWidth={OL} />
      <path d="M 808 600 L 808 320 Q 860 290 932 320 L 932 600 Z" fill="url(#ss-dots)" opacity={0.6} />
      <rect x={770} y={452} width={220} height={40} rx={14} fill={C.white} stroke={ink} strokeWidth={OL} />
      <Person x={850} y={612} s={1.18} skin={C.blue} cloth={C.ochre} sash={C.red} pose="seat" head="crown" prop="bless" ink={ink} paper={paper} />
      <Person x={1040} y={612} s={1.0} flip skin={C.pink} cloth={C.green} sash={C.ochre} head="bun" prop="fan" ink={ink} paper={paper} />
      <Person x={510} y={612} s={1.12} skin={C.ochre} cloth={C.white} sash={C.blue} pose="bow" head="turban" prop="letter" ink={ink} paper={paper} />
      <Person x={340} y={612} s={1.05} skin={C.pink} cloth={C.blue} sash={C.red} head="helm" prop="spear" ink={ink} paper={paper} />
    </g>
  );
  if (kind % 3 === 1) return (
    <g>
      <rect width={PW} height={PH} fill={p.ground} />
      <Fill ink={ink} seed={2} at={[[250, 90, 30], [470, 70, 28], [660, 130, 32], [760, 290, 26], [400, 250, -38], [600, 330, 24], [210, 300, -30], [1120, 120, 26], [720, 560, 22], [360, 560, -30]]} />
      <Tree x={92} y={612} s={1.0} ink={ink} seed={5} crown={C.green} />
      {/* a hut */}
      <path d="M 860 612 L 860 360 L 1110 360 L 1110 612 Z" fill={C.white} stroke={ink} strokeWidth={OL} />
      <path d="M 870 370 L 1100 370 L 1100 600 L 870 600 Z" fill="url(#ss-dotsr)" opacity={0.5} />
      <path d="M 950 612 L 950 470 Q 985 430 1020 470 L 1020 612 Z" fill={ink} />
      <path d="M 820 372 L 985 210 L 1150 372 Z" fill="url(#ss-thatch)" stroke={ink} strokeWidth={OL} strokeLinejoin="round" />
      <Tree x={1110} y={250} s={0.42} ink={ink} seed={7} crown={C.leaf} />
      <Cow x={700} y={612} s={0.95} flip ink={ink} />
      <Person x={250} y={612} s={1.1} skin={C.ochre} cloth={C.green} sash={C.red} head="veil" prop="pot" ink={ink} paper={paper} />
      <Person x={450} y={612} s={1.1} skin={C.pink} cloth={C.blue} sash={C.ochre} head="veil" prop="pot" ink={ink} paper={paper} />
    </g>
  );
  return (
    <g>
      <rect width={PW} height={PH} fill={p.ground} />
      <Fill ink={ink} seed={3} at={[[580, 80, 34], [470, 150, -36], [700, 160, -34], [580, 320, 26], [120, 90, 28], [1060, 90, 28], [580, 520, 24], [300, 90, -32], [860, 80, -30]]} />
      <Tree x={60} y={612} s={0.7} ink={ink} seed={9} />
      <Tree x={1115} y={612} s={0.7} ink={ink} seed={4} crown={C.leaf} />
      <Horse x={300} y={612} s={1.0} coat={C.white} saddle={C.blue} ink={ink} paper={paper}
        rider={<Person x={0} y={0} s={0.95} skin={C.blue} cloth={C.ochre} sash={C.red} pose="ride" head="crown" prop="spear" ink={ink} paper={paper} />} />
      <Horse x={870} y={612} s={1.0} flip coat={mix(C.brown, C.red, 0.3)} saddle={C.green} ink={ink} paper={paper}
        rider={<Person x={0} y={0} s={0.95} skin={C.ochre} cloth={C.white} sash={C.blue} pose="ride" head="helm" prop="sword" ink={ink} paper={paper} />} />
    </g>
  );
};

// ---------------------------------------------------------------- border bands and the cloth

/** A floral border band: ink base, cream rules, rows of red teeth, a green vine with alternating flowers. Words sit in
 * a cartouche in the middle; `paint` (0..1) paints the band on from its centre; `now` lights the accent diamonds. */
const Band: React.FC<{ x: number; y: number; w: number; h: number; p: Palette; text?: string; sub?: string; now?: number; paint?: number; size?: number; seed?: number }> = ({ x, y, w, h, p, text, sub, now = 0, paint = 1, size = 54, seed = 0 }) => {
  const cx = x + w / 2, cy = y + h / 2, ink = p.ink;
  // with a sub line the cartouche grows taller than the band's inner field (cin 12) so both lines stay >= 40 px on screen
  // at the lowest camera zoom a sub is shown at (1.44 in border-title): sub >= 31 world units, title >= 44
  const sz = text ? fit(text, sub ? Math.min(size, isIndic(text) ? 44 : 48) : size, w - 260, 0.62) : 0, ssz = sub ? Math.max(31, fit(sub, 34, w - 300, 0.55)) : 0, cin = sub ? 12 : 30;
  const tw = text ? Math.max(text.length * sz * (isIndic(text) ? 0.62 : 0.6), sub ? sub.length * ssz * 0.52 : 0) + 90 : 0;
  const n = Math.floor(w / 72);
  const tooth = 26, rows = Math.ceil(w / tooth);
  return (
    <g>
      <g>
        <rect x={x} y={y} width={w} height={h} fill={ink} />
        <rect x={x} y={y + 9} width={w} height={6} fill={p.paper} /><rect x={x} y={y + h - 15} width={w} height={6} fill={p.paper} />
        {Array.from({ length: rows }, (_, i) => <g key={i}>
          <path d={`M ${x + i * tooth} ${y + 15} l ${tooth} 0 l ${-tooth / 2} 18 Z`} fill={p.ground} />
          <path d={`M ${x + i * tooth} ${y + h - 15} l ${tooth} 0 l ${-tooth / 2} -18 Z`} fill={p.ground} />
        </g>)}
        <path d={`M ${x} ${cy} ${Array.from({ length: n * 2 + 1 }, (_, i) => `Q ${x + (i + 0.5) * (w / (n * 2))} ${cy + (i % 2 ? 16 : -16)} ${x + (i + 1) * (w / (n * 2))} ${cy}`).join(' ')}`} fill="none" stroke={C.green} strokeWidth={6} />
      </g>
      {Array.from({ length: n }, (_, i) => {
        const fx = x + (i + 0.5) * (w / n); if (text && Math.abs(fx - cx) < tw / 2 + 30) return null;
        const k = clamp((paint * (w / 2 + 60) - Math.abs(fx - cx)) / 60);
        return <g key={i}>
          {k > 0 && [-1, 1].map((sd) => <ellipse key={sd} cx={fx + sd * 24} cy={cy + sd * 8} rx={13} ry={6} transform={`rotate(${sd * 30} ${fx + sd * 24} ${cy + sd * 8})`} fill={C.leaf} opacity={k} />)}
          <Flower x={fx} y={cy} r={h > 125 ? 25 : 22} c1={i % 2 ? p.paper : C.red} c2={i % 2 ? C.red : p.paper} ink={ink} k={easeOut(k)} n={i % 3 === 2 ? 8 : 6} />
        </g>;
      })}
      {text && paint > 0.3 && <g opacity={clamp((paint - 0.3) / 0.4)}>
        <rect x={cx - tw / 2} y={y + cin} width={tw} height={h - 2 * cin} rx={(h - 2 * cin) / 2} fill={ink} stroke={p.paper} strokeWidth={5} />
        <text x={cx} y={sub ? y + h / 2 - 7 : cy + sz * 0.34} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={sz} letterSpacing={ls(text, 3)} fill={p.paper}>{text}</text>
        {sub && <text x={cx} y={y + h / 2 + 39} textAnchor="middle" fontFamily={HUMANIST} fontWeight={700} fontSize={ssz} letterSpacing={ls(sub, 1)} fill={mix(p.paper, p.ground, 0.25)}>{sub}</text>}
        {now > 0 && [-1, 1].map((sd) => <path key={sd} d={`M ${cx + sd * (tw / 2 + 30)} ${cy - 20 * now} l 15 ${20 * now} l -15 ${20 * now} l -15 ${-20 * now} Z`} fill={p.accent} stroke={ink} strokeWidth={4} />)}
      </g>}
    </g>
  );
};

/** A narrow vertical border down one side of the cloth. */
const Side: React.FC<{ x: number; y0: number; y1: number; p: Palette }> = ({ x, y0, y1, p }) => {
  const n = Math.ceil((y1 - y0) / 64);
  return (
    <g>
      <rect x={x} y={y0} width={SIDE} height={y1 - y0} fill={p.ink} />
      <rect x={x + 5} y={y0} width={4} height={y1 - y0} fill={p.paper} /><rect x={x + SIDE - 9} y={y0} width={4} height={y1 - y0} fill={p.paper} />
      {Array.from({ length: n }, (_, i) => i % 2
        ? <circle key={i} cx={x + SIDE / 2} cy={y0 + i * 64 + 32} r={5} fill={p.paper} />
        : <Flower key={i} x={x + SIDE / 2} y={y0 + i * 64 + 32} r={10} c1={C.red} c2={p.paper} ink={p.ink} n={5} />)}
    </g>
  );
};

/** The cloth: bands, panels and side borders on a red ground, with weave, blotch, folds and a hem shadow. `reveal` is
 * how far down (world units) the cloth has unrolled. Panels show `images[i]` or the drawn stand-in. */
const Scroll: React.FC<{ p: Palette; n: number; images: string[]; captions: string[]; subs?: string[]; now?: number[]; paint?: number[]; reveal?: number; t: number }> = ({ p, n, images, captions, subs = [], now = [], paint = [], reveal, t }) => {
  const end = panelTop(n) - BH + BH, bottom = Math.min(end, reveal ?? end);
  const edge = (side: 0 | 1) => Array.from({ length: Math.ceil(bottom / 40) + 1 }, (_, i) => {
    const yy = Math.min(bottom, i * 40), wob = 4 * Math.sin(yy / (side ? 190 : 170) + side * 2 + t * 0.6);
    return [side ? X0 + SW + wob : X0 + wob, yy];
  });
  const L = edge(0), R = edge(1).reverse();
  const outline = `M ${[...L, ...R].map((q) => q.join(' ')).join(' L ')} Z`;
  return (
    <g>
      <path d={outline} fill="#000" opacity={0.55} transform="translate(18 26)" filter="url(#ss-soft)" />
      <defs><clipPath id="ss-cloth"><path d={outline} /></clipPath></defs>
      <g clipPath="url(#ss-cloth)">
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} fill={p.ground} />
        {Array.from({ length: n }, (_, i) => (
          <g key={i} transform={`translate(${X0 + SIDE} ${panelTop(i)})`}>
            <defs><clipPath id={`ss-pc-${i}`}><rect width={PW} height={PH} /></clipPath></defs>
            <g clipPath={`url(#ss-pc-${i})`}>
              {images[i] ? <PanelPicture href={images[i]} i={i} /> : <PanelArt kind={i} p={p} />}
            </g>
            <rect width={PW} height={PH} fill="none" stroke={p.ink} strokeWidth={18} />
          </g>))}
        <Side x={X0} y0={0} y1={end} p={p} /><Side x={X0 + SW - SIDE} y0={0} y1={end} p={p} />
        {Array.from({ length: n + 1 }, (_, i) => (
          <Band key={i} seed={i} x={X0} y={i === n ? panelTop(n) - BH : bandTop(i)} w={SW} h={i === n ? BH : bandH(i)} p={p} text={captions[i]} sub={subs[i]} now={now[i] ?? 0} paint={paint[i] ?? 1} size={i === 0 ? 62 : 54} />))}
        {/* cloth: weave, pigment blotches, grain, hanging folds */}
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} fill="url(#ss-weave)" />
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} filter="url(#ss-blotch)" opacity={0.32} style={{ mixBlendMode: 'overlay' }} />
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} filter="url(#ss-grain)" opacity={0.2} style={{ mixBlendMode: 'overlay' }} />
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} fill="url(#ss-folds)" />
        <rect x={X0 - 10} y={0} width={SW + 20} height={bottom} fill="url(#ss-sheen)" style={{ mixBlendMode: 'screen' }} />
      </g>
      <path d={outline} fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={5} />
    </g>
  );
};

/** The rolled bottom end: the cloth curls into a cylinder showing its plain back, with spiral layers at the ends. */
const Roll: React.FC<{ y: number; r: number; p: Palette }> = ({ y, r, p }) => (
  <g>
    <rect x={X0} y={y - 70} width={SW} height={70} fill="url(#ss-curl)" />
    <ellipse cx={W / 2} cy={y + r + 26} rx={SW * 0.55} ry={22} fill="#000" opacity={0.45} filter="url(#ss-soft)" />
    <rect x={X0 - 8} y={y - 4} width={SW + 16} height={2 * r} rx={r * 0.5} fill="url(#ss-roll)" stroke={p.ink} strokeWidth={4} />
    <rect x={X0 - 8} y={y - 4} width={SW + 16} height={2 * r} fill="url(#ss-weave)" opacity={0.8} />
    {[X0 - 8, X0 + SW + 8].map((ex, i) => <g key={i}>
      <ellipse cx={ex} cy={y - 4 + r} rx={r * 0.34} ry={r} fill={mix('#d8c296', p.dim, 0.35)} stroke={p.ink} strokeWidth={4} />
      {[0.72, 0.46, 0.22].map((k, j) => <ellipse key={j} cx={ex} cy={y - 4 + r} rx={r * 0.34 * k} ry={r * k} fill="none" stroke={j === 1 ? p.ground : p.ink} strokeWidth={3} opacity={0.8} />)}
    </g>)}
  </g>
);

/** The wooden rod the scroll hangs from, with turned finials and the hanging cord. */
const Rod: React.FC<{ y: number; p: Palette }> = ({ y, p }) => (
  <g>
    <path d={`M ${X0 - 40} ${y} L ${W / 2} ${y - 520} L ${X0 + SW + 40} ${y}`} fill="none" stroke={mix(p.dim, '#000', 0.3)} strokeWidth={8} />
    <rect x={X0 - 54} y={y - 20} width={SW + 108} height={40} rx={20} fill="url(#ss-rod)" stroke={p.ink} strokeWidth={4} />
    {[X0 - 66, X0 + SW + 66].map((fx, i) => <g key={i}>
      <ellipse cx={fx} cy={y} rx={18} ry={30} fill="url(#ss-rod)" stroke={p.ink} strokeWidth={4} />
      <circle cx={fx + (i ? 26 : -26)} cy={y} r={16} fill="url(#ss-rod)" stroke={p.ink} strokeWidth={4} />
    </g>)}
  </g>
);

const World: React.FC<{ cx: number; cy: number; zoom: number; rot?: number; children?: React.ReactNode }> = ({ cx, cy, zoom, rot = 0, children }) => (
  <g transform={`translate(${W / 2} ${H / 2}) rotate(${rot}) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>
);
const Svg: React.FC<{ p: Palette; children?: React.ReactNode }> = ({ p, children }) => (
  <div style={{ position: 'absolute', inset: 0, background: p.ground2, overflow: 'hidden' }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><Defs p={p} /><Room p={p} />{children}</svg>
  </div>
);
const sway = (t: number) => 0.12 * Math.sin(t * 1.1);

// ---------------------------------------------------------------- unroll: the scroll unrolls from its rod

const Unroll: React.FC<SceneProps> = ({ palette, at = 0, title = 'The King and the Messenger', sub = 'A tale from the scroll', images = [] }) => {
  const p = usePalette(STORY_SCROLL, palette), t = useT(at);
  const open = sine((t - 0.3) / 2.9), hold = sine((t - 3.2) / 2.3);
  const stop = panelTop(1), reveal = lerp(TBH + 12, stop, open), r = lerp(48, 32, clamp(reveal / stop));
  const zoom = lerp(1.3, 1.0, open) + 0.03 * hold, cy = lerp(250, 462, open) + 10 * hold;
  const lit = clamp((t - 0.15) / 0.8), now = clamp((t - 1.2) / 0.4), low = clamp((t - 3.0) / 0.6);
  return (
    <Svg p={p}>
      <World cx={W / 2} cy={cy} zoom={zoom} rot={sway(t)}>
        <Scroll p={p} n={1} images={images} captions={[title, sub]} now={[now, 0]} paint={[lit, low]} reveal={reveal} t={t} />
        <Roll y={reveal} r={r} p={p} />
        <Rod y={0} p={p} />
      </World>
      <Lamp x={190} y={H - 30} t={t} p={p} /><Lamp x={W - 190} y={H - 30} t={t + 0.7} p={p} />
    </Svg>
  );
};

/** A brass oil lamp on a stand in the near foreground, its flame flickering and lighting the wall. */
const Lamp: React.FC<{ x: number; y: number; t: number; p: Palette }> = ({ x, y, t, p }) => {
  const f = 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29 + 1), brass = '#b9852f', dark = mix(brass, '#000', 0.55);
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><radialGradient id={`ss-glow-${x}`}><stop offset="0" stopColor="#ffcf73" stopOpacity={0.55} /><stop offset="1" stopColor="#ff9a3a" stopOpacity={0} /></radialGradient>
        <linearGradient id={`ss-brass-${x}`} x1="0" x2="1"><stop offset="0" stopColor={dark} /><stop offset="0.4" stopColor="#f0c46a" /><stop offset="1" stopColor={dark} /></linearGradient></defs>
      <circle cx={0} cy={-232} r={240 * f} fill={`url(#ss-glow-${x})`} style={{ mixBlendMode: 'screen' }} />
      <path d="M -80 0 Q -80 -30 -20 -40 L -14 -170 L 14 -170 L 20 -40 Q 80 -30 80 0 Z" fill={`url(#ss-brass-${x})`} stroke={p.ink} strokeWidth={5} />
      {[-70, -120].map((yy) => <ellipse key={yy} cx={0} cy={yy} rx={26} ry={10} fill={`url(#ss-brass-${x})`} stroke={p.ink} strokeWidth={4} />)}
      <path d="M -70 -178 Q 0 -150 70 -178 Q 60 -200 0 -202 Q -60 -200 -70 -178 Z" fill={`url(#ss-brass-${x})`} stroke={p.ink} strokeWidth={5} />
      <path d={`M 40 -192 Q ${44 + 6 * Math.sin(t * 9)} ${-236 * f} ${50 + 4 * Math.sin(t * 7)} ${-262 * f} Q 66 -226 58 -194 Z`} fill="#ffd36b" />
      <path d={`M 46 -194 Q ${48 + 4 * Math.sin(t * 9)} ${-222 * f} ${51} ${-238 * f} Q 58 -214 54 -195 Z`} fill="#fff4d0" />
    </g>
  );
};

// ---------------------------------------------------------------- scroll-travel: the camera glides down the cloth

const ScrollTravel: React.FC<SceneProps> = ({ palette, at = 0, items = ['At the royal court', 'Meanwhile, in the village', 'The battle at the river'], images = [] }) => {
  const p = usePalette(STORY_SCROLL, palette), t = useT(at);
  const move = sine((t - 1.4) / 3.1);
  const cy = lerp(panelMid(0) - 14, panelMid(1) - 14, move) + 10 * Math.sin(t * 0.5);
  const now0 = 1 - clamp((t - 1.3) / 0.3), now1 = clamp((t - 4.5) / 0.35);
  return (
    <Svg p={p}>
      <World cx={W / 2} cy={cy} zoom={0.9} rot={sway(t)}>
        <Scroll p={p} n={3} images={images} captions={items} now={[now0, now1, 0]} t={t} />
        <Rod y={0} p={p} />
      </World>
    </Svg>
  );
};

// ---------------------------------------------------------------- panel-focus: push into one figure group

const PanelFocus: React.FC<SceneProps> = ({ palette, at = 0, label = 'The messenger brings word', title = 'At the royal court', values = [0.48, 0.52, 0.56, 0.47], images = [] }) => {
  const p = usePalette(STORY_SCROLL, palette), t = useT(at);
  const fx = X0 + SIDE + PW * (values[0] ?? 0.48), fy = panelTop(0) + PH * (values[1] ?? 0.52);
  const u = sine((t - 0.3) / 3.2), zoom = lerp(1.0, 2.0, u);
  const cx = lerp(W / 2, fx, u), cy = lerp(panelMid(0) - 10, fy, u);
  const dark = clamp((t - 1.6) / 0.9), tag = clamp((t - 3.1) / 0.45), point = clamp((t - 3.4) / 0.4);
  const sz = fit(label, 50, 760, 0.55), tw = Math.min(900, label.length * sz * (isIndic(label) ? 0.6 : 0.5) + 110);
  const tx = 120, ty = H - 210 + (1 - easeOut(tag)) * 40;
  // the pointer's tip: a spot in the panel (values[2], values[3]), carried through the camera to the screen
  const ex = W / 2 + (X0 + SIDE + PW * (values[2] ?? 0.56) - cx) * zoom, ey = H / 2 + (panelTop(0) + PH * (values[3] ?? 0.47) - cy) * zoom;
  return (
    <Svg p={p}>
      <World cx={cx} cy={cy} zoom={zoom} rot={sway(t)}>
        <Scroll p={p} n={2} images={images} captions={[title]} t={t} />
        <Rod y={0} p={p} />
      </World>
      <defs><radialGradient id="ss-spot" gradientUnits="userSpaceOnUse" cx={W / 2} cy={H / 2} r={560} gradientTransform={`translate(${W / 2} ${H / 2}) scale(1.5 1) translate(${-W / 2} ${-H / 2})`}><stop offset="0.45" stopColor="#000" stopOpacity={0} /><stop offset="0.8" stopColor="#000" stopOpacity={0.66} /><stop offset="1" stopColor="#000" stopOpacity={0.78} /></radialGradient></defs>
      <rect width={W} height={H} fill="url(#ss-spot)" opacity={dark} />
      {/* the storyteller's pointer: the accent */}
      {point > 0 && <g>
        <path d={`M ${tx + tw - 40} ${ty + 20} L ${lerp(tx + tw - 40, ex, easeOut(point))} ${lerp(ty + 20, ey, easeOut(point))}`} stroke={p.ink} strokeWidth={16} strokeLinecap="round" />
        <path d={`M ${tx + tw - 40} ${ty + 20} L ${lerp(tx + tw - 40, ex, easeOut(point))} ${lerp(ty + 20, ey, easeOut(point))}`} stroke={p.accent} strokeWidth={8} strokeLinecap="round" />
        <circle cx={ex} cy={ey} r={14 * clamp((point - 0.8) / 0.2)} fill={p.accent} stroke={p.ink} strokeWidth={5} />
      </g>}
      {tag > 0 && <g opacity={clamp(tag * 2)} transform={`translate(${tx} ${ty})`}>
        <rect x={10} y={12} width={tw} height={120} fill="#000" opacity={0.45} />
        <rect width={tw} height={120} fill={p.paper} stroke={p.ink} strokeWidth={7} />
        {Array.from({ length: Math.floor(tw / 24) }, (_, i) => <g key={i}><path d={`M ${i * 24 + 4} 4 l 20 0 l -10 14 Z`} fill={p.ground} /><path d={`M ${i * 24 + 4} 116 l 20 0 l -10 -14 Z`} fill={p.ground} /></g>)}
        <rect x={0} y={0} width={16} height={120} fill={p.accent} stroke={p.ink} strokeWidth={5} />
        <text x={50} y={60 + sz * 0.36} fontFamily={HUMANIST} fontWeight={700} fontSize={sz} fill={p.ink}>{label}</text>
      </g>}
    </Svg>
  );
};

// ---------------------------------------------------------------- border-title: a chapter lettered in a floral band

const BorderTitle: React.FC<SceneProps> = ({ palette, at = 0, title = 'Chapter Two: The Battle', sub = 'The armies meet at the river', images = [] }) => {
  const p = usePalette(STORY_SCROLL, palette), t = useT(at);
  const paint = clamp((t - 0.2) / 1.5), now = clamp((t - 1.9) / 0.4);
  const zoom = lerp(1.5, 1.44, sine(t / 4.8)), cy = bandTop(2) + BH / 2 + lerp(-14, 14, sine(t / 4.8));
  return (
    <Svg p={p}>
      <World cx={W / 2} cy={cy} zoom={zoom} rot={sway(t)}>
        <Scroll p={p} n={3} images={images} captions={['', '', title]} subs={['', '', sub]} now={[0, 0, now]} paint={[1, 1, paint]} t={t} />
      </World>
    </Svg>
  );
};

export const STORY_SCROLL_LOOKS: Look[] = [STORY_SCROLL];
export const STORY_SCROLL_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'story-scroll/unroll': Unroll,
  'story-scroll/scroll-travel': ScrollTravel,
  'story-scroll/panel-focus': PanelFocus,
  'story-scroll/border-title': BorderTitle,
};
