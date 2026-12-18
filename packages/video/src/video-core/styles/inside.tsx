// Inside and evidence family: how a thing works inside, what heat or a laser shows, and the record of the past.
//   Blueprint Cutaway  line-art object, the shell peels away, numbered callouts; a dense spec sheet that fills
//   Heat Vision        a scene in false colour, hot spots bloom and are read out; cold vs hot side by side
//   Laser Scan         a point cloud sweeps in, coloured by height; a measured distance between two points
//   Archive Table      photos slide onto a lit table, a loupe reads a detail; an old document marked in red pencil
//   Dark Report        a slow push on a grainy photo with a quote; a date stamp chapter
import React from 'react';
import { Img } from 'remotion';
import { W, H, Stage, Cam, Grain, Vignette, HeroImage, back, clamp, easeOut, inOut, lerp, ramp, rnd, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Inter", sans-serif', INTER = '"Inter", sans-serif', MONO = '"Space Mono", monospace', SERIF = '"Instrument Serif", serif', HAND = '"Caveat", cursive';

// ------------------------------------------------------------------ Blueprint Cutaway
export const BLUEPRINT_CUTAWAY: Look = { id: 'blueprint-cutaway', title: 'Inside View', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#0e2a4a', ground2: '#143a63', ink: '#e8f1ff', paper: '#ffffff', accent: '#ffb02e', dim: '#3f6a98' }, feel: { ease: 'in-out', maxSpeed: 0.2 } };

const BlueGrid: React.FC<{ p: { ground2: string; dim: string } }> = ({ p }) => (
  <g>{Array.from({ length: 49 }, (_, i) => <line key={`v${i}`} x1={i * 40} x2={i * 40} y1={0} y2={H} stroke={i % 5 ? p.ground2 : p.dim} strokeWidth={i % 5 ? 1 : 1.6} />)}
    {Array.from({ length: 28 }, (_, i) => <line key={`h${i}`} x1={0} x2={W} y1={i * 40} y2={i * 40} stroke={i % 5 ? p.ground2 : p.dim} strokeWidth={i % 5 ? 1 : 1.6} />)}</g>
);

const CutawayCallouts: React.FC<SceneProps> = ({ palette, at = 0, items = ['Fan', 'Compressor', 'Combustor', 'Turbine', 'Nozzle'], title = 'Jet engine, cut away', hero }) => {
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette);
  const peel = ramp(t, 0.8, 1.2, inOut), cx = 900, cy = 610;
  // engine sections along x, each a part number
  const parts = [[380, 520, 240], [540, 760, 170], [780, 980, 150], [1000, 1180, 170], [1200, 1400, 130]];
  return (
    <Stage bg={p.ground}>
      <BlueGrid p={p} />
      <Cam zoom={1 + 0.06 * inOut(t / 6)} cx={cx + 60}>
        {hero && <HeroImage href={hero} x={330} y={cy - 330} w={1120} h={660} treat="blueprint" light={p.ink} id="ca-hero" opacity={peel} />}
        <g fill="none" stroke={p.ink} strokeWidth={4} opacity={hero ? 1 - peel : 1}>
          {/* inner parts, shown as the shell peels */}
          {parts.map(([x1, x2, r], i) => <g key={i} opacity={peel}>
            <rect x={x1} y={cy - r * 0.7} width={x2 - x1} height={r * 1.4} rx={10} />
            {Array.from({ length: 6 }, (_, k) => <line key={k} x1={x1 + ((x2 - x1) * (k + 0.5)) / 6} x2={x1 + ((x2 - x1) * (k + 0.5)) / 6} y1={cy - r * 0.68} y2={cy + r * 0.68} strokeWidth={2} />)}
          </g>)}
          <line x1={330} x2={1450} y1={cy} y2={cy} strokeDasharray="20 10 4 10" strokeWidth={2} />
          {/* outer shell: top half peels up and away */}
          <path d={`M 360 ${cy} C 360 ${cy - 300} 600 ${cy - 280} 900 ${cy - 250} S 1400 ${cy - 170} 1440 ${cy - 130} L 1440 ${cy}`} opacity={1 - 0.7 * peel} strokeDasharray={peel > 0.5 ? '14 12' : undefined} strokeWidth={5} />
          <path d={`M 360 ${cy} C 360 ${cy + 300} 600 ${cy + 280} 900 ${cy + 250} S 1400 ${cy + 170} 1440 ${cy + 130} L 1440 ${cy}`} strokeWidth={5} />
        </g>
        {items.map((it, i) => { const [x1, x2, r] = parts[i] ?? parts[0], mx = (x1 + x2) / 2, on = ramp(t, 1.8 + i * 0.35, 0.3, back), up = i % 2 === 0;
          const ly = up ? cy - 300 : cy + 330;
          return <g key={i} opacity={clamp(on)}>
            <line x1={mx} y1={up ? cy - r * 0.7 : cy + r * 0.7} x2={mx} y2={up ? ly + 20 : ly - 50} stroke={p.accent} strokeWidth={3} />
            <circle cx={mx} cy={ly - (up ? 14 : -14) - 14} r={30} fill={p.accent} />
            <text x={mx} y={ly - (up ? 14 : -14) - 3} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={32} fill={p.ground}>{i + 1}</text>
            <text x={mx} y={up ? ly - 70 : ly + 50} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={40} fill={p.ink}>{it}</text>
          </g>; })}
      </Cam>
      <text x={80} y={110} fontFamily={GROT} fontWeight={700} fontSize={56} fill={p.ink}>{title}</text>
      <text x={80} y={155} fontFamily={MONO} fontSize={26} fill={p.ink} opacity={0.6}>{'DWG 01 · NOT TO SCALE'}</text>
    </Stage>
  );
};

const SpecSheet: React.FC<SceneProps> = ({ palette, at = 0, items = ['THRUST|330 kN', 'BYPASS|10 : 1', 'TURBINE ENTRY|1,700 °C', 'BLADES|66', 'WEIGHT|7.5 t', 'FAN|3.0 m'], title = 'Spec sheet', label = 'illustrative values' }) => {
  // each item is "NAME|value"; the demo values are placeholders, a video passes its own checked numbers
  const t = useT(at), p = usePalette(BLUEPRINT_CUTAWAY, palette);
  return (
    <Stage bg={p.ground}>
      <BlueGrid p={p} />
      <text x={120} y={160} fontFamily={GROT} fontWeight={700} fontSize={72} fill={p.ink}>{title}</text>
      <text x={120} y={210} fontFamily={MONO} fontSize={28} fill={p.ink} opacity={0.6}>{label}</text>
      {items.map((item, i) => { const [it, val = '—'] = item.split('|'), col = i % 3, row = Math.floor(i / 3), x = 120 + col * 580, y = 300 + row * 330, on = ramp(t, 0.3 + i * 0.22, 0.35);
        return <g key={i} opacity={on} transform={`translate(${x} ${y + lerp(30, 0, on)})`}>
          <rect width={540} height={290} fill="none" stroke={p.ink} strokeWidth={3} />
          <line x1={0} x2={540} y1={70} y2={70} stroke={p.dim} strokeWidth={2} />
          <text x={24} y={48} fontFamily={MONO} fontWeight={700} fontSize={30} fill={p.ink} opacity={0.75}>{`${String(i + 1).padStart(2, '0')} ${it}`}</text>
          <text x={24} y={200} fontFamily={GROT} fontWeight={700} fontSize={96} fill={i === 2 ? p.accent : p.ink}>{val}</text>
        </g>; })}
    </Stage>
  );
};

// ------------------------------------------------------------------ Heat Vision
export const HEAT_VISION: Look = { id: 'heat-vision', title: 'Heat Vision', fonts: { display: MONO, text: INTER, mono: MONO },
  palette: { ground: '#06030f', ground2: '#1c0b3a', ink: '#ffffff', paper: '#ffffff', accent: '#ffffff', dim: '#4a3a6b' }, feel: { ease: 'out', maxSpeed: 0.2 } };

/** Iron palette: cold purple -> red -> orange -> yellow -> white. */
const IRON = ['#0b0423', '#3a0b5c', '#8a1663', '#d33b2c', '#f2801f', '#fcc934', '#fff6d0'];
const iron = (v: number) => { const x = clamp(v) * (IRON.length - 1), i = Math.min(IRON.length - 2, Math.floor(x)); return { a: IRON[i], b: IRON[i + 1], f: x - i }; };
const ironHex = (v: number) => { const { a, b, f } = iron(v); const h = (s: string, k: number) => parseInt(s.slice(k, k + 2), 16); const c = (k: number) => Math.round(lerp(h(a, k), h(b, k), f)).toString(16).padStart(2, '0'); return `#${c(1)}${c(3)}${c(5)}`; };

const HeatReveal: React.FC<SceneProps> = ({ palette, at = 0, title = 'LAPTOP UNDER LOAD', items = ['CPU', 'BATTERY', 'CHARGER'], values = [92, 41, 58], hero }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  const warm = ramp(t, 0.3, 2.4, inOut);
  const spots: [number, number, number][] = [[880, 470, 0.95], [1180, 620, 0.55], [520, 760, 0.7]];
  const band = 14;
  return (
    <Stage bg={ironHex(0.08)}>
      <defs>{spots.map(([, , v], i) => <radialGradient key={i} id={`hv-${i}`}>{Array.from({ length: band }, (_, k) => <stop key={k} offset={`${(k / (band - 1)) * 100}%`} stopColor={ironHex(v * warm * (1 - k / (band - 1)) + 0.1)} stopOpacity={1 - k / (band - 1)} />)}</radialGradient>)}
        <filter id="hv-blur"><feGaussianBlur stdDeviation={3} /></filter></defs>
      {hero && <HeroImage href={hero} x={300} y={250} w={1320} h={700} treat="thermal" id="hv-hero" />}
      <g filter="url(#hv-blur)" opacity={hero ? 0.55 : 1} style={hero ? { mixBlendMode: 'screen' } : undefined}>
        <rect x={360} y={330} width={1080} height={540} rx={26} fill={ironHex(0.22)} />
        <rect x={420} y={380} width={960} height={420} rx={12} fill={ironHex(0.18)} />
        <rect x={440} y={790} width={140} height={60} rx={10} fill={ironHex(0.3)} />
        {spots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={260 * lerp(0.4, 1, warm)} fill={`url(#hv-${i})`} />)}
      </g>
      {items.map((it, i) => { const [x, y] = spots[i] ?? spots[0], on = ramp(t, 1.6 + i * 0.4, 0.3);
        return <g key={i} opacity={on}><circle cx={x} cy={y} r={30} fill="none" stroke={p.ink} strokeWidth={4} /><line x1={x - 46} x2={x + 46} y1={y} y2={y} stroke={p.ink} strokeWidth={3} /><line y1={y - 46} y2={y + 46} x1={x} x2={x} stroke={p.ink} strokeWidth={3} />
          <rect x={x + 50} y={y - 96} width={300} height={90} fill="#000" opacity={0.6} />
          <text x={x + 70} y={y - 60} fontFamily={MONO} fontWeight={700} fontSize={30} fill={p.ink}>{it}</text>
          <text x={x + 70} y={y - 20} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ink}>{`${Math.round((values[i] ?? 0) * clamp(warm + 0.2))} °C`}</text></g>; })}
      <g transform="translate(1780 200)">{Array.from({ length: 40 }, (_, k) => <rect key={k} x={0} y={k * 17} width={50} height={18} fill={ironHex(1 - k / 39)} />)}
        <text x={-14} y={14} textAnchor="end" fontFamily={MONO} fontSize={28} fill={p.ink}>100°</text><text x={-14} y={690} textAnchor="end" fontFamily={MONO} fontSize={28} fill={p.ink}>20°</text></g>
      <text x={80} y={110} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink}>{title}</text>
      <text x={80} y={1010} fontFamily={MONO} fontSize={30} fill={p.ink} opacity={0.8}>{`IR · ${(20 + 72 * warm).toFixed(1)} °C MAX`}</text>
    </Stage>
  );
};

