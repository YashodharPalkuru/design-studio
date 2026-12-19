// Numbers and screens family: data, signals, devices, electronics, software.
//   Chart Story         bars build and one is called out; a line draws with the turning point annotated
//   Scope Maths         a phosphor trace on a scope grid with its formula; a Lissajous figure from two waves
//   Holo Spec           a wireframe object turns with spec callouts; readout panels fill
//   (Circuit Flow lives in circuit.tsx)
//   Screen Walkthrough  a cursor walks through a browser page and clicks; a terminal types and answers
import React from 'react';
import { W, H, Stage, Cam, Grain, Vignette, HeroImage, back, clamp, easeOut, inOut, lerp, ramp, rnd, stepped, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Inter", sans-serif', INTER = '"Inter", sans-serif', MONO = '"Space Mono", monospace', SERIF = '"Instrument Serif", serif';

// ------------------------------------------------------------------ Chart Story
export const CHART_STORY: Look = { id: 'chart-story', title: 'Living Chart', fonts: { display: GROT, text: INTER, mono: MONO },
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

const LineReveal: React.FC<SceneProps> = ({ palette, at = 0, values = [3, 4, 4, 5, 7, 6, 8, 12, 19, 31, 52, 70], title = 'Compute used to train AI', sub = 'the turn', label = 'relative', items = [] }) => {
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
      {/* editorial notes: items "index|note" pinned to points as the line reaches them */}
      {items.map((it, i) => { const [k, note] = it.split('|'), idx = Math.min(n - 1, Number(k)); if (!note || !(idx >= 0)) return null;
        const q = pts[idx], on = ramp(t, 0.3 + (idx / (n - 1)) * 2.4, 0.35), up = i % 2 === 0;
        return <g key={`n${i}`} opacity={on}><circle cx={q[0]} cy={q[1]} r={9} fill={p.ground} stroke={p.ink} strokeWidth={4} />
          <line x1={q[0]} y1={q[1] + (up ? -16 : 16)} x2={q[0]} y2={q[1] + (up ? -110 : 110) * on} stroke={p.ink} strokeWidth={2} strokeDasharray="6 6" />
          <text x={q[0] + 12} y={q[1] + (up ? -122 : 140)} fontFamily={INTER} fontStyle="italic" fontSize={32} fill={p.ink}>{note}</text></g>; })}
      {Array.from({ length: n }, (_, i) => <line key={`tk${i}`} x1={pts[i][0]} x2={pts[i][0]} y1={y0} y2={y0 + 14} stroke={p.ink} strokeWidth={3} />)}
      {call > 0 && <g opacity={clamp(call)}><circle cx={tp[0]} cy={tp[1]} r={46 * call} fill="none" stroke={p.accent} strokeWidth={6} />
        <line x1={tp[0] - 40} y1={tp[1] - 50} x2={tp[0] - 180} y2={tp[1] - 200} stroke={p.accent} strokeWidth={5} />
        <text x={tp[0] - 190} y={tp[1] - 215} textAnchor="end" fontFamily={GROT} fontWeight={700} fontSize={52} fill={p.accent}>{sub}</text></g>}
    </Stage>
  );
};

// ------------------------------------------------------------------ Scope Maths
export const SCOPE_MATHS: Look = { id: 'scope-maths', title: 'Signal Scope', fonts: { display: MONO, text: MONO, mono: MONO },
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

// ------------------------------------------------------------------ Holo Spec
export const HOLO_SPEC: Look = { id: 'holo-spec', title: 'Hologram Specs', fonts: { display: GROT, text: INTER, mono: MONO },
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

const HudScan: React.FC<SceneProps> = ({ palette, at = 0, title = 'PHONE CAMERA CHIP', items = ['50 MP SENSOR', '1/1.3 INCH', '8K VIDEO'], label = 'SPEC', hero }) => {
  const t = useT(at), p = usePalette(HOLO_SPEC, palette);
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
      {hero && <HeroImage href={hero} x={W * 0.42 - 380} y={H * 0.55 - 330 - 20 * Math.sin(t * 1.4)} w={760} h={560} treat="holo" light={p.ink} id="hh-hero" opacity={build} />}
      <g filter="url(#hh-g)" stroke={p.ink} strokeWidth={3} fill="none" opacity={hero ? 0 : 1}>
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
  const t = useT(at), p = usePalette(HOLO_SPEC, palette);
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

// ------------------------------------------------------------------ Screen Walkthrough
export const SCREEN_WALKTHROUGH: Look = { id: 'screen-walkthrough', title: 'App Walkthrough', fonts: { display: INTER, text: INTER, mono: MONO },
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

/** Colour a terminal line: numbers, flags and strings each in their own ink. */
const termSpans = (l: string) => l.split(/(\s--?[a-z-]+|\d+(?:\.\d+)?%?|"[^"]*")/g).filter(Boolean).map((part, i) => {
  const c = /^\s--?/.test(part) ? '#ffb86b' : /^\d/.test(part) ? '#7cc7ff' : /^"/.test(part) ? '#c3e88d' : undefined;
  return <tspan key={i} fill={c}>{part}</tspan>;
});

/**
 * A terminal on a desk: commands type, answers print, a line starting "> " is a progress bar that fills.
 * The camera follows the newest line, the window sits on a soft desktop with its shadow.
 */
const TerminalType: React.FC<SceneProps> = ({ palette, at = 0, title = '~/projects', items = ['$ ping maps.example', 'reply from 142.250.0.1: time=23 ms', 'reply from 142.250.0.1: time=21 ms', '$ traceroute maps.example', ' 1  router.home     1 ms', ' 2  isp.gateway     8 ms', ' 3  edge.server    21 ms'] }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette);
  let clock = 0.3; const lines: { text: string; bar?: number }[] = [];
  for (const l of items) {
    const cmd = l.startsWith('$'), bar = l.startsWith('> '), d = cmd ? l.length / 18 : bar ? 1.1 : 0.22;
    if (t < clock) break;
    lines.push(bar ? { text: l.slice(2), bar: ramp(t, clock, d, inOut) } : { text: cmd ? typed(l, t, clock, 18) : l });
    clock += d + (cmd ? 0.35 : 0);
  }
  const caret = Math.floor(t * 2) % 2 === 0, lh = 66, top = 300;
  const follow = Math.max(0, lines.length - 8) * lh;
  const camY = lerp(H / 2, H / 2 + 60, ramp(t, 0.3, 2, inOut)) + follow;
  return (
    <Stage bg={p.ground}>
      <defs>
        <linearGradient id="tt-desk" x1="0" y1="0" x2="1" y2="1"><stop offset={0} stopColor="#2b3446" /><stop offset={0.6} stopColor="#1a2030" /><stop offset={1} stopColor="#3a2f4a" /></linearGradient>
        <filter id="tt-sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx={0} dy={30} stdDeviation={34} floodColor="#000" floodOpacity={0.55} /></filter>
        <filter id="tt-blur"><feGaussianBlur stdDeviation={10} /></filter>
        <clipPath id="tt-clip"><rect x={240} y={210} width={1440} height={760} /></clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#tt-desk)" />
      <g filter="url(#tt-blur)" opacity={0.7}>
        <rect x={80} y={80} width={700} height={460} rx={16} fill="#e8ebf2" /><rect x={1250} y={540} width={600} height={420} rx={16} fill="#d6dbe6" />
        <rect x={1300} y={120} width={520} height={300} rx={16} fill="#394560" />
      </g>
      <Cam zoom={lerp(1, 1.12, ramp(t, 0.2, 2.5, inOut))} cy={camY}>
        <rect x={220} y={130} width={1480} height={860 + follow} rx={20} fill="#0f1115" filter="url(#tt-sh)" />
        <rect x={220} y={130} width={1480} height={64} rx={20} fill="#1c1f26" />
        {[0, 1, 2].map((i) => <circle key={i} cx={262 + i * 32} cy={162} r={10} fill={['#ff5f57', '#febc2e', '#28c840'][i]} />)}
        <text x={960} y={172} textAnchor="middle" fontFamily={INTER} fontSize={24} fill="#8b93a3">{title}</text>
        <g clipPath="url(#tt-clip)" transform={`translate(0 ${0})`}>
          {lines.map((l, i) => { const y = top - 40 + i * lh;
            if (l.bar !== undefined) { const n = 30, f = Math.round(l.bar * n);
              return <text key={i} x={270} y={y} fontFamily={MONO} fontSize={38} fill="#d7dbe3"><tspan fill="#9fe870">{'█'.repeat(f)}</tspan><tspan fill="#3a3f4a">{'█'.repeat(n - f)}</tspan>{`  ${Math.round(l.bar * 100)}%  ${l.text}`}</text>; }
            const cmd = l.text.startsWith('$');
            return <text key={i} x={270} y={y} fontFamily={MONO} fontSize={38} fill={cmd ? '#9fe870' : '#d7dbe3'}>{cmd ? l.text : termSpans(l.text)}{i === lines.length - 1 && caret ? '▍' : ''}</text>; })}
        </g>
      </Cam>
    </Stage>
  );
};

export const NUMBER_LOOKS = [CHART_STORY, SCOPE_MATHS, HOLO_SPEC, SCREEN_WALKTHROUGH];
export const NUMBER_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'chart-story/bar-build': BarBuild,
  'chart-story/line-reveal': LineReveal,
  'scope-maths/scope-wave': ScopeWave,
  'scope-maths/lissajous': Lissajous,
  'holo-spec/hud-scan': HudScan,
  'holo-spec/spec-panels': SpecPanels,
  'screen-walkthrough/browser-walk': BrowserWalk,
  'screen-walkthrough/terminal-type': TerminalType,
};
void SERIF; void easeOut; void stepped;
