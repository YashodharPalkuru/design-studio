// Numbers and screens family: data, signals, devices, electronics, software.
//   Chart Story         bars build and one is called out; a line draws with the turning point annotated
//   Scope Maths         a phosphor trace on a scope grid with its formula; a Lissajous figure from two waves
//   Hologram HUD        a wireframe object turns with spec callouts; readout panels fill
//   Circuit Board       pulses run along traces into a chip; the camera pushes into a chip and its pins label
//   Screen Walkthrough  a cursor walks through a browser page and clicks; a terminal types and answers
import React from 'react';
import { W, H, Stage, Cam, Grain, Vignette, back, clamp, easeOut, inOut, lerp, ramp, rnd, stepped, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Inter", sans-serif', INTER = '"Inter", sans-serif', MONO = '"Space Mono", monospace', SERIF = '"Instrument Serif", serif';

// ------------------------------------------------------------------ Chart Story
export const CHART_STORY: Look = { id: 'chart-story', title: 'Chart Story', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#fbfaf7', ground2: '#ecebe6', ink: '#16161a', paper: '#ffffff', accent: '#e8452c', dim: '#a3a19a' }, feel: { ease: 'out', maxSpeed: 0.3 } };

const BarBuild: React.FC<SceneProps> = ({ palette, at = 0, items = ['2019', '2020', '2021', '2022', '2023', '2024'], values = [12, 15, 21, 34, 58, 97], title = 'AI chips shipped', label = 'millions', sub = 'One year changed the curve' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const max = Math.max(...values), x0 = 220, y0 = 900, cw = 1480, ch = 600, bw = (cw / items.length) * 0.62;
  const hot = values.indexOf(max), call = ramp(t, 2.6, 0.4, back);
  const ticks = [0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  return (
    <Stage bg={p.ground}>
      <text x={x0} y={150} fontFamily={GROT} fontWeight={700} fontSize={72} fill={p.ink}>{title}</text>
      <text x={x0} y={205} fontFamily={INTER} fontSize={36} fill={p.dim}>{label}</text>
      {ticks.map((v, i) => <g key={i} opacity={ramp(t, 0.1, 0.4)}><line x1={x0} x2={x0 + cw} y1={y0 - (v / max) * ch} y2={y0 - (v / max) * ch} stroke={p.ground2} strokeWidth={2} />
        <text x={x0 - 20} y={y0 - (v / max) * ch + 10} textAnchor="end" fontFamily={MONO} fontSize={26} fill={p.dim}>{v}</text></g>)}
      <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
      {values.map((v, i) => {
        const u = ramp(t, 0.3 + i * 0.22, 0.7, back), h = (v / max) * ch * u, x = x0 + (i + 0.19) * (cw / items.length);
        const isHot = i === hot;
        return <g key={i}>
          <rect x={x} y={y0 - h} width={bw} height={h} fill={isHot ? p.accent : p.ink} opacity={isHot || call <= 0 ? 1 : 1 - 0.6 * clamp(call)} />
          <text x={x + bw / 2} y={y0 + 50} textAnchor="middle" fontFamily={MONO} fontSize={30} fill={p.ink}>{items[i]}</text>
          <text x={x + bw / 2} y={y0 - h - 18} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={38} fill={isHot ? p.accent : p.ink} opacity={ramp(t, 0.6 + i * 0.22, 0.3)}>{Math.round(v * u)}</text>
        </g>;
      })}
      {call > 0 && (() => { const bx = x0 + (hot + 0.19) * (cw / items.length), by = y0 - (values[hot] / max) * ch;
        return <g opacity={clamp(call)}>
          <text x={x0 + 40} y={y0 - ch + 70} fontFamily={GROT} fontWeight={700} fontSize={56} fill={p.accent}>{sub}</text>
          <path d={`M ${x0 + 60 + sub.length * 29} ${y0 - ch + 50} Q ${bx - 120} ${y0 - ch + 40} ${bx - 24} ${by + 60}`} fill="none" stroke={p.accent} strokeWidth={5} />
        </g>; })()}
    </Stage>
  );
};

const LineReveal: React.FC<SceneProps> = ({ palette, at = 0, values = [3, 4, 4, 5, 7, 6, 8, 12, 19, 31, 52, 70], title = 'Compute used to train AI', sub = 'the turn', label = 'relative' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const max = Math.max(...values), x0 = 220, y0 = 900, cw = 1480, ch = 620, n = values.length;
  const pts = values.map((v, i) => [x0 + (i / (n - 1)) * cw, y0 - (v / max) * ch] as [number, number]);
  const u = ramp(t, 0.3, 2.4, inOut), upto = u * (n - 1), k = Math.floor(upto);
  let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i <= Math.min(k, n - 1); i++) d += ` L ${pts[i][0]} ${pts[i][1]}`;
  const head = k >= n - 1 ? pts[n - 1] : [lerp(pts[k][0], pts[k + 1][0], upto - k), lerp(pts[k][1], pts[k + 1][1], upto - k)];
  d += ` L ${head[0]} ${head[1]}`;
  // the turning point: the first jump bigger than twice the average step
  const steps = values.slice(1).map((v, i) => v - values[i]), avg = steps.reduce((a, b) => a + Math.max(0, b), 0) / steps.length;
  const turn = Math.max(1, steps.findIndex((s) => s > avg * 2)), tp = pts[turn];
  const call = ramp(t, 0.3 + (turn / (n - 1)) * 2.4, 0.4, back);
  return (
    <Stage bg={p.ground}>
      <text x={x0} y={150} fontFamily={GROT} fontWeight={700} fontSize={72} fill={p.ink}>{title}</text>
      <text x={x0} y={205} fontFamily={INTER} fontSize={36} fill={p.dim}>{label}</text>
      <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
      <path d={`${d} L ${head[0]} ${y0} L ${x0} ${y0} Z`} fill={p.accent} opacity={0.12} />
      <path d={d} fill="none" stroke={p.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={head[0]} cy={head[1]} r={14} fill={p.accent} />
      {call > 0 && <g opacity={clamp(call)}><circle cx={tp[0]} cy={tp[1]} r={46 * call} fill="none" stroke={p.accent} strokeWidth={6} />
        <line x1={tp[0] - 40} y1={tp[1] - 50} x2={tp[0] - 180} y2={tp[1] - 200} stroke={p.accent} strokeWidth={5} />
        <text x={tp[0] - 190} y={tp[1] - 215} textAnchor="end" fontFamily={GROT} fontWeight={700} fontSize={52} fill={p.accent}>{sub}</text></g>}
    </Stage>
  );
};

// ------------------------------------------------------------------ Scope Maths
export const SCOPE_MATHS: Look = { id: 'scope-maths', title: 'Scope Maths', fonts: { display: MONO, text: MONO, mono: MONO },
  palette: { ground: '#030806', ground2: '#0b1a12', ink: '#7dffb0', paper: '#d8ffe6', accent: '#ffcf3f', dim: '#1f4a33' }, feel: { ease: 'linear', maxSpeed: 1 } };

const ScopeGrid: React.FC<{ p: { dim: string; ground2: string } }> = ({ p }) => (
  <g>
    <rect x={160} y={110} width={1600} height={860} rx={40} fill={p.ground2} />
    {Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={160 + i * 160} x2={160 + i * 160} y1={110} y2={970} stroke={p.dim} strokeWidth={i === 5 ? 3 : 1.5} />)}
    {Array.from({ length: 9 }, (_, i) => <line key={`h${i}`} x1={160} x2={1760} y1={110 + i * 107.5} y2={110 + i * 107.5} stroke={p.dim} strokeWidth={i === 4 ? 3 : 1.5} />)}
  </g>
);
const Phosphor: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <defs><filter id={id} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={7} result="b" /><feFlood floodColor={color} /><feComposite in2="b" operator="in" result="g" /><feMerge><feMergeNode in="g" /><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
);

const ScopeWave: React.FC<SceneProps> = ({ palette, at = 0, values = [1, 3], title = 'y = sin(x)', sub = 'y = sin(3x)' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const f = lerp(values[0] ?? 1, values[1] ?? 3, ramp(t, 2.2, 1.0, inOut));
  const sweep = clamp((t - 0.2) / 1.4);
  let d = '';
  for (let i = 0; i <= 400 * sweep; i++) { const x = 160 + (i / 400) * 1600, y = 540 - Math.sin((i / 400) * Math.PI * 4 * f + t * 2) * 300; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  const showSub = ramp(t, 2.2, 0.4);
  return (
    <Stage bg={p.ground}>
      <Phosphor id="sc-p" color={p.ink} />
      <ScopeGrid p={p} />
      <path d={d} fill="none" stroke={p.paper} strokeWidth={5} filter="url(#sc-p)" />
      <text x={200} y={180} fontFamily={MONO} fontWeight={700} fontSize={54} fill={p.ink} opacity={1 - showSub}>{title}</text>
      <text x={200} y={180} fontFamily={MONO} fontWeight={700} fontSize={54} fill={p.accent} opacity={showSub}>{sub}</text>
      <text x={1720} y={940} textAnchor="end" fontFamily={MONO} fontSize={30} fill={p.ink}>{`f = ${f.toFixed(2)}`}</text>
      <Vignette id="sc-v" op={0.8} />
    </Stage>
  );
};

const Lissajous: React.FC<SceneProps> = ({ palette, at = 0, values = [3, 2], title = 'x = sin(3t)   y = sin(2t)' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const [a, b] = [values[0] ?? 3, values[1] ?? 2], u = clamp((t - 0.3) / 3.2), ph = Math.PI / 2 * ramp(t, 3.6, 1);
  let d = '';
  for (let i = 0; i <= 600 * u; i++) { const s = (i / 600) * Math.PI * 2; const x = W / 2 + Math.sin(a * s + ph) * 600, y = H / 2 - Math.sin(b * s) * 360; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  const s = u * Math.PI * 2, dot: [number, number] = [W / 2 + Math.sin(a * s + ph) * 600, H / 2 - Math.sin(b * s) * 360];
  return (
    <Stage bg={p.ground}>
      <Phosphor id="li-p" color={p.ink} />
      <ScopeGrid p={p} />
      <path d={d} fill="none" stroke={p.paper} strokeWidth={5} filter="url(#li-p)" />
      <circle cx={dot[0]} cy={dot[1]} r={14} fill={p.accent} filter="url(#li-p)" />
      <text x={200} y={180} fontFamily={MONO} fontWeight={700} fontSize={46} fill={p.ink}>{title}</text>
      <Vignette id="li-v" op={0.8} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Hologram HUD
export const HOLOGRAM_HUD: Look = { id: 'hologram-hud', title: 'Hologram HUD', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#03101a', ground2: '#08243a', ink: '#5fe3ff', paper: '#d6f8ff', accent: '#ff9f2e', dim: '#1b5a78' }, feel: { ease: 'out', maxSpeed: 0.4 } };

/** A box turning in 3D, drawn as a wireframe. */
const box3 = (w: number, h: number, d: number, ry: number, rx: number, s: number, cx: number, cy: number) => {
  const vs = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * w, y * h, z * d])));
  const pr = vs.map(([x, y, z]) => {
    const x1 = x * Math.cos(ry) + z * Math.sin(ry), z1 = -x * Math.sin(ry) + z * Math.cos(ry);
    const y1 = y * Math.cos(rx) - z1 * Math.sin(rx), z2 = y * Math.sin(rx) + z1 * Math.cos(rx);
    const k = 1600 / (1600 + z2 * s); return [cx + x1 * s * k, cy + y1 * s * k] as [number, number];
  });
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  return { pr, edges };
};
const HoloGlow: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <defs><filter id={id} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={6} result="b" /><feFlood floodColor={color} floodOpacity={0.9} /><feComposite in2="b" operator="in" result="g" /><feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
);

const HudScan: React.FC<SceneProps> = ({ palette, at = 0, title = 'PHONE CAMERA CHIP', items = ['50 MP SENSOR', '1/1.3 INCH', '8K VIDEO'], label = 'SPEC' }) => {
  const t = useT(at), p = usePalette(HOLOGRAM_HUD, palette);
  const ry = t * 0.6 + 0.5, rx = -0.45, build = ramp(t, 0, 1.0);
  const { pr, edges } = box3(1.4, 0.22, 1.4, ry, rx, 230 * build, W * 0.42, H * 0.55);
  const chip = box3(0.6, 0.3, 0.6, ry, rx, 230 * build, W * 0.42, H * 0.55 - 70 * build);
  const scan = (t * 0.5) % 1;
  const anchors = [chip.pr[3], pr[5], pr[1]];
  return (
    <Stage bg={p.ground}>
      <HoloGlow id="hh-g" color={p.ink} />
      <defs><radialGradient id="hh-floor" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={p.ink} stopOpacity={0.35} /><stop offset="100%" stopColor={p.ink} stopOpacity={0} /></radialGradient></defs>
      <ellipse cx={W * 0.42} cy={H * 0.86} rx={520} ry={70} fill="url(#hh-floor)" />
      {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={W * 0.42} cy={H * 0.86} rx={80 + i * 70} ry={10 + i * 9} fill="none" stroke={p.dim} strokeWidth={2} />)}
      <g filter="url(#hh-g)" stroke={p.ink} strokeWidth={3} fill="none">
        {edges.map(([a, b], i) => <line key={i} x1={pr[a][0]} y1={pr[a][1]} x2={pr[b][0]} y2={pr[b][1]} />)}
        {chip.edges.map(([a, b], i) => <line key={`c${i}`} x1={chip.pr[a][0]} y1={chip.pr[a][1]} x2={chip.pr[b][0]} y2={chip.pr[b][1]} stroke={p.accent} />)}
      </g>
      <rect x={W * 0.42 - 520} y={200 + scan * 650} width={1040} height={4} fill={p.ink} opacity={0.6} />
      {items.map((it, i) => {
        const on = ramp(t, 1.2 + i * 0.5, 0.35), [ax, ay] = anchors[i] ?? anchors[0], ty = 300 + i * 190;
        return <g key={i} opacity={on}>
          <polyline points={`${ax},${ay} ${lerp(ax, 1240, on)},${ty} ${1260},${ty}`} fill="none" stroke={p.ink} strokeWidth={3} />
          <circle cx={ax} cy={ay} r={9} fill={p.accent} />
          <rect x={1260} y={ty - 56} width={560} height={96} fill={p.ground2} stroke={p.ink} strokeWidth={3} />
          <text x={1290} y={ty + 8} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.paper}>{typed(it, t, 1.3 + i * 0.5, 26)}</text>
        </g>;
      })}
      <text x={110} y={140} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ink}>{`${label} / ${title}`}</text>
      <Grain id="hh-n" seed={Math.floor(t * 10)} op={0.08} />
    </Stage>
  );
};

const SpecPanels: React.FC<SceneProps> = ({ palette, at = 0, items = ['SIGNAL', 'BATTERY', 'ACCURACY', 'SATELLITES'], values = [0.82, 0.64, 0.91, 0.75], title = 'SYSTEM STATUS' }) => {
  const t = useT(at), p = usePalette(HOLOGRAM_HUD, palette);
  return (
    <Stage bg={p.ground}>
      <HoloGlow id="sp-g" color={p.ink} />
      <text x={W / 2} y={170} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={56} letterSpacing={10} fill={p.ink} filter="url(#sp-g)">{title}</text>
      {items.map((it, i) => {
        const col = i % 2, row = Math.floor(i / 2), x = 260 + col * 740, y = 300 + row * 330;
        const on = ramp(t, 0.3 + i * 0.3, 0.4, back), v = (values[i] ?? 0.5) * ramp(t, 0.6 + i * 0.3, 1.2, inOut);
        return <g key={i} opacity={clamp(on)} transform={`translate(${x} ${y}) scale(${lerp(0.9, 1, clamp(on))})`}>
          <path d="M 0 30 L 30 0 H 640 V 230 L 610 260 H 0 Z" fill={p.ground2} stroke={p.ink} strokeWidth={3} />
          <text x={40} y={70} fontFamily={MONO} fontWeight={700} fontSize={36} fill={p.paper}>{it}</text>
          <text x={600} y={70} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={36} fill={p.accent}>{`${Math.round(v * 100)}%`}</text>
          {Array.from({ length: 20 }, (_, k) => <rect key={k} x={40 + k * 29} y={120} width={22} height={90} fill={k / 20 < v ? p.ink : p.dim} opacity={k / 20 < v ? 1 : 0.5} />)}
        </g>;
      })}
      <Grain id="sp-n" seed={Math.floor(t * 10)} op={0.08} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Circuit Board
export const CIRCUIT_BOARD: Look = { id: 'circuit-board', title: 'Circuit Board', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#0d3b2a', ground2: '#145238', ink: '#d9b45a', paper: '#f4efe0', accent: '#7cf2ff', dim: '#1f6b4a' }, feel: { ease: 'linear', maxSpeed: 0.6 } };

/** Traces from the board edges into the chip, routed with 45° bends. */
const TRACES: [number, number][][] = Array.from({ length: 10 }, (_, i) => {
  const left = i < 5, k = i % 5, y = 260 + k * 140, cy = 400 + k * 70;
  return left ? [[60, y], [420, y], [560, cy], [760, cy]] : [[1860, 1080 - y], [1500, 1080 - y], [1360, 1080 - cy], [1160, 1080 - cy]];
});
const tracePath = (pts: [number, number][]) => pts.map((q, i) => `${i ? 'L' : 'M'} ${q[0]} ${q[1]}`).join(' ');
const pAlong = (pts: [number, number][], u: number): [number, number] => {
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), L = seg.reduce((a, b) => a + b, 0) * clamp(u);
  let acc = 0; for (let i = 0; i < seg.length; i++) { if (acc + seg[i] >= L) { const f = (L - acc) / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } acc += seg[i]; }
  return pts[pts.length - 1];
};

const TraceFlow: React.FC<SceneProps> = ({ palette, at = 0, title = 'CPU', label = 'data in, every nanosecond' }) => {
  const t = useT(at), p = usePalette(CIRCUIT_BOARD, palette);
  const glow = 0.5 + 0.5 * Math.sin(t * 6);
  return (
    <Stage bg={p.ground}>
      <defs><filter id="cb-g"><feGaussianBlur stdDeviation={5} result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <pattern id="cb-weave" width={24} height={24} patternUnits="userSpaceOnUse"><path d="M 0 12 H 24 M 12 0 V 24" stroke={p.ground2} strokeWidth={2} /></pattern></defs>
      <rect width={W} height={H} fill="url(#cb-weave)" />
      <Cam zoom={1 + 0.05 * inOut(t / 5)}>
        {TRACES.map((tr, i) => <g key={i}><path d={tracePath(tr)} fill="none" stroke={p.ink} strokeWidth={10} strokeLinejoin="round" opacity={ramp(t, i * 0.06, 0.4)} />
          <circle cx={tr[0][0]} cy={tr[0][1]} r={18} fill={p.ground} stroke={p.ink} strokeWidth={8} /></g>)}
        {TRACES.map((tr, i) => [0, 0.5].map((o, k) => { const u = (t * 0.55 + o + rnd(i) * 0.5) % 1; if (t < 0.8) return null; const [x, y] = pAlong(tr, u);
          return <circle key={`${i}-${k}`} cx={x} cy={y} r={11} fill={p.accent} filter="url(#cb-g)" />; }))}
        <rect x={760} y={330} width={400} height={420} rx={18} fill="#16181a" stroke={p.ink} strokeWidth={6} />
        {Array.from({ length: 8 }, (_, i) => <g key={i}><rect x={735} y={360 + i * 48} width={25} height={18} fill={p.ink} /><rect x={1160} y={360 + i * 48} width={25} height={18} fill={p.ink} /></g>)}
        <text x={960} y={560} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={96} fill={p.paper}>{title}</text>
        <rect x={800} y={370} width={320} height={340} rx={10} fill="none" stroke={p.accent} strokeWidth={3} opacity={0.3 + 0.5 * glow * ramp(t, 1, 0.5)} />
      </Cam>
      <text x={W / 2} y={1010} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.paper} opacity={ramp(t, 1.5, 0.5)}>{label}</text>
    </Stage>
  );
};

const ChipZoom: React.FC<SceneProps> = ({ palette, at = 0, items = ['POWER', 'CLOCK', 'DATA IN', 'DATA OUT', 'GROUND'], title = 'Inside the package' }) => {
  const t = useT(at), p = usePalette(CIRCUIT_BOARD, palette);
  const z = lerp(0.7, 1.35, ramp(t, 0, 1.6, inOut));
  return (
    <Stage bg={p.ground}>
      <Cam zoom={z} cx={W * 0.45}>
        <rect x={560} y={240} width={600} height={600} rx={24} fill="#16181a" stroke={p.ink} strokeWidth={8} />
        {Array.from({ length: 10 }, (_, i) => <g key={i}>
          <rect x={590 + i * 56} y={200} width={26} height={40} fill={p.ink} /><rect x={590 + i * 56} y={840} width={26} height={40} fill={p.ink} />
          <rect x={520} y={270 + i * 56} width={40} height={26} fill={p.ink} /><rect x={1160} y={270 + i * 56} width={40} height={26} fill={p.ink} /></g>)}
        <rect x={700} y={380} width={320} height={320} fill="#2b2f33" stroke={p.accent} strokeWidth={3} opacity={ramp(t, 1.0, 0.6)} />
        {Array.from({ length: 64 }, (_, i) => <rect key={i} x={712 + (i % 8) * 38} y={392 + Math.floor(i / 8) * 38} width={30} height={30} fill={p.ground2} opacity={ramp(t, 1.2 + i * 0.01, 0.3) * (0.4 + 0.6 * rnd(i))} />)}
      </Cam>
      {items.map((it, i) => { const on = ramp(t, 1.8 + i * 0.3, 0.3), y = 230 + i * 140;
        return <g key={i} opacity={on}><line x1={1290} x2={1390} y1={y} y2={y} stroke={p.ink} strokeWidth={4} /><circle cx={1290} cy={y} r={10} fill={p.accent} />
          <text x={1410} y={y + 14} fontFamily={MONO} fontWeight={700} fontSize={42} fill={p.paper}>{it}</text></g>; })}
      <text x={90} y={130} fontFamily={GROT} fontWeight={700} fontSize={60} fill={p.paper} opacity={ramp(t, 0.2, 0.4)}>{title}</text>
    </Stage>
  );
};

// ------------------------------------------------------------------ Screen Walkthrough
export const SCREEN_WALKTHROUGH: Look = { id: 'screen-walkthrough', title: 'Screen Walkthrough', fonts: { display: INTER, text: INTER, mono: MONO },
  palette: { ground: '#dfe4ec', ground2: '#c9d1dd', ink: '#1a1d24', paper: '#ffffff', accent: '#2f6df6', dim: '#8a93a3' }, feel: { ease: 'in-out', maxSpeed: 0.5 } };

const Cursor: React.FC<{ x: number; y: number; click: number; color: string }> = ({ x, y, click, color }) => (
  <g transform={`translate(${x} ${y})`}>
    {click > 0 && click < 1 && <circle r={20 + 50 * click} fill="none" stroke={color} strokeWidth={5} opacity={1 - click} />}
    <path d="M 0 0 L 0 46 L 12 35 L 21 56 L 30 52 L 21 32 L 37 32 Z" fill="#111" stroke="#fff" strokeWidth={3} transform={`scale(${1 - 0.12 * Math.sin(clamp(click) * Math.PI)})`} />
  </g>
);

const BrowserWalk: React.FC<SceneProps> = ({ palette, at = 0, title = 'maps.example', items = ['Search a place', 'Tap Directions', 'Start'] }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette);
  // cursor path: search box -> button -> start; each a 0.8 s move + click
  const targets: [number, number][] = [[760, 290], [1430, 470], [1430, 800]];
  const seg = Math.min(2, Math.floor(Math.max(0, t - 0.5) / 1.3)), f = clamp((t - 0.5 - seg * 1.3) / 0.8);
  const from = seg === 0 ? [1200, 900] : targets[seg - 1];
  const [cx, cy] = [lerp(from[0], targets[seg][0], inOut(f)), lerp(from[1], targets[seg][1], inOut(f))];
  const click = (t - 0.5 - seg * 1.3 - 0.8) / 0.35;
  const typedQ = typed('Hyderabad', t, 1.4, 14);
  const zoom = lerp(1, 1.18, ramp(t, 0.3, 1.2, inOut)), camX = lerp(W / 2, cx, 0.25), camY = lerp(H / 2, cy, 0.25);
  return (
    <Stage bg={p.ground}>
      <Cam zoom={zoom} cx={camX} cy={camY}>
        <rect x={180} y={90} width={1560} height={900} rx={22} fill={p.paper} stroke={p.ground2} strokeWidth={3} />
        <rect x={180} y={90} width={1560} height={70} rx={22} fill="#eef1f5" />
        {[0, 1, 2].map((i) => <circle key={i} cx={225 + i * 34} cy={125} r={11} fill={['#ff5f57', '#febc2e', '#28c840'][i]} />)}
        <rect x={400} y={105} width={1100} height={40} rx={20} fill={p.paper} /><text x={430} y={134} fontFamily={INTER} fontSize={24} fill={p.dim}>{title}</text>
        <rect x={240} y={200} width={1440} height={740} rx={12} fill="#e9eef2" />
        {Array.from({ length: 14 }, (_, i) => <line key={i} x1={240} x2={1680} y1={240 + i * 52} y2={200 + i * 60} stroke="#d5dde5" strokeWidth={8} />)}
        <rect x={300} y={250} width={900} height={84} rx={42} fill={p.paper} stroke={seg === 0 && click > 0 ? p.accent : p.ground2} strokeWidth={4} />
        <text x={350} y={305} fontFamily={INTER} fontSize={38} fill={typedQ ? p.ink : p.dim}>{typedQ || 'Search'}</text>
        <rect x={1290} y={430} width={300} height={84} rx={42} fill={seg >= 1 && click > 0 ? p.accent : p.paper} stroke={p.accent} strokeWidth={4} />
        <text x={1440} y={484} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={34} fill={seg >= 1 && click > 0 ? p.paper : p.accent}>Directions</text>
        <rect x={1290} y={760} width={300} height={84} rx={42} fill={p.accent} opacity={seg >= 1 && click > 0.5 ? 1 : 0} />
        <text x={1440} y={815} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={34} fill={p.paper} opacity={seg >= 1 && click > 0.5 ? 1 : 0}>Start</text>
        <Cursor x={cx} y={cy} click={click} color={p.accent} />
      </Cam>
      <g transform="translate(90 1000)"><rect x={-20} y={-56} width={820} height={80} rx={40} fill={p.ink} />
        <text x={20} y={0} fontFamily={INTER} fontWeight={600} fontSize={40} fill={p.paper}>{`${seg + 1}. ${items[seg]}`}</text></g>
    </Stage>
  );
};

const TerminalType: React.FC<SceneProps> = ({ palette, at = 0, items = ['$ ping maps.example', 'reply from 142.250.0.1: time=23 ms', 'reply from 142.250.0.1: time=21 ms', '$ traceroute maps.example', ' 1  router.home     1 ms', ' 2  isp.gateway     8 ms', ' 3  edge.server    21 ms'] }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette);
  let clock = 0.3; const lines: string[] = [];
  for (const l of items) { const cmd = l.startsWith('$'), d = cmd ? l.length / 18 : 0.18; if (t < clock) break; lines.push(cmd ? typed(l, t, clock, 18) : l); clock += d + (cmd ? 0.3 : 0); }
  const caret = Math.floor(t * 2) % 2 === 0;
  return (
    <Stage bg={p.ground}>
      <Cam zoom={1 + 0.04 * inOut(t / 6)}>
        <rect x={220} y={130} width={1480} height={820} rx={20} fill="#0f1115" />
        <rect x={220} y={130} width={1480} height={60} rx={20} fill="#1c1f26" />
        {[0, 1, 2].map((i) => <circle key={i} cx={262 + i * 32} cy={160} r={10} fill={['#ff5f57', '#febc2e', '#28c840'][i]} />)}
        {lines.map((l, i) => <text key={i} x={270} y={260 + i * 70} fontFamily={MONO} fontSize={40} fill={l.startsWith('$') ? '#9fe870' : '#d7dbe3'}>{l}{i === lines.length - 1 && caret ? '▍' : ''}</text>)}
      </Cam>
    </Stage>
  );
};

export const NUMBER_LOOKS = [CHART_STORY, SCOPE_MATHS, HOLOGRAM_HUD, CIRCUIT_BOARD, SCREEN_WALKTHROUGH];
export const NUMBER_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'chart-story/bar-build': BarBuild,
  'chart-story/line-reveal': LineReveal,
  'scope-maths/scope-wave': ScopeWave,
  'scope-maths/lissajous': Lissajous,
  'hologram-hud/hud-scan': HudScan,
  'hologram-hud/spec-panels': SpecPanels,
  'circuit-board/trace-flow': TraceFlow,
  'circuit-board/chip-zoom': ChipZoom,
  'screen-walkthrough/browser-walk': BrowserWalk,
  'screen-walkthrough/terminal-type': TerminalType,
};
void SERIF; void easeOut; void stepped;
