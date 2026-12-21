// Cheriyal Scroll: a story told on a long painted scroll in the Telangana tradition, drawn in our own hand. Every
// panel sits on a hot vermilion ground; people and gods are flat colour inside firm black outlines, with big almond
// eyes and patterned cloth; the empty red is never empty but sown with tiny white flowers. Panels are stacked down the
// scroll and parted by a band of leaf-and-petal border, which is where the words go, on a cream cartouche. The camera
// reads the scroll as a storyteller does: it unrolls it, slides from one panel to the next, and leans in to a figure
// while the border flowers around it. Figures move as painted cut-outs: a step, a raised hand, a turning head.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, back, clamp, easeOut, inOut, lerp, ramp, rnd, useT, usePalette } from './shared.tsx';
import { ENGRAVED, BOOK, fit } from './type.ts';

export const CHERIYAL_SCROLL: Look = { id: 'cheriyal-scroll', title: 'Cheriyal Scroll', fonts: { display: ENGRAVED, text: BOOK, mono: BOOK },
  palette: { ground: '#d23a22', ground2: '#1d2f5a', ink: '#1b1410', paper: '#f6e7c1', accent: '#f2b632', dim: '#8a2a18' }, feel: { ease: 'in-out', maxSpeed: 0.08 } };
const K = '#1b1410', CREAM = '#f6e7c1', RED = '#d23a22', YEL = '#f2b632', GRN = '#2f8a4a', BLU = '#2a5fb0', SKY = '#4aa3d8', PINK = '#f1b9a0', WHITE = '#fbf4e4', BROWN = '#7a3e1c', NAVY = '#1d2f5a';
type Pt = [number, number];
const d = (pts: Pt[], close = true) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + (close ? ' Z' : '');

// ---------------------------------------------------------------- ground, border, words