const HeatCompare: React.FC<SceneProps> = ({ palette, at = 0, items = ['IDLE', 'GAMING'], values = [38, 86], title = 'Same phone, two loads' }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  return (
    <Stage bg={ironHex(0.05)}>
      <defs><filter id="hc-b"><feGaussianBlur stdDeviation={18} /></filter></defs>
      {[0, 1].map((k) => { const v = (values[k] ?? 50) / 100, warm = ramp(t, 0.4 + k * 0.5, 1.6, inOut), x = k ? 1260 : 660;
        return <g key={k}>
          <rect x={x - 200} y={230} width={400} height={720} rx={50} fill={ironHex(0.2 + 0.15 * v * warm)} />
          <ellipse cx={x} cy={430} rx={150} ry={170} fill={ironHex(v * warm)} filter="url(#hc-b)" />
          <ellipse cx={x} cy={430} rx={70} ry={80} fill={ironHex(Math.min(1, v * warm + 0.08))} filter="url(#hc-b)" />
          <text x={x} y={190} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={46} fill={p.ink}>{items[k]}</text>
          <text x={x} y={1020} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={56} fill={p.ink} opacity={ramp(t, 1.4 + k * 0.5, 0.3)}>{`${Math.round((values[k] ?? 0) * warm)} °C`}</text>
        </g>; })}
      <text x={80} y={100} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ink}>{title}</text>
    </Stage>
  );
};

