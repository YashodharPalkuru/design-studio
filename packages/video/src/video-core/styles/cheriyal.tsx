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
  const s = fit(text, size, 1200, 0.6), w = Math.min(1500, Math.max(420, text.length * s * 0.6 + 120)), h = sub ? s + 80 : s + 46;
  return (
    <g transform={`translate(${x} ${y}) scale(${lerp(0.9, 1, easeOut(u))})`} opacity={easeOut(u)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill={CREAM} stroke={K} strokeWidth={5} />
      <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx={6} fill="none" stroke={RED} strokeWidth={3} />
      <text x={0} y={sub ? -h / 2 + s + 16 : s * 0.34} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={s} fill={K}>{text}</text>
      {sub && <text x={0} y={h / 2 - 26} textAnchor="middle" fontFamily={BOOK} fontSize={s * 0.55} fill={BROWN}>{sub}</text>}
    </g>
  );
};

// ---------------------------------------------------------------- painted figures and things

type Dress = { skin: string; cloth: string; cloth2: string; head: 'turban' | 'crown' | 'veil' | 'bun'; staff?: boolean; pot?: boolean };
const DRESSES: Dress[] = [
  { skin: PINK, cloth: YEL, cloth2: GRN, head: 'turban', staff: true },
  { skin: '#e9a77d', cloth: BLU, cloth2: YEL, head: 'veil', pot: true },
  { skin: PINK, cloth: GRN, cloth2: RED, head: 'turban' },
  { skin: '#e9a77d', cloth: '#8e3a8a', cloth2: YEL, head: 'veil' },
  { skin: PINK, cloth: WHITE, cloth2: BLU, head: 'bun' },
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
        <path d={d([[-12, 0], [12, 0], [12, 140], [34, 150], [-12, 150]])} fill={c.skin} stroke={K} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-12} y={128} width={24} height={8} fill={YEL} stroke={K} strokeWidth={2} />
      </g>)}
      {/* lower cloth: a dhoti, or a saree to the ankle */}
      <path d={saree ? d([[-56, -290], [56, -290], [70, -10], [-64, -10]]) : d([[-58, -290], [58, -290], [66, -150], [10, -130], [-60, -150]])} fill={`url(#${id}-stripe)`} stroke={K} strokeWidth={4} strokeLinejoin="round" />
      {/* torso and back arm */}
      <path d={d([[-30, -370], [-58, -330], [-70, -260], [-58, -250], [-44, -320]])} fill={c.skin} stroke={K} strokeWidth={4} strokeLinejoin="round" />
      <path d={d([[-50, -380], [50, -380], [58, -280], [-58, -280]])} fill={`url(#${id}-dots)`} stroke={K} strokeWidth={4} strokeLinejoin="round" />
      {saree && <path d={d([[-54, -384], [40, -384], [60, -300], [-20, -380], [-56, -300]])} fill={c.cloth2} stroke={K} strokeWidth={4} strokeLinejoin="round" />}
      {/* head: three-quarter face with a big almond eye */}
      <g transform={`translate(0 -400) rotate(${look * 6})`}>
        <rect x={-12} y={-10} width={24} height={26} fill={c.skin} stroke={K} strokeWidth={4} />
        <path d="M -40 -50 Q -42 -96 0 -100 Q 40 -98 44 -60 L 52 -40 L 42 -34 L 44 -20 Q 30 2 0 0 Q -36 -4 -40 -50 Z" fill={c.skin} stroke={K} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 4 -56 Q 22 -72 40 -56 Q 22 -44 4 -56 Z" fill={WHITE} stroke={K} strokeWidth={3} /><circle cx={24} cy={-56} r={6} fill={K} />
        <path d="M 2 -74 Q 22 -86 42 -72" fill="none" stroke={K} strokeWidth={4} />
        <path d="M 22 -18 Q 32 -12 40 -20" fill="none" stroke={RED} strokeWidth={4} />
        <circle cx={-30} cy={-40} r={7} fill={YEL} stroke={K} strokeWidth={2} />
        {c.head === 'turban' && <path d="M -46 -70 Q -40 -128 6 -126 Q 50 -122 46 -78 Q 0 -96 -46 -70 Z" fill={c.cloth2} stroke={K} strokeWidth={4} />}
        {c.head === 'crown' && <><path d={d([[-44, -84], [40, -84], [34, -150], [14, -126], [0, -190], [-14, -126], [-34, -150]])} fill={YEL} stroke={K} strokeWidth={4} strokeLinejoin="round" />{[-24, 0, 24].map((dx) => <circle key={dx} cx={dx} cy={-100} r={5} fill={RED} stroke={K} strokeWidth={2} />)}</>}
        {c.head === 'veil' && <path d="M -56 -20 Q -60 -110 0 -112 Q 30 -110 44 -84 Q 0 -96 -30 -60 Q -40 -30 -36 0 Z" fill={c.cloth2} stroke={K} strokeWidth={4} />}
        {c.head === 'bun' && <><path d="M -42 -60 Q -40 -104 0 -104 Q 36 -102 42 -74 Q 0 -86 -42 -60 Z" fill={K} /><circle cx={-36} cy={-96} r={20} fill={K} /></>}
      </g>
      {/* front arm, with what it carries */}
      <g transform={`translate(34 -366) rotate(${-hand * 110})`}>
        <path d={d([[-12, 0], [12, 0], [16, 110], [4, 132], [-10, 112]])} fill={c.skin} stroke={K} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-13} y={88} width={28} height={8} fill={YEL} stroke={K} strokeWidth={2} />
        {c.staff && <line x1={6} y1={-60} x2={6} y2={330} stroke={BROWN} strokeWidth={9} transform={`rotate(${hand * 110} 6 120)`} />}
        {c.pot && <g transform={`translate(4 ${-hand * 0}) rotate(${hand * 110} 0 120)`}><ellipse cx={0} cy={-150} rx={40} ry={34} fill="#c9762c" stroke={K} strokeWidth={4} /><rect x={-20} y={-196} width={40} height={18} fill="#c9762c" stroke={K} strokeWidth={4} /></g>}
      </g>
    </g>
  );
};
const Tree: React.FC<{ x: number; y: number; s?: number; sway?: number }> = ({ x, y, s = 1, sway = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -18 0 Q -10 -120 -16 -230 L 16 -230 Q 10 -120 22 0 Z" fill={BROWN} stroke={K} strokeWidth={4} />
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
    <rect x={-110} y={-150} width={220} height={150} fill={WHITE} stroke={K} strokeWidth={4} />
    <path d={d([[-140, -150], [0, -260], [140, -150]])} fill={BROWN} stroke={K} strokeWidth={4} />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-120 + i * 40} -152 L ${-60 + i * 22} -230`} stroke={K} strokeWidth={2} opacity={0.6} />)}
    <path d="M -30 0 L -30 -90 Q 0 -120 30 -90 L 30 0 Z" fill={NAVY} stroke={K} strokeWidth={4} />
    {[-80, 80].map((dx) => <g key={dx}><rect x={dx - 20} y={-120} width={40} height={40} fill={YEL} stroke={K} strokeWidth={3} /><path d={`M ${dx} -120 L ${dx} -80 M ${dx - 20} -100 L ${dx + 20} -100`} stroke={K} strokeWidth={2} /></g>)}
  </g>
);

// ---------------------------------------------------------------- scenes

/** Scroll unroll: a rolled scroll on a dark wall opens downward to show its first panel and the story's name. */
const ScrollUnroll: React.FC<SceneProps> = ({ palette, at = 0, title = 'The well of the thieves', sub = 'a tale from the village' }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), u = ramp(t, 0.3, 2.0, inOut), sw = 1180, x0 = (W - sw) / 2, top = 60, full = 960, hh = full * u;
  return (
    <AbsoluteFill style={{ background: '#2a160c' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs><clipPath id="cu-open"><rect x={x0} y={top} width={sw} height={hh} /></clipPath></defs>
        <rect x={x0 + 18} y={top + 14} width={sw} height={hh} fill="#000" opacity={0.35} />
        <g clipPath="url(#cu-open)">
          <Sown x={x0} y={top} w={sw} h={full} seed={3} n={70} />
          <Border y={top} h={60} x0={x0} x1={x0 + sw} />
          <Tree x={x0 + 180} y={top + 820} s={1.1} sway={Math.sin(t * 1.5)} />
          <Hut x={x0 + 880} y={top + 820} s={1.1} />
          <Figure id="cu-a" x={x0 + 470} y={top + 830} dress={DRESSES[0]} hand={ramp(t, 2.4, 0.5, back) * 0.6} look={Math.sin(t) * 0.3} />
          <Figure id="cu-b" x={x0 + 640} y={top + 830} face={-1} dress={DRESSES[1]} />
          <rect x={x0} y={top + 830} width={sw} height={14} fill={GRN} stroke={K} strokeWidth={3} />
          <Border y={top + full - 116} h={116} x0={x0} x1={x0 + sw} />
        </g>
        {/* the rods: top fixed, bottom rolls down with the paper */}
        {[top - 10, top + hh - 10].map((y, i) => <g key={i}><rect x={x0 - 40} y={y} width={sw + 80} height={i ? 40 : 26} rx={14} fill="#8a5a2c" stroke={K} strokeWidth={4} />{[x0 - 60, x0 + sw + 40].map((cx) => <circle key={cx} cx={cx + 10} cy={y + (i ? 20 : 13)} r={i ? 26 : 18} fill={YEL} stroke={K} strokeWidth={4} />)}</g>)}
        <Cartouche x={W / 2} y={top + full - 58} text={title} sub={sub} u={ramp(t, 2.2, 0.6)} size={50} />
      </svg>
    </AbsoluteFill>
  );
};

/** Panel to panel: the camera slides down the scroll from one painted panel to the next; each border names its panel. */
const PanelToPanel: React.FC<SceneProps> = ({ palette, at = 0, items = ['The thieves come at night', 'The farmer hears them', 'He tells his wife a trick'] }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), PH = 760, BH = 150, n = Math.min(3, items.length);
  const stops = Array.from({ length: n }, (_, i) => i * (PH + BH)), seg = 6.5 / n;
  const k = Math.min(n - 1, Math.floor(t / seg)), local = t - k * seg, move = inOut(clamp((local - (seg - 0.75)) / 0.75));
  const camY = lerp(stops[k], stops[Math.min(n - 1, k + 1)], k < n - 1 ? move : 0);
  return (
    <AbsoluteFill style={{ background: RED }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(0 ${-camY})`}>
          {Array.from({ length: n }, (_, i) => {
            const y = i * (PH + BH), lt = t - i * seg;
            return (
              <g key={i}>
                <Sown x={0} y={y} w={W} h={PH} seed={i * 50 + 1} n={90} />
                {i === 0 && <><Hut x={1450} y={y + 690} s={1.2} /><g opacity={0.95}><path d={`M 0 ${y} L ${W} ${y} L ${W} ${y + 220} L 0 ${y + 220} Z`} fill={NAVY} opacity={0.55} /><circle cx={360} cy={y + 110} r={60} fill={WHITE} stroke={K} strokeWidth={4} /></g>
                  {[0, 1, 2].map((j) => <Figure key={j} id={`pp-t${j}`} x={300 + j * 220 + lt * 40} y={y + 700} s={0.95} dress={{ ...DRESSES[2], cloth: K, cloth2: '#3a3a3a', skin: '#9a6a4a' }} step={Math.sin(lt * 6 + j)} />)}</>}
                {i === 1 && <><Hut x={420} y={y + 690} s={1.2} /><Figure id="pp-f" x={900} y={y + 700} dress={DRESSES[0]} look={Math.sin(lt * 2)} hand={ramp(lt, 0.6, 0.5, back) * 0.5} /><Tree x={1500} y={y + 700} sway={Math.sin(t)} /></>}
                {i === 2 && <><Figure id="pp-h" x={760} y={y + 700} dress={DRESSES[0]} hand={0.4 + Math.sin(lt * 4) * 0.15} /><Figure id="pp-w" x={1080} y={y + 700} face={-1} dress={DRESSES[1]} look={-0.2} /><Hut x={1560} y={y + 690} /><Tree x={300} y={y + 700} s={0.9} sway={Math.sin(t + 1)} /></>}
                <rect x={0} y={y + 700} width={W} height={16} fill={GRN} stroke={K} strokeWidth={3} />
                <Border y={y + PH - 40} h={BH + 40} />
                <Cartouche x={W / 2} y={y + PH + 34} text={items[i]} u={ramp(lt, 0.25, 0.5)} size={54} />
              </g>
            );
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** Procession: villagers walk across one long red panel, carrying pots and staffs, counted as they pass the shrine. */
const Procession: React.FC<SceneProps> = ({ palette, at = 0, title = 'The whole village came', values = [5] }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), n = Math.max(2, Math.min(7, Math.round(values[0] ?? 5)));
  const passX = 1350, speed = 300, xs = Array.from({ length: n }, (_, i) => 700 - i * 210 + t * speed), counted = xs.filter((x) => x > passX).length;
  const since = counted ? t - (passX - 700 + (counted - 1) * 210) / speed : 9, pulse = Math.max(0, 1 - since / 0.25);
  return (
    <AbsoluteFill style={{ background: RED }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <Sown x={0} y={0} w={W} h={H} seed={77} n={110} />
        <Border y={0} h={80} />
        <g transform="translate(1560 830)">
          <rect x={-120} y={-40} width={240} height={40} fill={WHITE} stroke={K} strokeWidth={4} />
          <rect x={-90} y={-240} width={180} height={200} fill={YEL} stroke={K} strokeWidth={4} />
          <path d="M -110 -240 L 0 -360 L 110 -240 Z" fill={RED} stroke={K} strokeWidth={4} /><circle cx={0} cy={-370} r={14} fill={YEL} stroke={K} strokeWidth={3} />
          <path d="M -30 -40 L -30 -150 Q 0 -190 30 -150 L 30 -40 Z" fill={NAVY} stroke={K} strokeWidth={4} />
          <circle cx={0} cy={-120} r={14} fill={YEL} opacity={0.6 + 0.4 * Math.sin(t * 9)} />
        </g>
        {xs.map((x, i) => x > -150 && x < W + 150 ? <Figure key={i} id={`pr-${i}`} x={x} y={830 - Math.abs(Math.sin(t * 5 + i)) * 6} s={0.9} dress={DRESSES[i % DRESSES.length]} step={Math.sin(t * 5 + i)} /> : null)}
        <rect x={0} y={830} width={W} height={16} fill={GRN} stroke={K} strokeWidth={3} />
        <Border y={H - 160} h={160} />
        <Cartouche x={W / 2 - 160} y={H - 80} text={title} u={ramp(t, 0.3, 0.5)} size={50} />
        <g transform={`translate(${W - 220} ${H - 80})`}>
          <circle r={58} fill={CREAM} stroke={K} strokeWidth={5} /><circle r={48} fill="none" stroke={RED} strokeWidth={3} />
          <text y={22} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={64} fill={K} transform={`scale(${1 + 0.3 * pulse})`}>{counted}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** Framed one: a single god or hero painted large inside an arch, the border flowering round them as the camera leans in. */
const FramedOne: React.FC<SceneProps> = ({ palette, at = 0, title = 'The keeper of the village', sub = 'who keeps the wells sweet' }) => {
  const p = usePalette(CHERIYAL_SCROLL, palette), t = useT(at), z = lerp(1, 1.08, inOut(clamp(t / 5))), bloom = ramp(t, 0.2, 1.6, (x) => x);
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-W / 2} ${-H / 2})`}>
          <Sown x={0} y={0} w={W} h={H} seed={91} n={40} />
          {/* the arch frame: petals bloom round it from the top */}
          <path d={`M 560 900 L 560 380 Q 560 120 960 100 Q 1360 120 1360 380 L 1360 900 Z`} fill="none" stroke={YEL} strokeWidth={22} />
          <path d={`M 560 900 L 560 380 Q 560 120 960 100 Q 1360 120 1360 380 L 1360 900 Z`} fill="none" stroke={K} strokeWidth={4} />
          {Array.from({ length: 34 }, (_, i) => {
            const u = i / 33, ang = Math.PI * (1 - u), onArch = u > 0.2 && u < 0.8, side = u <= 0.2 ? 0 : u >= 0.8 ? 1 : -1;
            const [px, py] = onArch ? [960 + Math.cos(ang) * 400, 380 - Math.sin(ang) * 280 * 1.0] : side === 0 ? [520, 900 - (u / 0.2) * 520] : [1400, 380 + ((u - 0.8) / 0.2) * 520];
            const show = clamp(bloom * 1.6 - Math.abs(u - 0.5) * 1.6);
            return show > 0 ? <g key={i} transform={`translate(${px} ${py}) scale(${back(show) * 0.9})`}>{[0, 1, 2, 3, 4, 5].map((k) => <ellipse key={k} cx={0} cy={-14} rx={8} ry={16} fill={i % 2 ? YEL : WHITE} stroke={K} strokeWidth={2} transform={`rotate(${k * 60})`} />)}<circle r={7} fill={RED} stroke={K} strokeWidth={2} /></g> : null;
          })}
          <g transform="translate(960 900)">
            <path d="M -240 0 Q -230 -60 -150 -70 L 150 -70 Q 230 -60 240 0 Z" fill={YEL} stroke={K} strokeWidth={4} />
            {[-140, -70, 0, 70, 140].map((dx) => <path key={dx} d={`M ${dx - 26} -6 Q ${dx} -60 ${dx + 26} -6 Z`} fill={RED} stroke={K} strokeWidth={3} />)}
          </g>
          <Figure id="fo-g" x={960} y={830} s={1.12} dress={GOD} hand={0.55 + Math.sin(t * 1.4) * 0.05} look={Math.sin(t * 0.8) * 0.2} />
        </g>
        <Border y={H - 150} h={150} />
        <Cartouche x={W / 2} y={H - 75} text={title} sub={sub} u={ramp(t, 1.6, 0.6)} size={48} />
      </svg>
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