/** Vermilion ground sown with five-dot white flowers, seeded so it never moves between frames. */
const Sown: React.FC<{ x: number; y: number; w: number; h: number; seed: number; n?: number }> = ({ x, y, w, h, seed, n = 60 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={RED} />
    {Array.from({ length: n }, (_, i) => { const fx = x + 20 + rnd(seed + i) * (w - 40), fy = y + 20 + rnd(seed + i * 3 + 7) * (h - 40); return (
      <g key={i} transform={`translate(${fx} ${fy})`} opacity={0.85}>{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={Math.cos(k * 1.2566) * 6} cy={Math.sin(k * 1.2566) * 6} r={3.2} fill={WHITE} />)}<circle r={2.6} fill={YEL} /></g>
    ); })}
  </g>
);
/** The border band between panels: navy with a running leaf-and-petal pattern, `u` grows it in from the middle. */
const Border: React.FC<{ y: number; h?: number; u?: number; x0?: number; x1?: number }> = ({ y, h = 70, u = 1, x0 = 0, x1 = W }) => {
  const n = Math.floor((x1 - x0) / 56), mid = (x0 + x1) / 2;
  return (
    <g>
      <rect x={lerp(mid, x0, easeOut(u))} y={y} width={(x1 - x0) * easeOut(u)} height={h} fill={NAVY} />
      <rect x={x0} y={y} width={x1 - x0} height={6} fill={YEL} opacity={u} /><rect x={x0} y={y + h - 6} width={x1 - x0} height={6} fill={YEL} opacity={u} />
      {Array.from({ length: n }, (_, i) => { const cx = x0 + 28 + i * 56, show = clamp((u * (n / 2 + 2) - Math.abs(cx - mid) / 56) / 1.5); if (show <= 0) return null; return (
        <g key={i} transform={`translate(${cx} ${y + h / 2}) scale(${back(show)})`}>
          <path d="M -20 0 Q -10 -16 0 0 Q -10 16 -20 0 Z" fill={GRN} stroke={K} strokeWidth={2} /><path d="M 20 0 Q 10 -16 0 0 Q 10 16 20 0 Z" fill={GRN} stroke={K} strokeWidth={2} />
          <circle r={8} fill={i % 2 ? YEL : RED} stroke={K} strokeWidth={2} /><circle r={3} fill={WHITE} />
        </g>
      ); })}
    </g>
  );
};
/** Words on a cream cartouche with inked double edges. */
const Cartouche: React.FC<{ x: number; y: number; text: string; sub?: string; u: number; size?: number }> = ({ x, y, text, sub, u, size = 58 }) => {
  if (u <= 0) return null;
  const s = fit(text, size, 1200, 0.6), ss = Math.max(40, s * 0.7), w = Math.min(1500, Math.max(420, text.length * s * 0.6 + 120, (sub?.length ?? 0) * ss * 0.5 + 120)), h = sub ? s + ss + 46 : s + 46;
  return (
    <g transform={`translate(${x} ${y}) scale(${lerp(0.9, 1, easeOut(u))})`} opacity={easeOut(u)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={CREAM} stroke={K} strokeWidth={5} />
      <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx={6} fill="none" stroke={RED} strokeWidth={3} />
      <text x={0} y={sub ? -h / 2 + s + 16 : s * 0.34} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={s} fill={K}>{text}</text>
      {sub && <text x={0} y={h / 2 - 24} textAnchor="middle" fontFamily={BOOK} fontSize={ss} fill={BROWN}>{sub}</text>}
    </g>
  );
};

// ---------------------------------------------------------------- painted figures and things

type Dress = { skin: string; cloth: string; cloth2: string; head: 'turban' | 'crown' | 'veil' | 'bun'; staff?: boolean; pot?: boolean; tache?: boolean };
// Painters give people many skin colours: a farmer may be ochre, his neighbour rose, a herder brown.
const DRESSES: Dress[] = [
  { skin: PINK, cloth: YEL, cloth2: GRN, head: 'turban', staff: true, tache: true },
  { skin: '#e9a77d', cloth: BLU, cloth2: YEL, head: 'veil', pot: true },
  { skin: '#f0c35a', cloth: GRN, cloth2: RED, head: 'turban', tache: true },
  { skin: '#b8743f', cloth: '#8e3a8a', cloth2: YEL, head: 'veil' },
  { skin: PINK, cloth: WHITE, cloth2: BLU, head: 'bun', tache: true },
  { skin: '#c98a52', cloth: RED, cloth2: YEL, head: 'turban', staff: true, tache: true },
];
const GOD: Dress = { skin: SKY, cloth: YEL, cloth2: RED, head: 'crown' };
/** A painted figure about 420 px tall standing on (x, y), facing `face`. `step` swings the legs, `hand` lifts the front arm. */
const Figure: React.FC<{ x: number; y: number; s?: number; face?: 1 | -1; dress: Dress; step?: number; hand?: number; look?: number; id: string }> = ({ x, y, s = 1, face = 1, dress: c, step = 0, hand = 0, look = 0, id }) => {
  const saree = c.head === 'veil';
  return (
    <g transform={`translate(${x} ${y}) scale(${face * s} ${s})`}>
      <defs>
        <pattern id={`${id}-dots`} width={18} height={18} patternUnits="userSpaceOnUse"><rect width={18} height={18} fill={c.cloth} /><circle cx={9} cy={9} r={3} fill={c.cloth2} /></pattern>
        <pattern id={`${id}-stripe`} width={14} height={14} patternUnits="userSpaceOnUse"><rect width={14} height={14} fill={c.cloth2} /><rect width={6} height={14} fill={c.cloth} /></pattern>
      </defs>
      {/* legs and feet */}
      {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 18} -150) rotate(${k * step * 14})`}>
        <path d={d([[-12, 0], [12, 0], [12, 140], [34, 150], [-12, 150]])} fill={c.skin} stroke={K} strokeWidth={6} strokeLinejoin="round" />
        <rect x={-12} y={128} width={24} height={8} fill={YEL} stroke={K} strokeWidth={2} />
      </g>)}
      {/* lower cloth: a dhoti, or a saree to the ankle */}
      <path d={saree ? d([[-56, -290], [56, -290], [70, -10], [-64, -10]]) : d([[-58, -290], [58, -290], [66, -150], [10, -130], [-60, -150]])} fill={`url(#${id}-stripe)`} stroke={K} strokeWidth={6} strokeLinejoin="round" />
      {/* torso and back arm */}
      <path d={d([[-30, -370], [-58, -330], [-70, -260], [-58, -250], [-44, -320]])} fill={c.skin} stroke={K} strokeWidth={6} strokeLinejoin="round" />
      <path d={d([[-50, -380], [50, -380], [58, -280], [-58, -280]])} fill={`url(#${id}-dots)`} stroke={K} strokeWidth={6} strokeLinejoin="round" />
      {saree && <path d={d([[-54, -384], [40, -384], [60, -300], [-20, -380], [-56, -300]])} fill={c.cloth2} stroke={K} strokeWidth={6} strokeLinejoin="round" />}
      {saree && <path d={`M -64 -22 ${Array.from({ length: 9 }, (_, i) => `L ${-64 + i * 16.5 + 8} -38 L ${-64 + (i + 1) * 16.5} -22`).join(' ')}`} fill={YEL} stroke={K} strokeWidth={3} strokeLinejoin="round" />}
      {!saree && <><path d={d([[-60, -296], [60, -296], [60, -276], [-60, -276]])} fill={c.cloth2} stroke={K} strokeWidth={4} /><path d={d([[-20, -278], [-4, -278], [-10, -200], [-30, -206]])} fill={c.cloth2} stroke={K} strokeWidth={4} strokeLinejoin="round" /></>}
      <path d="M -36 -378 Q 0 -326 36 -378" fill="none" stroke={K} strokeWidth={12} /><path d="M -36 -378 Q 0 -326 36 -378" fill="none" stroke={YEL} strokeWidth={6} />
      {[-0.7, -0.35, 0, 0.35, 0.7].map((k) => <circle key={k} cx={k * 30} cy={-352 + Math.abs(k) * 18 + (k === 0 ? 4 : 0)} r={k === 0 ? 7 : 4.5} fill={k === 0 ? RED : WHITE} stroke={K} strokeWidth={2} />)}
      {/* head: three-quarter face with a big almond eye */}
      <g transform={`translate(0 -396) rotate(${look * 6}) scale(1.14)`}>
        <rect x={-12} y={-10} width={24} height={26} fill={c.skin} stroke={K} strokeWidth={6} />
        <path d="M -40 -50 Q -42 -96 0 -100 Q 40 -98 44 -60 L 52 -40 L 42 -34 L 44 -20 Q 30 2 0 0 Q -36 -4 -40 -50 Z" fill={c.skin} stroke={K} strokeWidth={6} strokeLinejoin="round" />
        <path d="M 2 -56 Q 22 -76 42 -56 Q 22 -40 2 -56 Z" fill={WHITE} stroke={K} strokeWidth={3.5} /><circle cx={24} cy={-57} r={7.5} fill={K} />
        <path d="M 40 -56 L 54 -62 M 4 -56 L -8 -54" stroke={K} strokeWidth={3} strokeLinecap="round" />
        <path d="M 2 -74 Q 22 -86 42 -72" fill="none" stroke={K} strokeWidth={6} />
        <path d="M 38 -90 L 40 -76" stroke={RED} strokeWidth={5} strokeLinecap="round" />
        {c.tache ? <path d="M 30 -30 Q 42 -38 56 -28 Q 46 -30 38 -26 Z" fill={K} stroke={K} strokeWidth={3} strokeLinejoin="round" /> : <circle cx={44} cy={-34} r={6} fill="none" stroke={YEL} strokeWidth={3} />}
        <path d="M 22 -18 Q 32 -12 40 -20" fill="none" stroke={RED} strokeWidth={6} />
        <circle cx={-30} cy={-40} r={7} fill={YEL} stroke={K} strokeWidth={2} />
        {c.head === 'turban' && <path d="M -46 -70 Q -40 -128 6 -126 Q 50 -122 46 -78 Q 0 -96 -46 -70 Z" fill={c.cloth2} stroke={K} strokeWidth={6} />}
        {c.head === 'crown' && <><path d={d([[-44, -84], [40, -84], [34, -150], [14, -126], [0, -190], [-14, -126], [-34, -150]])} fill={YEL} stroke={K} strokeWidth={6} strokeLinejoin="round" />{[-24, 0, 24].map((dx) => <circle key={dx} cx={dx} cy={-100} r={5} fill={RED} stroke={K} strokeWidth={2} />)}</>}
        {c.head === 'veil' && <path d="M -56 -20 Q -60 -110 0 -112 Q 30 -110 44 -84 Q 0 -96 -30 -60 Q -40 -30 -36 0 Z" fill={c.cloth2} stroke={K} strokeWidth={6} />}
        {c.head === 'bun' && <><path d="M -42 -60 Q -40 -104 0 -104 Q 36 -102 42 -74 Q 0 -86 -42 -60 Z" fill={K} /><circle cx={-36} cy={-96} r={20} fill={K} /></>}
      </g>
      {/* front arm, with what it carries */}
      <g transform={`translate(34 -366) rotate(${-hand * 110})`}>
        <path d={d([[-12, 0], [12, 0], [16, 110], [4, 132], [-10, 112]])} fill={c.skin} stroke={K} strokeWidth={6} strokeLinejoin="round" />
        <rect x={-13} y={88} width={28} height={8} fill={YEL} stroke={K} strokeWidth={2} /><rect x={-13} y={26} width={27} height={10} fill={YEL} stroke={K} strokeWidth={2} />
        {c.staff && <line x1={6} y1={-60} x2={6} y2={330} stroke={BROWN} strokeWidth={9} transform={`rotate(${hand * 110} 6 120)`} />}
        {c.pot && <g transform={`translate(4 ${-hand * 0}) rotate(${hand * 110} 0 120)`}><ellipse cx={0} cy={-150} rx={40} ry={34} fill="#c9762c" stroke={K} strokeWidth={6} /><rect x={-20} y={-196} width={40} height={18} fill="#c9762c" stroke={K} strokeWidth={6} /></g>}
      </g>
    </g>
  );
};
const Tree: React.FC<{ x: number; y: number; s?: number; sway?: number }> = ({ x, y, s = 1, sway = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -18 0 Q -10 -120 -16 -230 L 16 -230 Q 10 -120 22 0 Z" fill={BROWN} stroke={K} strokeWidth={6} />
    {Array.from({ length: 9 }, (_, i) => { const a = -Math.PI + (i / 8) * Math.PI, r = 120; return (
      <g key={i} transform={`translate(${Math.cos(a) * r * 0.9} ${-250 + Math.sin(a) * r}) rotate(${(a * 180) / Math.PI + 90 + sway * 4})`}>
        <path d="M 0 30 Q -34 -20 0 -70 Q 34 -20 0 30 Z" fill={i % 2 ? GRN : '#3fa35a'} stroke={K} strokeWidth={3} /><path d="M 0 24 L 0 -60" stroke={K} strokeWidth={2} />
      </g>
    ); })}
    <path d="M -70 -250 Q 0 -300 70 -250 Q 0 -220 -70 -250 Z" fill="#3fa35a" stroke={K} strokeWidth={3} />
    <g transform="translate(40 -330)"><path d="M -20 0 Q 0 -24 26 -8 L 40 -14 L 30 0 Q 0 14 -20 0 Z" fill={YEL} stroke={K} strokeWidth={3} /><circle cx={16} cy={-8} r={3} fill={K} /></g>
  </g>
);
const Hut: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-110} y={-150} width={220} height={150} fill={WHITE} stroke={K} strokeWidth={6} />
    <path d={d([[-140, -150], [0, -260], [140, -150]])} fill={BROWN} stroke={K} strokeWidth={6} />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-120 + i * 40} -152 L ${-60 + i * 22} -230`} stroke={K} strokeWidth={2} opacity={0.6} />)}
    <path d="M -30 0 L -30 -90 Q 0 -120 30 -90 L 30 0 Z" fill={NAVY} stroke={K} strokeWidth={6} />
    {[-80, 80].map((dx) => <g key={dx}><rect x={dx - 20} y={-120} width={40} height={40} fill={YEL} stroke={K} strokeWidth={3} /><path d={`M ${dx} -120 L ${dx} -80 M ${dx - 20} -100 L ${dx + 20} -100`} stroke={K} strokeWidth={2} /></g>)}
  </g>
);

/** The ground line painted as a strip of grass tufts and little flowers, so the figures stand in a place. */
const Grass: React.FC<{ y: number; x0?: number; x1?: number; seed?: number }> = ({ y, x0 = 0, x1 = W, seed = 1 }) => (
  <g>
    {Array.from({ length: Math.floor((x1 - x0) / 46) }, (_, i) => { const x = x0 + 20 + i * 46 + rnd(seed + i) * 14, h = 18 + rnd(seed + i * 7) * 16; return (
      <g key={i} transform={`translate(${x} ${y})`}>
        <path d={`M -10 0 Q -12 ${-h * 0.6} -16 ${-h} M 0 0 L 0 ${-h * 1.2} M 10 0 Q 12 ${-h * 0.6} 16 ${-h}`} stroke={GRN} strokeWidth={5} strokeLinecap="round" fill="none" />
        {i % 3 === 0 && <><circle cx={0} cy={-h * 1.2 - 4} r={6} fill={i % 2 ? YEL : WHITE} stroke={K} strokeWidth={2} /></>}
      </g>
    ); })}
  </g>
);
/** The village well: a round stone wall in brick courses, two posts and a beam with a pulley and a rope going down. */
const Well: React.FC<{ x: number; y: number; s?: number; t?: number }> = ({ x, y, s = 1, t = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-110, 110].map((dx) => <rect key={dx} x={dx - 10} y={-330} width={20} height={250} fill={BROWN} stroke={K} strokeWidth={6} />)}
    <rect x={-140} y={-344} width={280} height={24} fill={BROWN} stroke={K} strokeWidth={6} />
    <circle cx={0} cy={-300} r={22} fill={YEL} stroke={K} strokeWidth={5} /><circle cx={0} cy={-300} r={6} fill={K} />
    <line x1={14} y1={-300} x2={14} y2={-150 + Math.sin(t * 1.3) * 10} stroke={K} strokeWidth={4} />
    <path d={`M -6 ${-150 + Math.sin(t * 1.3) * 10} h 40 l -6 36 h -28 Z`} fill="#c9762c" stroke={K} strokeWidth={4} />
    <path d="M -150 -100 Q 0 -140 150 -100 L 150 0 Q 0 30 -150 0 Z" fill={CREAM} stroke={K} strokeWidth={6} />
    {[-70, -40].map((yy, r) => <path key={yy} d={`M -150 ${yy} Q 0 ${yy - 34} 150 ${yy}`} fill="none" stroke={K} strokeWidth={3} />)}
    {Array.from({ length: 10 }, (_, i) => <line key={i} x1={-135 + i * 30 + ((i % 2) * 15)} y1={-104 + Math.abs(i - 4.5) * 3} x2={-135 + i * 30 + ((i % 2) * 15)} y2={-74 + Math.abs(i - 4.5) * 3} stroke={K} strokeWidth={3} />)}
    <path d="M -150 -100 Q 0 -140 150 -100 Q 0 -70 -150 -100 Z" fill={NAVY} stroke={K} strokeWidth={5} />
  </g>
);
/** A parrot in flight, green with a red beak, wings beating with `flap`. */
const Parrot: React.FC<{ x: number; y: number; s?: number; flap?: number }> = ({ x, y, s = 1, flap = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -60 6 L -110 30 L -100 10 L -120 0 Z" fill={GRN} stroke={K} strokeWidth={3} strokeLinejoin="round" />
    <path d="M -60 0 Q -20 -26 30 -10 Q 50 0 30 12 Q -10 24 -60 0 Z" fill={GRN} stroke={K} strokeWidth={4} />
    <path d={`M -20 -8 Q -10 ${-60 * flap - 10} 20 ${-50 * flap - 6} Q 10 -12 -20 -8 Z`} fill="#3fa35a" stroke={K} strokeWidth={3} />
    <circle cx={36} cy={-6} r={14} fill={GRN} stroke={K} strokeWidth={4} /><circle cx={40} cy={-9} r={3} fill={K} />
    <path d="M 48 -8 Q 62 -4 52 8 Z" fill={RED} stroke={K} strokeWidth={3} />
  </g>
);
/**
 * A painted panel from a picture (`images`): it fills its place on the scroll and the camera drifts slowly across it,
 * as a storyteller's lamp moves along the cloth.
 */
const Painting: React.FC<{ src: string; x: number; y: number; w: number; h: number; t: number; id: string }> = ({ src, x, y, w, h, t, id }) => {
  const z = 1.06 + 0.04 * clamp(t / 6), dx = Math.sin(t * 0.25) * w * 0.02;
  return (
    <g>
      <defs><clipPath id={`${id}-c`}><rect x={x} y={y} width={w} height={h} /></clipPath></defs>
      <g clipPath={`url(#${id}-c)`}><image href={src} x={x + dx - (w * (z - 1)) / 2} y={y - (h * (z - 1)) / 2} width={w * z} height={h * z} preserveAspectRatio="xMidYMid slice" /></g>
    </g>
  );
};
/** A painted cow, white with a garland and painted horns, walking on (x, y); `step` works her legs. */
const Cow: React.FC<{ x: number; y: number; s?: number; face?: 1 | -1; step?: number; nod?: number }> = ({ x, y, s = 1, face = 1, step = 0, nod = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${face * s} ${s})`}>
    {[[-110, -1], [-80, 1], [80, -1], [110, 1]].map(([lx, k], i) => <g key={i} transform={`translate(${lx} -130) rotate(${k * step * 12})`}>
      <path d={d([[-12, 0], [12, 0], [10, 116], [16, 130], [-14, 130], [-10, 116]])} fill={i % 2 ? WHITE : '#ece1c8'} stroke={K} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-12} y={100} width={24} height={8} fill={YEL} stroke={K} strokeWidth={2} />
    </g>)}
    <path d="M -150 -230 Q -160 -140 -120 -120 L 130 -120 Q 170 -150 150 -230 Q 0 -262 -150 -230 Z" fill={WHITE} stroke={K} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -150 -220 Q -190 -190 -186 -120" fill="none" stroke={K} strokeWidth={5} /><circle cx={-186} cy={-116} r={9} fill={K} />
    {[[-70, -200], [20, -176], [90, -206]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx={24} ry={16} fill={i % 2 ? '#c9762c' : K} opacity={0.85} />)}
    {/* a cloth on her back, patterned like the people's */}
    <path d={d([[-60, -250], [60, -250], [70, -150], [-70, -150]])} fill={RED} stroke={K} strokeWidth={5} />
    {[-40, -10, 20, 50].map((dx) => <circle key={dx} cx={dx - 4} cy={-200} r={6} fill={YEL} stroke={K} strokeWidth={2} />)}
    <path d={`M -70 -156 ${Array.from({ length: 7 }, (_, i) => `L ${-70 + i * 20 + 10} -138 L ${-70 + (i + 1) * 20} -156`).join(' ')}`} fill={YEL} stroke={K} strokeWidth={2} strokeLinejoin="round" />
    <g transform={`translate(150 -220) rotate(${nod * 8})`}>
      <path d="M -10 -20 Q 40 -40 76 -10 Q 92 20 76 44 Q 50 60 20 40 Q 0 20 -10 -20 Z" fill={WHITE} stroke={K} strokeWidth={6} strokeLinejoin="round" />
      <path d="M 20 -28 Q 10 -80 -16 -90 M 50 -30 Q 66 -80 96 -86" fill="none" stroke={K} strokeWidth={12} strokeLinecap="round" />
      <path d="M 20 -28 Q 10 -80 -16 -90 M 50 -30 Q 66 -80 96 -86" fill="none" stroke={YEL} strokeWidth={6} strokeLinecap="round" />
      <path d="M 38 -6 Q 52 -16 64 -6 Q 52 2 38 -6 Z" fill={WHITE} stroke={K} strokeWidth={3} /><circle cx={52} cy={-6} r={4} fill={K} />
      <path d="M 0 30 Q 30 70 70 44" fill="none" stroke={K} strokeWidth={8} />{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={10 + k * 14} cy={44 + Math.sin(k) * 8} r={6} fill={k % 2 ? YEL : RED} stroke={K} strokeWidth={2} />)}
    </g>
  </g>
);
/**
 * The painted finish laid over a whole scene: hand-ground colour never lies flat, so a slow mottle and the weave of the
 * cloth the scroll is painted on show through every colour, and edges wander by a pixel or two like a brush's.
 */
const Gouache: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <>
    <defs>
      <filter id={`${id}-brush`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={9} /><feDisplacementMap in="SourceGraphic" scale={3.5} /></filter>
      <filter id={`${id}-paint`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={3} seed={5} result="m" />
        <feTurbulence type="fractalNoise" baseFrequency="0.7 0.7" numOctaves={1} seed={2} result="w" />
        <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.18  0 0 0 0 0.08  1.3 0 0 0 -0.5" result="mm" />
        <feColorMatrix in="w" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.1  0 0.9 0 0 -0.38" result="ww" />
        <feMerge><feMergeNode in="mm" /><feMergeNode in="ww" /></feMerge>
      </filter>
    </defs>
    <g filter={`url(#${id}-brush)`}>{children}</g>
    <rect x={0} y={0} width={W} height={H} filter={`url(#${id}-paint)`} style={{ mixBlendMode: 'multiply' }} opacity={0.4} />
  </>
);

// ---------------------------------------------------------------- scenes

/** Scroll unroll: a rolled scroll on a dark wall opens downward to show its first panel and the story's name. */
const ScrollUnroll: React.FC<SceneProps> = ({ palette, at = 0, title = 'The well of the thieves', sub = 'a tale from the village', images }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), u = ramp(t, 0.3, 2.0, inOut), sw = 1180, x0 = (W - sw) / 2, top = 60, full = 960, hh = full * u;
  return (
    <AbsoluteFill style={{ background: '#2a160c' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><Gouache id="cg0">
        <defs><clipPath id="cu-open"><rect x={x0} y={top} width={sw} height={hh} /></clipPath></defs>
        <rect x={x0 + 18} y={top + 14} width={sw} height={hh} fill="#000" opacity={0.35} />
        <g clipPath="url(#cu-open)">
          <Sown x={x0} y={top} w={sw} h={full} seed={3} n={70} />
          <Border y={top} h={60} x0={x0} x1={x0 + sw} />
          {images?.[0] ? <Painting src={images[0]} x={x0} y={top + 60} w={sw} h={784} t={t} id="cu-p" /> : <>
          <Tree x={x0 + 180} y={top + 820} s={1.1} sway={Math.sin(t * 1.5)} />
          <Hut x={x0 + 880} y={top + 820} s={1.1} />
          {[0, 1, 2].map((k) => <Parrot key={k} x={x0 + 260 + k * 170 + ((t * 70) % 400)} y={top + 200 + k * 46 + Math.sin(t * 2 + k) * 10} s={0.8} flap={0.5 + 0.5 * Math.sin(t * 10 + k * 2)} />)}
          <Figure id="cu-a" x={x0 + 470} y={top + 830} dress={DRESSES[0]} hand={ramp(t, 2.4, 0.5, back) * 0.6} look={Math.sin(t) * 0.3} />
          <Figure id="cu-b" x={x0 + 640} y={top + 830} face={-1} dress={DRESSES[1]} />
          <Grass y={top + 832} x0={x0} x1={x0 + sw} seed={5} /><rect x={x0} y={top + 830} width={sw} height={14} fill={GRN} stroke={K} strokeWidth={3} /></>}
          <Border y={top + full - 116} h={116} x0={x0} x1={x0 + sw} />
        </g>
        {/* the rods: top fixed, bottom rolls down with the paper */}
        {[top - 10, top + hh - 10].map((y, i) => <g key={i}><rect x={x0 - 40} y={y} width={sw + 80} height={i ? 40 : 26} rx={14} fill="#8a5a2c" stroke={K} strokeWidth={6} />{[x0 - 60, x0 + sw + 40].map((cx) => <circle key={cx} cx={cx + 10} cy={y + (i ? 20 : 13)} r={i ? 26 : 18} fill={YEL} stroke={K} strokeWidth={6} />)}</g>)}
        <Cartouche x={W / 2} y={top + full - 76} text={title} sub={sub} u={ramp(t, 2.2, 0.6)} size={50} />
      </Gouache></svg>
    </AbsoluteFill>
  );
};

/** Panel to panel: the camera slides down the scroll from one painted panel to the next; each border names its panel. */
const PanelToPanel: React.FC<SceneProps> = ({ palette, at = 0, items = ['The thieves come at night', 'The farmer hears them', 'He tells his wife a trick'], images }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), PH = 760, BH = 150, n = Math.min(3, items.length);
  const stops = Array.from({ length: n }, (_, i) => i * (PH + BH)), seg = 6.5 / n;
  const k = Math.min(n - 1, Math.floor(t / seg)), local = t - k * seg, move = inOut(clamp((local - (seg - 0.75)) / 0.75));
  const camY = lerp(stops[k], stops[Math.min(n - 1, k + 1)], k < n - 1 ? move : 0);
  return (
    <AbsoluteFill style={{ background: RED }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><Gouache id="cg1">
        <g transform={`translate(0 ${-camY})`}>
          {Array.from({ length: n }, (_, i) => {
            const y = i * (PH + BH), lt = t - i * seg;
            return (
              <g key={i}>
                <Sown x={0} y={y} w={W} h={PH} seed={i * 50 + 1} n={90} />
                {images?.[i] && <Painting src={images[i]} x={0} y={y} w={W} h={PH + 20} t={lt} id={`pp-p${i}`} />}
                {!images?.[i] && i === 0 && <><Hut x={1450} y={y + 690} s={1.2} /><Well x={1080} y={y + 700} s={1.05} t={lt} /><g opacity={0.95}><path d={`M 0 ${y} L ${W} ${y} L ${W} ${y + 220} L 0 ${y + 220} Z`} fill={NAVY} opacity={0.55} /><circle cx={360} cy={y + 110} r={60} fill={WHITE} stroke={K} strokeWidth={6} /></g>
                  {[0, 1, 2].map((j) => <Figure key={j} id={`pp-t${j}`} x={300 + j * 220 + lt * 40} y={y + 700} s={0.95} dress={{ ...DRESSES[2], cloth: K, cloth2: '#3a3a3a', skin: '#9a6a4a' }} step={Math.sin(lt * 6 + j)} />)}</>}
                {!images?.[i] && i === 1 && <><Hut x={420} y={y + 690} s={1.2} /><Cow x={1200} y={y + 700} s={1.0} face={-1} nod={Math.sin(lt * 1.6)} /><Figure id="pp-f" x={860} y={y + 700} s={1.18} dress={DRESSES[0]} look={Math.sin(lt * 2)} hand={ramp(lt, 0.6, 0.5, back) * 0.5} /><Tree x={1500} y={y + 700} sway={Math.sin(t)} /></>}
                {!images?.[i] && i === 2 && <><Figure id="pp-h" x={760} y={y + 700} s={1.18} dress={DRESSES[0]} hand={0.4 + Math.sin(lt * 4) * 0.15} /><Figure id="pp-w" x={1060} y={y + 700} s={1.18} face={-1} dress={DRESSES[1]} look={-0.2} /><Hut x={1560} y={y + 690} /><Tree x={300} y={y + 700} s={0.9} sway={Math.sin(t + 1)} /></>}
                {!images?.[i] && <><Grass y={y + 702} seed={i * 13 + 2} /><rect x={0} y={y + 700} width={W} height={16} fill={GRN} stroke={K} strokeWidth={3} /></>}
                <Border y={y + PH - 40} h={BH + 40} />
                <Cartouche x={W / 2} y={y + PH + 34} text={items[i]} u={ramp(lt, 0.25, 0.5)} size={54} />
              </g>
            );
          })}
        </g>
      </Gouache></svg>
    </AbsoluteFill>
  );
};

/** Procession: villagers walk across one long red panel, carrying pots and staffs, counted as they pass the shrine. */
/** A painted villager from a picture, walking: bobs with the step and leans a touch into it. Feet at (x, y). */
const Walker: React.FC<{ src: string; x: number; y: number; h: number; t: number; k: number }> = ({ src, x, y, h, t, k }) => {
  const ph = t * 5 + k, bob = Math.abs(Math.sin(ph)) * 8, lean = Math.sin(ph) * 1.6;
  // the legs (below the hip) shear back and forth about the hip with the step, so the feet stride while the body rides
  const hip = h * 0.44, sh = Math.sin(ph) * 12, id = `wk-${k}`, img = <image href={src} x={-h * 0.3} y={-h} width={h * 0.6} height={h} preserveAspectRatio="xMidYMax meet" />;
  return <g transform={`translate(${x} ${y - bob}) rotate(${lean})`}>
    <defs><clipPath id={`${id}-up`}><rect x={-h} y={-h * 1.1} width={h * 2} height={h * 1.1 - hip + 6} /></clipPath><clipPath id={`${id}-dn`}><rect x={-h} y={-hip} width={h * 2} height={hip + 20} /></clipPath></defs>
    <ellipse cx={0} cy={bob + 2} rx={h * 0.16} ry={10} fill={K} opacity={0.25} />
    <g clipPath={`url(#${id}-dn)`}><g transform={`translate(0 ${-hip}) skewX(${sh}) translate(0 ${hip})`}>{img}</g></g>
    <g clipPath={`url(#${id}-up)`}>{img}</g>
  </g>;
};

const Procession: React.FC<SceneProps> = ({ palette, at = 0, title = 'The whole village came', values = [5], images }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), n = Math.max(2, Math.min(7, Math.round(values[0] ?? 5)));
  const passX = 1350, speed = 300, xs = Array.from({ length: n }, (_, i) => 700 - i * 210 + t * speed), counted = xs.filter((x) => x > passX).length;
  const since = counted ? t - (passX - 700 + (counted - 1) * 210) / speed : 9, pulse = Math.max(0, 1 - since / 0.25);
  return (
    <AbsoluteFill style={{ background: RED }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><Gouache id="cg2">
        <Sown x={0} y={0} w={W} h={H} seed={77} n={110} />
        <Border y={0} h={80} />
        <g transform="translate(1560 830)">
          <rect x={-120} y={-40} width={240} height={40} fill={WHITE} stroke={K} strokeWidth={6} />
          <rect x={-90} y={-240} width={180} height={200} fill={YEL} stroke={K} strokeWidth={6} />
          <path d="M -110 -240 L 0 -360 L 110 -240 Z" fill={RED} stroke={K} strokeWidth={6} /><circle cx={0} cy={-370} r={14} fill={YEL} stroke={K} strokeWidth={3} />
          <path d="M -30 -40 L -30 -150 Q 0 -190 30 -150 L 30 -40 Z" fill={NAVY} stroke={K} strokeWidth={6} />
          <circle cx={0} cy={-120} r={14} fill={YEL} opacity={0.6 + 0.4 * Math.sin(t * 9)} />
        </g>
        {xs.map((x, i) => x > -150 && x < W + 150 ? i !== 2 && images?.length ? <Walker key={i} src={images[(i > 2 ? i - 1 : i) % images.length]} x={x} y={836} h={i % 2 ? 400 : 420} t={t} k={i} /> : i === 2 ? <Cow key={i} x={x} y={830 - Math.abs(Math.sin(t * 5 + i)) * 4} s={0.72} step={Math.sin(t * 5 + i)} nod={Math.sin(t * 2.5)} /> : <Figure key={i} id={`pr-${i}`} x={x} y={830 - Math.abs(Math.sin(t * 5 + i)) * 6} s={0.9} dress={DRESSES[i % DRESSES.length]} step={Math.sin(t * 5 + i)} /> : null)}
        <Grass y={832} seed={40} /><rect x={0} y={830} width={W} height={16} fill={GRN} stroke={K} strokeWidth={3} />
        <Border y={H - 160} h={160} />
        <Cartouche x={W / 2 - 160} y={H - 80} text={title} u={ramp(t, 0.3, 0.5)} size={50} />
        <g transform={`translate(${W - 220} ${H - 80})`}>
          <circle r={58} fill={CREAM} stroke={K} strokeWidth={5} /><circle r={48} fill="none" stroke={RED} strokeWidth={3} />
          <text y={22} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={64} fill={K} transform={`scale(${1 + 0.3 * pulse})`}>{counted}</text>
        </g>
      </Gouache></svg>
    </AbsoluteFill>
  );
};

/** Framed one: a single god or hero painted large inside an arch, the border flowering round them as the camera leans in. */
const FramedOne: React.FC<SceneProps> = ({ palette, at = 0, title = 'The keeper of the village', sub = 'who keeps the wells sweet', images }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), z = lerp(1, 1.08, inOut(clamp(t / 5))), bloom = ramp(t, 0.2, 1.6, (x) => x);
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}><Gouache id="cg3">
        <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-W / 2} ${-H / 2})`}>
          <Sown x={0} y={0} w={W} h={H} seed={91} n={40} />
          {/* the arch frame: petals bloom round it from the top */}
          <path d={`M 560 900 L 560 380 Q 560 120 960 100 Q 1360 120 1360 380 L 1360 900 Z`} fill="none" stroke={YEL} strokeWidth={22} />
          <path d={`M 560 900 L 560 380 Q 560 120 960 100 Q 1360 120 1360 380 L 1360 900 Z`} fill="none" stroke={K} strokeWidth={6} />
          {Array.from({ length: 34 }, (_, i) => {
            const u = i / 33, ang = Math.PI * (1 - u), onArch = u > 0.2 && u < 0.8, side = u <= 0.2 ? 0 : u >= 0.8 ? 1 : -1;
            const [px, py] = onArch ? [960 + Math.cos(ang) * 400, 380 - Math.sin(ang) * 280 * 1.0] : side === 0 ? [520, 900 - (u / 0.2) * 520] : [1400, 380 + ((u - 0.8) / 0.2) * 520];
            const show = clamp(bloom * 1.6 - Math.abs(u - 0.5) * 1.6);
            return show > 0 ? <g key={i} transform={`translate(${px} ${py}) scale(${back(show) * 0.9})`}>{[0, 1, 2, 3, 4, 5].map((k) => <ellipse key={k} cx={0} cy={-14} rx={8} ry={16} fill={i % 2 ? YEL : WHITE} stroke={K} strokeWidth={2} transform={`rotate(${k * 60})`} />)}<circle r={7} fill={RED} stroke={K} strokeWidth={2} /></g> : null;
          })}
          {/* a lotus seat: two rows of petals opening under the feet */}
          <g transform="translate(960 900)">
            {[-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => <path key={`${k}${i}`} d={`M 0 0 Q ${k * (60 + i * 50)} -20 ${k * (90 + i * 55)} -86 Q ${k * (30 + i * 46)} -60 0 0 Z`} fill={i % 2 ? '#f49ab0' : '#f7c1cf'} stroke={K} strokeWidth={4} strokeLinejoin="round" />))}
            {[-120, -60, 0, 60, 120].map((dx) => <path key={dx} d={`M ${dx} -40 Q ${dx - 34} -90 ${dx} -130 Q ${dx + 34} -90 ${dx} -40 Z`} fill="#f7c1cf" stroke={K} strokeWidth={4} />)}
            <rect x={-250} y={-6} width={500} height={20} rx={8} fill={GRN} stroke={K} strokeWidth={4} />
          </g>
          {images?.[0] && <g>
            {/* a painted god from a picture: the flame halo behind the crown, breathing a little on the lotus */}
            <g transform="translate(960 262)">
              {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + t * 0.15; return <path key={i} d="M -18 -128 Q 0 -180 18 -128 Z" fill={i % 2 ? YEL : '#f08a24'} stroke={K} strokeWidth={3} transform={`rotate(${(a * 180) / Math.PI})`} />; })}
              <circle r={128} fill={YEL} stroke={K} strokeWidth={5} /><circle r={106} fill={RED} stroke={K} strokeWidth={3} />
              {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 117} cy={Math.sin(a) * 117} r={4} fill={WHITE} />; })}
            </g>
            <g transform={`translate(960 868) scale(${1 + Math.sin(t * 1.4) * 0.006})`}><image href={images[0]} x={-185} y={-760} width={370} height={760} preserveAspectRatio="xMidYMax meet" /></g>
          </g>}
          {!images?.[0] && <>
          {/* the god's halo of flame petals and two more arms raised behind, holding the conch and the wheel */}
          <g transform="translate(960 830) scale(1.12)">
            <g transform="translate(0 -452)">
              {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + t * 0.15; return <path key={i} d="M -16 -112 Q 0 -160 16 -112 Z" fill={i % 2 ? YEL : '#f08a24'} stroke={K} strokeWidth={3} transform={`rotate(${(a * 180) / Math.PI})`} />; })}
              <circle r={112} fill={YEL} stroke={K} strokeWidth={5} /><circle r={92} fill={RED} stroke={K} strokeWidth={3} />
              {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <circle key={i} cx={Math.cos(a) * 102} cy={Math.sin(a) * 102} r={4} fill={WHITE} />; })}
            </g>
            {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 46} -364) rotate(${-k * (122 + Math.sin(t * 1.2 + k) * 4)})`}>
              <path d="M -12 0 L 12 0 L 14 120 L -12 120 Z" fill={GOD.skin} stroke={K} strokeWidth={6} strokeLinejoin="round" />
              <rect x={-13} y={30} width={27} height={10} fill={YEL} stroke={K} strokeWidth={2} /><rect x={-13} y={96} width={27} height={9} fill={YEL} stroke={K} strokeWidth={2} />
              <g transform={`translate(0 150) rotate(${k * 122})`}>
                {k < 0
                  ? <g><path d="M -26 10 Q -30 -30 0 -40 Q 34 -36 30 0 Q 20 30 0 34 Q -20 30 -26 10 Z" fill={WHITE} stroke={K} strokeWidth={5} /><path d="M -8 -20 Q 14 -24 12 0 Q 6 14 -6 8" fill="none" stroke={K} strokeWidth={3} /></g>
                  : <g transform={`rotate(${t * 60})`}><circle r={34} fill={YEL} stroke={K} strokeWidth={5} /><circle r={10} fill={RED} stroke={K} strokeWidth={3} />{Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={0} x2={Math.cos((i / 8) * Math.PI * 2) * 30} y2={Math.sin((i / 8) * Math.PI * 2) * 30} stroke={K} strokeWidth={3} />)}</g>}
              </g>
            </g>)}
          </g>
          <Figure id="fo-g" x={960} y={830} s={1.12} dress={GOD} hand={0.55 + Math.sin(t * 1.4) * 0.05} look={Math.sin(t * 0.8) * 0.2} />
          {/* a long garland of flowers from the shoulders to the knees */}
          <g transform="translate(960 830) scale(1.12)">
            {Array.from({ length: 23 }, (_, i) => { const u = i / 22, a = Math.PI * u, gx = -46 * Math.cos(a), gy = -372 + Math.sin(a) * 210; return <circle key={i} cx={gx} cy={gy} r={9} fill={i % 3 === 0 ? RED : i % 3 === 1 ? WHITE : YEL} stroke={K} strokeWidth={2.5} />; })}
          </g>
          </>}
        </g>
        <Border y={H - 150} h={150} />
        <Cartouche x={W / 2} y={H - 96} text={title} sub={sub} u={ramp(t, 1.6, 0.6)} size={48} />
      </Gouache></svg>
    </AbsoluteFill>
  );
};

export const CHERIYAL_LOOKS = [CHERIYAL_SCROLL];
export const CHERIYAL_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'cheriyal-scroll/scroll-unroll': ScrollUnroll,
  'cheriyal-scroll/panel-to-panel': PanelToPanel,
  'cheriyal-scroll/procession': Procession,
  'cheriyal-scroll/framed-one': FramedOne,
};