// ------------------------------------------------------------------ Laser Scan
export const LASER_SCAN: Look = { id: 'laser-scan', title: '3D Scan', fonts: { display: MONO, text: INTER, mono: MONO },
  palette: { ground: '#05070a', ground2: '#11161d', ink: '#e9f0f7', paper: '#ffffff', accent: '#ff4b5c', dim: '#3a4656' }, feel: { ease: 'in-out', maxSpeed: 0.15 } };

/** Height colour: low blue -> green -> yellow -> red high. */
const heightCol = (h: number) => { const s = ['#2b59ff', '#20c4c4', '#6fdc4a', '#f5d63a', '#ff5a3a']; const x = clamp(h) * (s.length - 1), i = Math.min(s.length - 2, Math.floor(x)); return x - i < 0.5 ? s[i] : s[i + 1]; };
/** A terrain with a ridge and a building: height at (x, z) in 0..1. */
const terrain = (x: number, z: number) => clamp(0.25 + 0.35 * Math.exp(-((x - 0.3) ** 2 + (z - 0.6) ** 2) * 12) + 0.08 * Math.sin(x * 9 + z * 4) + (x > 0.6 && x < 0.75 && z > 0.3 && z < 0.45 ? 0.45 : 0));

const PointSweep: React.FC<SceneProps> = ({ palette, at = 0, title = 'SITE SURVEY', label = '1.2 M POINTS' }) => {
  const t = useT(at), p = usePalette(LASER_SCAN, palette);
  const rot = lerp(-0.5, 0.15, inOut(t / 6)), sweep = clamp((t - 0.2) / 2.6);
  const pts: React.ReactNode[] = [];
  const N = 70;
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    const x = i / (N - 1), z = k / (N - 1);
    if (x > sweep + 0.02) continue;
    const h = terrain(x, z), X = (x - 0.5) * 1500, Z = (z - 0.5) * 1100;
    const xr = X * Math.cos(rot) - Z * Math.sin(rot), zr = X * Math.sin(rot) + Z * Math.cos(rot);
    const sx = W / 2 + xr, sy = H * 0.62 + zr * 0.42 - h * 420;
    pts.push(<rect key={`${i}-${k}`} x={sx} y={sy} width={4} height={4} fill={heightCol(h)} opacity={x > sweep - 0.04 ? 1 : 0.85} />);
  }
  return (
    <Stage bg={p.ground}>
      {pts}
      {sweep < 1 && <rect x={W / 2 + (sweep - 0.5) * 1500 * Math.cos(rot) - 4} y={140} width={8} height={860} fill={p.accent} opacity={0.6} />}
      <text x={80} y={110} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink}>{title}</text>
      <text x={80} y={160} fontFamily={MONO} fontSize={30} fill={p.dim}>{`${label} · ${Math.round(sweep * 100)}%`}</text>
      <g transform="translate(1700 860)" fontFamily={MONO} fontSize={26} fill={p.ink}>{[0, 0.25, 0.5, 0.75, 1].map((h, i) => <g key={i}><rect x={0} y={-i * 40} width={40} height={36} fill={heightCol(h)} /><text x={56} y={-i * 40 + 26}>{`${Math.round(h * 80)} m`}</text></g>)}</g>
    </Stage>
  );
};

const ScanMeasure: React.FC<SceneProps> = ({ palette, at = 0, values = [42.6], title = 'RIDGE TO ROOF' }) => {
  const t = useT(at), p = usePalette(LASER_SCAN, palette);
  const rot = 0.1, N = 60, pts: React.ReactNode[] = [];
  const P = (x: number, z: number) => { const h = terrain(x, z), X = (x - 0.5) * 1500, Z = (z - 0.5) * 1100; const xr = X * Math.cos(rot) - Z * Math.sin(rot), zr = X * Math.sin(rot) + Z * Math.cos(rot); return [W / 2 + xr, H * 0.62 + zr * 0.42 - h * 420, h] as const; };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const [sx, sy, h] = P(i / (N - 1), k / (N - 1)); pts.push(<rect key={`${i}-${k}`} x={sx} y={sy} width={4} height={4} fill={heightCol(h)} opacity={0.75} />); }
  const [ax, ay] = P(0.3, 0.6), [bx, by] = P(0.68, 0.38), u = ramp(t, 0.8, 1.2, inOut);
  return (
    <Stage bg={p.ground}>
      <Cam zoom={lerp(1, 1.25, ramp(t, 0, 2, inOut))} cx={(ax + bx) / 2} cy={(ay + by) / 2 + 60}>
        {pts}
        <line x1={ax} y1={ay} x2={lerp(ax, bx, u)} y2={lerp(ay, by, u)} stroke={p.paper} strokeWidth={6} strokeDasharray="16 10" />
        {[[ax, ay, 0.4], [bx, by, 1.9]].map(([x, y, s], i) => <g key={i} opacity={ramp(t, s, 0.2)}><circle cx={x} cy={y} r={20} fill="none" stroke={p.accent} strokeWidth={6} /><circle cx={x} cy={y} r={6} fill={p.accent} /></g>)}
        <g opacity={ramp(t, 2.0, 0.3)}><rect x={(ax + bx) / 2 - 150} y={(ay + by) / 2 - 130} width={300} height={80} fill={p.accent} />
          <text x={(ax + bx) / 2} y={(ay + by) / 2 - 75} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={46} fill="#fff">{`${values[0]} m`}</text></g>
      </Cam>
      <text x={80} y={110} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink}>{title}</text>
    </Stage>
  );
};

// ------------------------------------------------------------------ Archive Table
export const ARCHIVE_TABLE: Look = { id: 'archive-table', title: 'Archive Desk', fonts: { display: SERIF, text: INTER, mono: MONO },
  palette: { ground: '#2a211a', ground2: '#3a2d22', ink: '#2b241c', paper: '#efe4cc', accent: '#c0392b', dim: '#8d7b62' }, feel: { ease: 'out', maxSpeed: 0.2 } };

/** A photo, real if given, else a drawn sepia stand-in (a building and sky). */
const PhotoCard: React.FC<{ src?: string; x: number; y: number; w: number; h: number; rot: number; seed: number; p: { paper: string; ink: string } }> = ({ src, x, y, w, h, rot, seed, p }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-w / 2 + 14} y={-h / 2 + 18} width={w} height={h} fill="#000" opacity={0.45} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={p.paper} />
    {src ? <foreignObject x={-w / 2 + 24} y={-h / 2 + 24} width={w - 48} height={h - 100}><Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(0.6) contrast(1.1)' }} /></foreignObject>
      : <g><rect x={-w / 2 + 24} y={-h / 2 + 24} width={w - 48} height={h - 100} fill="#8f7d63" />
        <rect x={-w / 2 + 24} y={-h / 2 + 24} width={w - 48} height={(h - 100) * 0.55} fill="#b9a687" />
        {Array.from({ length: 5 }, (_, i) => <rect key={i} x={-w / 2 + 50 + i * ((w - 100) / 5)} y={-h / 2 + 24 + (h - 100) * (0.3 + 0.25 * rnd(seed + i))} width={(w - 100) / 5 - 12} height={(h - 100) * (0.7 - 0.25 * rnd(seed + i))} fill={i % 2 ? '#5a4b38' : '#6c5a43'} />)}</g>}
  </g>
);

const PhotoSlide: React.FC<SceneProps> = ({ palette, at = 0, images = [], items = ['Bell Labs, 1947', 'The first transistor', 'Notebook page'], title = 'From the archive' }) => {
  const t = useT(at), p = usePalette(ARCHIVE_TABLE, palette);
  const cards = [[620, 470, -6], [1080, 560, 4], [1420, 420, -2]];
  const loupe = ramp(t, 2.4, 0.6, inOut);
  return (
    <Stage bg={p.ground}>
      <defs><radialGradient id="at-lamp" cx="45%" cy="40%" r="70%"><stop offset="0%" stopColor="#fff3d6" stopOpacity={0.55} /><stop offset="60%" stopColor="#fff3d6" stopOpacity={0.08} /><stop offset="100%" stopColor="#000" stopOpacity={0.5} /></radialGradient></defs>
      <rect width={W} height={H} fill={p.ground2} />
      {cards.map(([x, y, r], i) => { const s = ramp(t, 0.2 + i * 0.45, 0.6, easeOut);
        return <g key={i} transform={`translate(${lerp(i % 2 ? 1400 : -900, 0, s)} ${lerp(-200, 0, s)})`}>
          <PhotoCard src={images[i]} x={x} y={y} w={460} h={560} rot={r + (1 - s) * 12} seed={i * 9} p={p} />
          <text x={x} y={y + 245} textAnchor="middle" fontFamily={HAND} fontWeight={600} fontSize={46} fill={p.ink} transform={`rotate(${r} ${x} ${y})`} opacity={ramp(t, 0.6 + i * 0.45, 0.3)}>{items[i]}</text>
        </g>; })}
      {loupe > 0 && <g opacity={loupe} transform={`translate(${lerp(1300, 1060, loupe)} ${lerp(800, 520, loupe)})`}>
        <circle r={170} fill="#fff" opacity={0.12} /><circle r={170} fill="none" stroke="#1a1410" strokeWidth={18} /><line x1={120} y1={120} x2={250} y2={250} stroke="#1a1410" strokeWidth={30} strokeLinecap="round" /></g>}
      <rect width={W} height={H} fill="url(#at-lamp)" />
      <text x={90} y={130} fontFamily={SERIF} fontSize={84} fill={p.paper}>{title}</text>
      <Grain id="at-g" seed={Math.floor(t * 8)} op={0.12} />
    </Stage>
  );
};

const DocumentMark: React.FC<SceneProps> = ({ palette, at = 0, items = ['Memorandum — 23 December', 'Subject: a solid-state amplifier', 'Gain observed: about 18', 'Witnessed and signed'], label = 'the first gain' }) => {
  const t = useT(at), p = usePalette(ARCHIVE_TABLE, palette);
  const push = lerp(1, 1.25, ramp(t, 0.5, 3.5, inOut));
  const mark = ramp(t, 1.6, 0.7, inOut), r = 2 * Math.PI * mark;
  let d = ''; for (let k = 0; k <= 40 * mark; k++) { const a = (k / 40) * r * 1.08 - 0.4; d += `${k ? 'L' : 'M'}${(1000 + Math.cos(a) * (330 + 10 * Math.sin(a * 3))).toFixed(1)} ${(590 + Math.sin(a) * 70).toFixed(1)}`; }
  return (
    <Stage bg={p.ground}>
      <Cam zoom={push} cx={1000} cy={560}>
        <rect x={500} y={120} width={940} height={980} fill={p.paper} transform="rotate(-1.5 960 600)" />
        {items.map((it, i) => <text key={i} x={580} y={300 + i * 150} fontFamily={MONO} fontSize={i ? 40 : 46} fontWeight={i ? 400 : 700} fill={p.ink} transform="rotate(-1.5 960 600)">{it}</text>)}
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={580} x2={580 + 700 * (0.6 + 0.4 * rnd(i))} y1={860 + i * 36} y2={860 + i * 36} stroke={p.dim} strokeWidth={10} opacity={0.5} transform="rotate(-1.5 960 600)" />)}
        <path d={d} fill="none" stroke={p.accent} strokeWidth={7} strokeLinecap="round" />
        <text x={1360} y={500} fontFamily={HAND} fontWeight={600} fontSize={64} fill={p.accent} opacity={ramp(t, 2.4, 0.4)} transform="rotate(-6 1360 500)">{label}</text>
      </Cam>
      <Vignette id="dm-v" op={0.7} />
      <Grain id="dm-g" seed={Math.floor(t * 8)} op={0.1} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Dark Report
export const DARK_REPORT: Look = { id: 'dark-report', title: 'Radar Discovery', fonts: { display: SERIF, text: INTER, mono: MONO },
  palette: { ground: '#0a0a0b', ground2: '#18181b', ink: '#ece8e1', paper: '#f5f1ea', accent: '#b8322a', dim: '#6b6760' }, feel: { ease: 'in-out', maxSpeed: 0.05 } };

const SlowPushQuote: React.FC<SceneProps> = ({ palette, at = 0, images = [], title = '“We did not know what we had built.”', sub = 'an engineer, years later' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const z = lerp(1.0, 1.12, inOut(t / 7));
  return (
    <Stage bg={p.ground}>
      <Cam zoom={z} cx={W * 0.36}>
        {images[0] ? <foreignObject x={0} y={0} width={W * 0.62} height={H}><Img src={images[0]} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.2) brightness(0.8)' }} /></foreignObject>
          : <g><rect x={0} y={0} width={W * 0.62} height={H} fill="#1c1c1e" />
            <rect x={140} y={260} width={760} height={560} fill="#2a2a2c" /><rect x={180} y={300} width={300} height={480} fill="#111" />
            <circle cx={720} cy={420} r={110} fill="#3a3a3d" /><path d="M 560 820 Q 720 560 880 820 Z" fill="#3a3a3d" /></g>}
        <defs><linearGradient id="dd-fade" x1="0" x2="1"><stop offset="0.45" stopColor={p.ground} stopOpacity={0} /><stop offset="1" stopColor={p.ground} stopOpacity={1} /></linearGradient></defs>
        <rect x={0} y={0} width={W * 0.62} height={H} fill="url(#dd-fade)" />
      </Cam>
      <foreignObject x={W * 0.56} y={H * 0.3} width={W * 0.38} height={H * 0.5}>
        <div style={{ fontFamily: SERIF, fontSize: 76, lineHeight: 1.12, color: p.ink, opacity: ramp(t, 0.8, 1.2) }}>{title}</div>
        <div style={{ fontFamily: INTER, fontSize: 32, marginTop: 36, color: p.dim, letterSpacing: 2, opacity: ramp(t, 2.0, 1) }}>{sub}</div>
      </foreignObject>
      <Grain id="dd-g" seed={Math.floor(t * 12)} op={0.2} />
      <Vignette id="dd-v" op={0.8} />
    </Stage>
  );
};

const DateStamp: React.FC<SceneProps> = ({ palette, at = 0, title = '1947', sub = 'MURRAY HILL, NEW JERSEY', label = 'Chapter two' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const n = Math.round(lerp(1900, Number(title) || 1947, ramp(t, 0.3, 1.4, inOut)));
  return (
    <Stage bg={p.ground}>
      <line x1={W / 2 - 400 * ramp(t, 0.2, 0.8)} x2={W / 2 + 400 * ramp(t, 0.2, 0.8)} y1={H * 0.62} y2={H * 0.62} stroke={p.accent} strokeWidth={4} />
      <text x={W / 2} y={H * 0.55} textAnchor="middle" fontFamily={SERIF} fontSize={260} fill={p.ink} opacity={ramp(t, 0.1, 0.6)}>{Number(title) ? n : title}</text>
      <text x={W / 2} y={H * 0.71} textAnchor="middle" fontFamily={INTER} fontWeight={500} fontSize={40} letterSpacing={12} fill={p.dim} opacity={ramp(t, 1.4, 0.8)}>{typed(sub, t, 1.4, 22)}</text>
      <text x={W / 2} y={H * 0.25} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={56} fill={p.dim} opacity={ramp(t, 0.6, 0.8)}>{label}</text>
      <Grain id="ds-g" seed={Math.floor(t * 12)} op={0.2} />
      <Vignette id="ds-v" op={0.85} />
    </Stage>
  );
};


/** A radar sweep that finds something: rings and bearings, a sweeping beam with a fading trail, faint returns, then
 *  one contact that stays and is read out. values = [bearing deg, range 0..1 of the scope, range in km]. */
const RadarFind: React.FC<SceneProps> = ({ palette, at = 0, values = [42, 0.62, 18], title = 'CONTACT', sub = 'Unknown return, north-east', label = 'SWEEP 3' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const [brg = 42, rr = 0.62, km = 18] = values;
  const cx = 760, cy = 560, R = 430, rpm = 110; // degrees a second
  const sweep = (t * rpm) % 360, turns = (t * rpm) / 360;
  const pt = (a: number, r: number) => [cx + Math.sin((a * Math.PI) / 180) * r * R, cy - Math.cos((a * Math.PI) / 180) * r * R];
  const since = (a: number) => ((sweep - a) % 360 + 360) % 360; // degrees since the beam passed bearing a
  const glow = (a: number, passes = 0) => (turns * 360 >= a + passes * 360 ? Math.exp(-since(a) / 140) : 0);
  const clutter = Array.from({ length: 26 }, (_, i) => ({ a: rnd(i + 3) * 360, r: 0.15 + rnd(i + 70) * 0.8, s: 4 + rnd(i + 9) * 6 }));
  const found = turns * 360 >= brg + 360, lockOn = found ? ramp(t, (brg + 360) / rpm, 0.5, back) : 0;
  const [bx, by] = pt(brg, rr);
  return (
    <Stage bg={p.ground}>
      <defs><radialGradient id="rf-scope"><stop offset="0" stopColor={p.ground2} /><stop offset="1" stopColor={p.ground} /></radialGradient></defs>
      <circle cx={cx} cy={cy} r={R} fill="url(#rf-scope)" />
      <g stroke={p.dim} fill="none" opacity={0.7}>
        {[0.25, 0.5, 0.75, 1].map((f) => <circle key={f} cx={cx} cy={cy} r={R * f} strokeWidth={f === 1 ? 3 : 1.5} />)}
        <line x1={cx - R} x2={cx + R} y1={cy} y2={cy} strokeWidth={1.2} /><line x1={cx} x2={cx} y1={cy - R} y2={cy + R} strokeWidth={1.2} />
        {Array.from({ length: 36 }, (_, i) => { const [x1, y1] = pt(i * 10, 1), [x2, y2] = pt(i * 10, i % 9 === 0 ? 1.06 : 1.03); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2} />; })}
      </g>
      {['N', 'E', 'S', 'W'].map((d, i) => { const [x, y] = pt(i * 90, 1.13); return <text key={d} x={x} y={y + 12} textAnchor="middle" fontFamily={MONO} fontSize={30} fill={p.dim}>{d}</text>; })}
      {/* the beam and its trail: thin wedges behind it, each fainter */}
      <g style={{ mixBlendMode: 'screen' }}>{Array.from({ length: 36 }, (_, i) => { const a0 = sweep - i * 2, a1 = a0 - 2.4, [x0, y0] = pt(a0, 1), [x1, y1] = pt(a1, 1);
        return <polygon key={i} points={`${cx},${cy} ${x0},${y0} ${x1},${y1}`} fill={p.ink} opacity={0.22 * Math.pow(0.9, i)} />; })}</g>
      {(() => { const [x, y] = pt(sweep, 1); return <line x1={cx} y1={cy} x2={x} y2={y} stroke={p.ink} strokeWidth={3} opacity={0.9} />; })()}
      {clutter.map((c, i) => { const g = glow(c.a) * 0.55; if (g < 0.02) return null; const [x, y] = pt(c.a, c.r); return <circle key={i} cx={x} cy={y} r={c.s} fill={p.ink} opacity={g} />; })}
      {(() => { const g = Math.max(glow(brg), found ? 0.55 : 0); return g > 0.02 && <circle cx={bx} cy={by} r={13} fill={found ? p.accent : p.ink} opacity={Math.min(1, g + (found ? 0.4 : 0))} />; })()}
      {found && <g opacity={clamp(lockOn * 2)}>
        <rect x={bx - 38 * lerp(2, 1, lockOn)} y={by - 38 * lerp(2, 1, lockOn)} width={76 * lerp(2, 1, lockOn)} height={76 * lerp(2, 1, lockOn)} fill="none" stroke={p.accent} strokeWidth={4} />
        <line x1={bx + 40} y1={by - 40} x2={1300} y2={300} stroke={p.accent} strokeWidth={2} />
      </g>}
      <g fontFamily={MONO}>
        <text x={1300} y={160} fontSize={30} fill={p.dim}>{label}</text>
        <g opacity={lockOn}>
          <text x={1300} y={290} fontFamily={SERIF} fontSize={96} fill={p.ink}>{title}</text>
          <text x={1300} y={350} fontFamily={INTER} fontSize={34} fill={p.dim}>{sub}</text>
          <text x={1300} y={440} fontSize={36} fill={p.ink}>{`BRG ${String(Math.round(brg)).padStart(3, '0')}°`}</text>
          <text x={1300} y={492} fontSize={36} fill={p.ink}>{`RNG ${km} KM`}</text>
        </g>
      </g>
      <Grain id="rf-grain" seed={Math.floor(t * 12)} op={0.14} />
      <Vignette id="rf-vig" op={0.7} />
    </Stage>
  );
};

export const INSIDE_LOOKS = [BLUEPRINT_CUTAWAY, HEAT_VISION, LASER_SCAN, ARCHIVE_TABLE, DARK_REPORT];
export const INSIDE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'blueprint-cutaway/cutaway-callouts': CutawayCallouts,
  'blueprint-cutaway/spec-sheet': SpecSheet,
  'heat-vision/heat-reveal': HeatReveal,
  'heat-vision/heat-compare': HeatCompare,
  'laser-scan/point-sweep': PointSweep,
  'laser-scan/scan-measure': ScanMeasure,
  'archive-table/photo-slide': PhotoSlide,
  'archive-table/document-mark': DocumentMark,
  'dark-report/slow-push-quote': SlowPushQuote,
  'dark-report/date-stamp': DateStamp,
  'dark-report/radar-find': RadarFind,
};
void back;
