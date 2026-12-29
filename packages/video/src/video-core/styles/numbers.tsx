// Numbers and screens family: data, signals, devices, electronics, software.
//   Chart Story         bars build and one is called out; a line draws with the turning point annotated
//   Scope Maths         a phosphor trace on a scope grid with its formula; a Lissajous figure from two waves
//   (Holo Spec lives in holo.tsx)
//   (Circuit Flow lives in circuit.tsx)
//   (Screen Walkthrough lives in screen.tsx)
import React from 'react';
import { measureText } from '@remotion/layout-utils';
import { W, H, Stage, Cam, Grain, Vignette, HeroImage, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, stepped, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';

const GROT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif';  // Indic fallbacks: a Telugu or Hindi title shapes in Noto, not the system monospace

// ------------------------------------------------------------------ Chart Story
export const CHART_STORY: Look = { id: 'chart-story', title: 'Living Chart', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#fbfaf7', ground2: '#ecebe6', ink: '#16161a', paper: '#ffffff', accent: '#e8452c', dim: '#a3a19a' }, feel: { ease: 'out', maxSpeed: 0.3 } };

const BarBuild: React.FC<SceneProps> = ({ palette, at = 0, items = ['2019', '2020', '2021', '2022', '2023', '2024'], values = [12, 15, 21, 34, 58, 97], title = 'AI chips shipped', label = 'millions', sub = 'One year changed the curve' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const max = Math.max(...values), x0 = 220, y0 = 900, cw = 1480, ch = 600, bw = (cw / items.length) * 0.62;
  const hot = values.indexOf(max), call = ramp(t, 2.6, 0.4, back);
  // round grid steps (25, 50, 75, not 24, 49, 73), stopping below the top bar so no tick repeats its number
  const mag = 10 ** Math.floor(Math.log10(max / 4)), stepV = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((v) => max / v <= 4.5) ?? 10 * mag;
  const ticks = Array.from({ length: Math.floor(max / stepV) }, (_, i) => +((i + 1) * stepV).toPrecision(6)).filter((v) => v < max * 0.97);
  const dp = Math.max(...values.map((v) => (String(v).split('.')[1] ?? '').length));
  // once the call-out lands, the camera leans in on the bar that matters
  const lean = ramp(t, 2.8, 2.4, inOut), hx = x0 + (hot + 0.5) * (cw / items.length), hy = y0 - ((values[hot] / max) * ch) / 2;
  // the call-out takes the room left of the hot bar: one line if it fits, else two, measured not guessed
  const room = hx - (cw / items.length) * 0.31 - (x0 + 40) - 150, fc = fitTitle(sub, 56, Math.max(400, room), { family: GROT, weight: 700 }, 0.8);
  return (
    <Stage bg={p.ground}>
      {/* the heading stays put (and fits the width); the chart under it leans in */}
      {(() => { const ft = fitTitle(title, 72, W - x0 - 120, { family: GROT, weight: 700 }, 0.75), up = (ft.lines.length - 1) * ft.size * 1.05; return <>
        {ft.lines.map((l, i) => <text key={i} x={x0} y={150 - up + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}</>; })()}
      <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      <g transform={`translate(${hx} ${hy}) scale(${1 + 0.05 * lean}) translate(${-hx} ${-hy})`}>
      {ticks.map((v, i) => <g key={i} opacity={ramp(t, 0.1, 0.4)}><line x1={x0} x2={x0 + cw} y1={y0 - (v / max) * ch} y2={y0 - (v / max) * ch} stroke={p.ground2} strokeWidth={2} />
        <text x={x0 - 20} y={y0 - (v / max) * ch + 10} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.dim}>{v}</text></g>)}
      <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
      {values.map((v, i) => {
        const u = ramp(t, 0.3 + i * 0.22, 0.7, back), h = (v / max) * ch * u, x = x0 + (i + 0.19) * (cw / items.length);
        const isHot = i === hot;
        return <g key={i}>
          <rect x={x} y={y0 - h} width={bw} height={h} fill={isHot ? p.accent : p.ink} opacity={isHot || call <= 0 ? 1 : 1 - 0.6 * clamp(call)} />
          <text x={x + bw / 2} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.ink}>{items[i]}</text>
          <text x={x + bw / 2} y={y0 - h - 18} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={44} fill={isHot ? p.accent : p.ink} opacity={ramp(t, 0.6 + i * 0.22, 0.3)}>{(v * u).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}</text>
        </g>;
      })}
      {call > 0 && (() => { const bx = x0 + (hot + 0.19) * (cw / items.length), by = y0 - (values[hot] / max) * ch;
        return <g opacity={clamp(call)}>
          {fc.lines.map((l, i) => <text key={i} x={x0 + 40} y={y0 - ch + 70 + i * fc.size * 1.1} fontFamily={GROT} fontWeight={700} fontSize={fc.size} fill={p.accent}>{l}</text>)}
          <path d={`M ${x0 + 60 + Math.min(Math.max(400, room), Math.max(...fc.lines.map((l) => measureText({ text: l, fontFamily: GROT, fontSize: fc.size, fontWeight: '700' }).width)))} ${y0 - ch + 50 + (fc.lines.length - 1) * fc.size * 1.1} Q ${bx - 120} ${y0 - ch + 40 + (fc.lines.length - 1) * fc.size * 1.1} ${bx - 24} ${by + 60}`} fill="none" stroke={p.accent} strokeWidth={5} />
        </g>; })()}
      </g>
      {/* printed, not rendered: a fixed paper tooth, a faint fibre and light falling off toward the corners, so the chart sits on a page */}
      <ChartPaper id="cs-bb" />
    </Stage>
  );
};

/** The chart's page: fixed (not boiling) paper tooth and fibre, and a soft fall-off of the light toward the corners. */
const ChartPaper: React.FC<{ id: string }> = ({ id }) => (
  <g pointerEvents="none">
    <Grain id={`${id}-tooth`} seed={7} op={0.16} freq={0.8} />
    <Grain id={`${id}-fibre`} seed={4} op={0.06} freq={0.05} />
    <defs><radialGradient id={`${id}-fall`} cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stopColor="#6b5a3a" stopOpacity={0} /><stop offset="1" stopColor="#6b5a3a" stopOpacity={0.14} /></radialGradient></defs>
    <rect width={W} height={H} fill={`url(#${id}-fall)`} style={{ mixBlendMode: 'multiply' }} />
  </g>
);

const LineReveal: React.FC<SceneProps> = ({ palette, at = 0, values = [3, 4, 4, 5, 7, 6, 8, 12, 19, 31, 52, 70], title = 'Compute used to train AI', sub = '2012: deep learning on GPUs', label = 'relative to 2003', items = ['11|2014: deeper nets, bigger runs', '7|2010: big image sets arrive', 'axis|2003|2014'] }) => {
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
      <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
      <path d={`${d} L ${head[0]} ${y0} L ${x0} ${y0} Z`} fill={p.accent} opacity={0.12} />
      <path d={d} fill="none" stroke={p.ink} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={head[0]} cy={head[1]} r={14} fill={p.accent} />
      {/* editorial notes: items "index|note" pinned to points as the line reaches them */}
      {items.map((it, i) => { const [k, note] = it.split('|'), idx = Math.min(n - 1, Number(k)); if (!note || !(idx >= 0)) return null;
        const q = pts[idx], on = ramp(t, 0.3 + (idx / (n - 1)) * 2.4, 0.35), flip = i % 2 !== 0 && q[1] + 140 > y0 - 20, high = q[1] - 122 < 260, up = i % 2 === 0 || flip, left = q[0] > W * 0.68 || flip; // a note never drops onto the axis years; a lifted one reads back over the flat run, away from the climb; one at the top of the chart sits beside its point, clear of the heading
        return <g key={`n${i}`} opacity={on}><circle cx={q[0]} cy={q[1]} r={9} fill={p.ground} stroke={p.ink} strokeWidth={4} />
          {high && up ? <text x={q[0] - 34} y={q[1] + 14} textAnchor="end" fontFamily={INTER} fontStyle="italic" fontSize={40} fill={p.ink}>{note}</text> : <>
          <line x1={q[0]} y1={q[1] + (up ? -16 : 16)} x2={q[0]} y2={q[1] + (up ? -110 : 110) * on} stroke={p.ink} strokeWidth={2} strokeDasharray="6 6" />
          <text x={q[0] + (left ? -12 : 12)} y={q[1] + (up ? -122 : 140)} textAnchor={left ? 'end' : 'start'} fontFamily={INTER} fontStyle="italic" fontSize={40} fill={p.ink}>{note}</text></>}</g>; })}
      {Array.from({ length: n }, (_, i) => <line key={`tk${i}`} x1={pts[i][0]} x2={pts[i][0]} y1={y0} y2={y0 + 14} stroke={p.ink} strokeWidth={3} />)}
      {/* the time axis: items "axis|first|last" names the first and last point; years are spaced so no two labels are closer
          than 150 px, the first and last always shown, each appearing as the line passes it */}
      {(() => { const ax = items.find((it) => it.startsWith('axis|'))?.split('|'), a = Number(ax?.[1]), b = Number(ax?.[2]);
        if (!ax || !Number.isFinite(a) || !Number.isFinite(b) || n < 2) return null;
        const gap = cw / (n - 1), stride = Math.max(1, Math.ceil(160 / gap)), yr = (i: number) => Math.round(lerp(a, b, i / (n - 1)));
        const show = Array.from({ length: n }, (_, i) => i).filter((i) => i % stride === 0 || i === n - 1).filter((i, _, all) => i === n - 1 || n - 1 - i >= stride || all.length < 2);
        return show.map((i) => <text key={`yr${i}`} x={pts[i][0]} y={y0 + 60} textAnchor="middle" fontFamily={INTER} fontWeight={500} fontSize={40} fill={p.dim} opacity={ramp(t, 0.3 + (i / (n - 1)) * 2.4, 0.3)}>{yr(i)}</text>); })()}
      {call > 0 && <g opacity={clamp(call)}><circle cx={tp[0]} cy={tp[1]} r={46 * call} fill="none" stroke={p.accent} strokeWidth={6} />
        <line x1={tp[0] - 40} y1={tp[1] - 50} x2={tp[0] - 180} y2={tp[1] - 200} stroke={p.accent} strokeWidth={5} />
        <text x={tp[0] - 190} y={tp[1] - 215} textAnchor="end" fontFamily={GROT} fontWeight={700} fontSize={52} fill={p.accent}>{sub}</text></g>}
      {/* printed, not rendered: a fixed paper tooth, a faint fibre and light falling off toward the corners, so the chart sits on a page */}
      <ChartPaper id="cs-lr" />
    </Stage>
  );
};

/** Graphite: what the pencil lays down is not a vector line. Fine tooth noise thins the stroke where the paper's grain
 *  stands up and nudges its edge a pixel, so a pencilled mark reads as drawn. userSpaceOnUse, so flat lines keep a region. */
const Graphite: React.FC<{ id: string; seed?: number }> = ({ id, seed = 3 }) => (
  <filter id={id} filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} result="n" />
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -0.45" result="a" />
    <feComposite in="SourceGraphic" in2="a" operator="in" result="g" />
    <feDisplacementMap in="g" in2="n" scale={1.8} xChannelSelector="R" yChannelSelector="G" />
  </filter>
);

/** The pencil that keeps the chart: graphite tip at (x, y), body up and to the right, so the hand is off the page.
 *  A hexagonal barrel in three lit faces, shaved wood with its grain, a graphite point with a sheen, a metal ferrule
 *  with its ribs, and a soft shadow on the paper so it hovers rather than sits as a sticker. */
const ChartPencil: React.FC<{ x: number; y: number; ink: string; op?: number; rot?: number }> = ({ x, y, op = 1, rot = -32 }) => (
  <g opacity={op}>
    <g transform={`translate(${x + 16} ${y + 20}) rotate(${rot})`} opacity={0.16} style={{ filter: 'blur(5px)' }}>
      <path d="M 10 0 L 62 -16 L 500 -16 L 500 16 L 62 16 Z" fill="#3a2c18" />
    </g>
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M 0 0 L 22 -11 L 22 11 Z" fill="#2e2b28" />
      <path d="M 0 0 L 22 -11 L 22 -4 Z" fill="#6f6a64" />
      <path d="M 22 -11 L 62 -18 L 62 18 L 22 11 Z" fill="#e6d2ad" />
      <path d="M 22 -11 L 62 -18 L 62 -6 L 22 -3.5 Z" fill="#f1e2c4" />
      <path d="M 22 11 L 62 18 L 62 8 L 22 4 Z" fill="#cdb38a" />
      {[0.3, 0.55, 0.8].map((k) => <line key={k} x1={22 + 40 * k} x2={62} y1={-11 + 2 * k} y2={-14 + 26 * k} stroke="#b89a6c" strokeWidth={0.8} opacity={0.6} />)}
      <path d="M 62 -18 Q 66 -12 62 -6 Q 66 0 62 6 Q 66 12 62 18" fill="none" stroke="#c99a2e" strokeWidth={2} />
      <rect x={64} y={-18} width={358} height={12} fill="#f3cc5c" />
      <rect x={64} y={-6} width={358} height={12} fill="#e2b53c" />
      <rect x={64} y={6} width={358} height={12} fill="#c99a2a" />
      <rect x={64} y={-16} width={358} height={2.5} fill="#fff1c0" opacity={0.7} />
      <rect x={422} y={-18} width={34} height={36} fill="#a9aeb3" />
      <rect x={422} y={-18} width={34} height={10} fill="#d3d7da" />
      {[430, 440, 450].map((u) => <line key={u} x1={u} x2={u} y1={-18} y2={18} stroke="#7c8186" strokeWidth={1.5} />)}
      <rect x={456} y={-18} width={44} height={36} rx={8} fill="#e58a8a" />
      <rect x={456} y={-18} width={40} height={11} rx={5} fill="#f0aaaa" />
    </g>
  </g>
);

/** one-mark: an empty sheet, one beat; the pencil lands a single mark with a tap and writes the note beside it, held in
 *  extreme close-up; then the camera eases back just enough to show the empty axis it sits on, the rest still to come. */
const OneMark: React.FC<SceneProps> = ({ palette, at = 0, items = ['2003', '2024'], values = [1, 60], title = 'Stores opened', label = 'count', sub = 'the first shop, a garage in Pune' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const x0 = 220, y0 = 900, cw = 1480, ch = 600, max = Math.max(1, values[1] ?? (values[0] ?? 1) * 10), v = values[0] ?? 1;
  const mx = x0 + 60, my = y0 - (v / max) * ch, land = ramp(t, 1.0, 0.15), tap = clamp((t - 1.0) / 0.4);
  const write = clamp((t - 1.2) / 1.8), back = ramp(t, 4.6, 1.3, inOut), z = lerp(2.2, 1, back);
  // the camera frames the mark and its note at 2.2x, then eases back to the page
  const fx = lerp(mx + 360, W / 2, back), fy = lerp(my - 40, H / 2, back);
  const fn = fitTitle(sub, 46, 600, { family: INTER, weight: 500, italic: true }, 0.75);
  const pen = t < 1.0 ? [lerp(mx + 260, mx, ramp(t, 0.3, 0.7, inOut)), lerp(my - 220, my, ramp(t, 0.3, 0.7, inOut))] : t < 3.2 ? [mx + 40 + 620 * write, my - 34 + fn.size * 1.1 * (fn.lines.length - 1) * write + Math.sin(t * 40) * 3] : [lerp(mx + 640, mx + 900, ramp(t, 3.2, 0.8, inOut)), lerp(my - 34, my - 400, ramp(t, 3.2, 0.8, inOut))];
  return (
    <Stage bg={p.ground}>
      <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-fx} ${-fy})`}>
        {/* the axis it sits on: drawn faint from the start, only seen once the camera backs off */}
        <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
        <line x1={x0} x2={x0} y1={y0} y2={y0 - ch} stroke={p.ground2} strokeWidth={3} />
        {[0.25, 0.5, 0.75, 1].map((k) => <line key={k} x1={x0} x2={x0 + cw} y1={y0 - k * ch} y2={y0 - k * ch} stroke={p.ground2} strokeWidth={2} />)}
        <text x={mx} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.ink}>{items[0]}</text>
        {items[1] && <text x={x0 + cw - 40} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.dim} opacity={back}>{items[1]}</text>}
        <text x={x0 - 20} y={y0 - ch + 10} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.dim} opacity={back}>{max}</text>
        {/* the mark: one dot, a tap ring as it lands */}
        {land > 0 && <><circle cx={mx} cy={my} r={14 * land} fill={p.accent} /><circle cx={mx} cy={my} r={14 + 40 * tap} fill="none" stroke={p.accent} strokeWidth={3} opacity={1 - tap} /></>}
        {land > 0 && <text x={mx} y={my - 34} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={44} fill={p.accent} opacity={ramp(t, 1.1, 0.2)}>{v}</text>}
        {/* the note, written left to right as the pencil moves, a scratch under it */}
        <Graphite id="om-g" seed={5} /><clipPath id="om-w"><rect x={mx + 36} y={my - 140} width={780 * write + 4} height={260} /></clipPath>
        <g clipPath="url(#om-w)">
          {fn.lines.map((l, i) => <text key={i} x={mx + 40} y={my - 34 + i * fn.size * 1.15} fontFamily={INTER} fontStyle="italic" fontWeight={500} fontSize={fn.size} fill={p.ink}>{l}</text>)}
          <path d={`M ${mx + 40} ${my - 18 + (fn.lines.length - 1) * fn.size * 1.15} q 160 8 320 -2 t 300 4`} fill="none" stroke={p.accent} strokeWidth={4} filter="url(#om-g)" />
        </g>
        {/* the pencil keeps its size on screen whatever the camera does */}
        <g transform={`translate(${pen[0]} ${pen[1]}) scale(${1 / z}) translate(${-pen[0]} ${-pen[1]})`}><ChartPencil x={pen[0]} y={pen[1]} ink={p.ink} op={1 - ramp(t, 3.8, 0.4)} /></g>
      </g>
      {/* the heading arrives only with the page, so the close-up is the mark alone */}
      <g opacity={back}>
        {(() => { const ft = fitTitle(title, 72, W - x0 - 120, { family: GROT, weight: 700 }, 0.75), up = (ft.lines.length - 1) * ft.size * 1.05;
          return ft.lines.map((l, i) => <text key={i} x={x0} y={150 - up + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>); })()}
        <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      </g>
      <ChartPaper id="cs-om" />
    </Stage>
  );
};

/** empty-cell: the last real bar lands; a dashed empty slot draws itself after it; the pencil hovers over the slot,
 *  trembling, then lifts out of frame and leaves the question with the viewer. */
const EmptyCell: React.FC<SceneProps> = ({ palette, at = 0, items = ['2020', '2021', '2022', '2023', '2024', '2025'], values = [3, 5, 8, 13, 21], title = 'Satellites launched by the startup', label = 'per year', sub = 'and next year?' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const n = Math.max(2, Math.min(items.length, values.length + 1)), vals = values.slice(0, n - 1), max = Math.max(...vals) * 1.6;
  const x0 = 220, y0 = 900, cw = 1480, ch = 600, slot = cw / n, bw = slot * 0.62, k = n - 1;
  const sx = x0 + (k + 0.19) * slot, draw = ramp(t, 1.5, 1.0, inOut), sh = ch * 0.8, per = 2 * (bw + sh);
  const hover = t >= 2.5 && t < 5, lift = ramp(t, 5.0, 0.8, inOut);
  const px = sx + bw / 2 + Math.sin(t * 23) * 2.5 * (hover ? 1 : 0), py = lerp(y0 - sh * 0.62, y0 - sh * 0.62 - 900, lift) + Math.sin(t * 31) * 2 * (hover ? 1 : 0);
  return (
    <Stage bg={p.ground}>
      {(() => { const ft = fitTitle(title, 72, W - x0 - 120, { family: GROT, weight: 700 }, 0.75), up = (ft.lines.length - 1) * ft.size * 1.05;
        return ft.lines.map((l, i) => <text key={i} x={x0} y={150 - up + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>); })()}
      <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
      {vals.map((v, i) => { const u = i < k - 1 ? 1 : ramp(t, 0.4, 0.8, back), h = (v / max) * ch * (i < k - 1 ? ramp(t, 0.05 * i, 0.4) : u), x = x0 + (i + 0.19) * slot;
        return <g key={i}>
          <rect x={x} y={y0 - h} width={bw} height={h} fill={i === k - 1 ? p.accent : p.ink} />
          <text x={x + bw / 2} y={y0 - h - 18} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={44} fill={i === k - 1 ? p.accent : p.ink}>{Math.round(v * (i < k - 1 ? 1 : u))}</text>
          <text x={x + bw / 2} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.ink}>{items[i]}</text>
        </g>; })}
      {/* the slot: drawn as one dashed stroke round its edge, its year under it, nothing inside */}
      <rect x={sx} y={y0 - sh} width={bw} height={sh} fill="none" stroke={p.ink} strokeWidth={4} strokeDasharray={`16 12`} pathLength={per} style={{ strokeDashoffset: 0 }} clipPath="url(#ec-c)" filter="url(#ec-g)" />
      <Graphite id="ec-g" seed={9} />
      <clipPath id="ec-c"><rect x={sx - 10} y={y0 - sh * draw - 10} width={bw + 20} height={sh * draw + 20} /></clipPath>
      <text x={sx + bw / 2} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.dim} opacity={ramp(t, 2.0, 0.4)}>{items[k]}</text>
      {/* once the question is asked the slot starts guessing: a faint pencil top line feels for next year's height,
          swinging about where the trend points (the last year's growth again), never settling, with a question mark riding it */}
      {vals.length >= 2 && t > 5.4 && (() => { const a = vals[vals.length - 2] || 1, b = vals[vals.length - 1], est = b * Math.min(2.2, Math.max(1, b / a));
        const g = Math.min(sh * 0.84, (est / max) * ch) * (1 + 0.1 * Math.sin((t - 5.4) * 2.6)), gy = y0 - g, op = ramp(t, 5.4, 0.5);
        return <g opacity={op}>
          <rect x={sx + 10} y={gy} width={bw - 20} height={g} fill={p.accent} opacity={0.1} />
          <line x1={sx + 6} x2={sx + bw - 6} y1={gy} y2={gy} stroke={p.accent} strokeWidth={4} strokeDasharray="10 8" filter="url(#ec-g)" />
          <text x={sx + bw / 2} y={gy - 22} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={56} fill={p.accent}>?</text>
        </g>; })()}
      <ChartPencil x={px} y={py} ink={p.ink} op={ramp(t, 2.2, 0.3)} rot={-58} />
      {sub && (() => { const f = fitTitle(sub, 56, sx - x0 - 80, { family: GROT, weight: 700 }, 0.75);
        return f.lines.map((l, i) => <text key={i} x={x0 + 40} y={y0 - ch + 70 + i * f.size * 1.1} fontFamily={GROT} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={ramp(t, 5.4, 0.4)}>{l}</text>); })()}
      <ChartPaper id="cs-ec" />
    </Stage>
  );
};

/** break-frame: the series climbs normally, a mark per beat; the pencil hesitates; the next mark tears through the top
 *  of the plot (a paper rip, a two-frame punch-in, a shake that decays); the axis ratchets to the new range in four
 *  clicks; hold on the scar left at the old top and the pinned value in red. */
const BreakFrame: React.FC<SceneProps> = ({ palette, at = 0, items = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values = [12, 14, 13, 16, 18, 17, 96], title = 'Views of one short video', label = 'thousands per day', sub = 'then it went viral' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const n = Math.max(3, Math.min(values.length, items.length)), v = values.slice(0, n), last = v[n - 1];
  const x0 = 220, y0 = 900, cw = 1480, ch = 560, top = y0 - ch, gap = cw / (n - 1);
  const oldMax = Math.max(...v.slice(0, -1)) * 1.4, newMax = last * 1.12, rat = stepped(clamp((t - 3.0) / 1.5), 4), m = lerp(oldMax, newMax, rat);
  const tick = (i: number) => (i < n - 1 ? 0.25 + i * 0.3 : 2.5), shown = v.map((_, i) => t >= tick(i));
  const pts = v.map((val, i) => [x0 + i * gap, y0 - (val / m) * ch] as [number, number]);
  const tearU = ramp(t, 2.5, 0.12), shake = t >= 2.5 && t < 3 ? Math.sin(t * 95) * 14 * (1 - (t - 2.5) / 0.5) : 0, punch = t >= 2.5 && t < 2.57 ? 1.05 : 1;
  // where the climb crossed the old top: the scar stays there, on the paper, after the axis has moved on
  const [ax, ay] = [x0 + (n - 2) * gap, y0 - (v[n - 2] / oldMax) * ch], [bx, by] = [x0 + (n - 1) * gap, y0 - (last / oldMax) * ch];
  const sx = ax + (bx - ax) * ((ay - top) / Math.max(1, ay - by));
  const mag = 10 ** Math.floor(Math.log10(m / 4)), stepV = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s0) => m / s0 <= 4.5) ?? 10 * mag;
  const ticks = Array.from({ length: Math.floor(m / stepV) }, (_, i) => +((i + 1) * stepV).toPrecision(6)).filter((x) => x < m * 0.98);
  const k = shown.lastIndexOf(true), drawn = pts.slice(0, k + 1), lastSeg = k === n - 1 ? tearU : 1;
  const path = drawn.map(([x, y], i) => { const [px, py] = i ? drawn[i - 1] : [x, y], u = i === n - 1 ? lastSeg : 1; return `${i ? 'L' : 'M'}${lerp(px, x, u).toFixed(1)} ${lerp(py, y, u).toFixed(1)}`; }).join(' ');
  const hes = t >= 1.95 && t < 2.5, pen = k < n - 1 ? [pts[Math.max(0, k)][0] + 4 + (hes ? Math.sin(t * 50) * 3 : 0), pts[Math.max(0, k)][1] - 4 + (hes ? Math.cos(t * 43) * 2 : 0)] : null;
  const ft = fitTitle(title, 72, W - x0 - 120, { family: GROT, weight: 700 }, 0.75), up = (ft.lines.length - 1) * ft.size * 1.05;
  return (
    <Stage bg={p.ground}>
      {ft.lines.map((l, i) => <text key={i} x={x0} y={150 - up + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}
      <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      <g transform={`translate(${W / 2 + shake} ${H / 2}) scale(${punch}) translate(${-W / 2} ${-H / 2})`}>
        <clipPath id="bf-c"><rect x={x0 - 60} y={t < 2.5 ? top : 0} width={cw + 120} height={H} /></clipPath>
        {ticks.map((x, i) => <g key={`${i}-${x}`}><line x1={x0} x2={x0 + cw} y1={y0 - (x / m) * ch} y2={y0 - (x / m) * ch} stroke={p.ground2} strokeWidth={2} />
          <text x={x0 - 20} y={y0 - (x / m) * ch + 12} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.dim}>{x}</text></g>)}
        {/* the old top of the plot, a hard rule the series was never meant to cross */}
        <line x1={x0} x2={x0 + cw} y1={top} y2={top} stroke={p.ink} strokeWidth={3} opacity={1 - rat * 0.6} />
        <line x1={x0} x2={x0 + cw} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} />
        <Graphite id="bf-g" seed={2} />
        <g clipPath="url(#bf-c)"><path d={path} fill="none" stroke={p.ink} strokeWidth={6} strokeLinejoin="round" filter="url(#bf-g)" /></g>
        {pts.map(([x, y], i) => shown[i] && (i < n - 1 || tearU >= 1) && <circle key={i} cx={x} cy={y} r={i === n - 1 ? 14 : 10} fill={i === n - 1 ? p.accent : p.ink} />)}
        {/* the outlier keeps ringing once the axis has settled: a ripple leaves it every second, and the torn flap on the old top still trembles */}
        {t > 4.5 && [0, 1].map((r) => { const ph = ((t - 4.5) / 1.1 + r * 0.5) % 1; return <circle key={r} cx={pts[n - 1][0]} cy={pts[n - 1][1]} r={14 + ph * 70} fill="none" stroke={p.accent} strokeWidth={3} opacity={(1 - ph) * 0.7 * ramp(t, 4.5, 0.3)} />; })}
        {items.slice(0, n).map((l, i) => <text key={i} x={x0 + i * gap} y={y0 + 58} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.ink} opacity={shown[i] ? 1 : 0.35}>{l}</text>)}
        {/* the scar: a torn notch in the paper where the line went through the old top */}
        {tearU > 0 && <g transform={`translate(${sx} ${top}) rotate(${t > 3 ? Math.sin(t * 7.3) * 4 * (0.4 + 0.6 * Math.exp(-(t - 3) * 0.8)) : 0})`}>
          <path d="M -46 0 L -30 -14 L -18 6 L -6 -18 L 6 4 L 18 -16 L 30 8 L 46 0 L 30 20 L 12 10 L 0 26 L -14 12 L -30 22 Z" fill={p.ground2} stroke={p.ink} strokeWidth={2.5} />
        </g>}
        {t >= 4.5 && <g opacity={ramp(t, 4.5, 0.3)}>
          {/* the pinned value sits left of and below the new top mark, clear of the scar on the old top */}
          <line x1={pts[n - 1][0]} x2={pts[n - 1][0] - 50} y1={pts[n - 1][1]} y2={pts[n - 1][1] + 50} stroke={p.accent} strokeWidth={4} />
          <text x={pts[n - 1][0] - 62} y={pts[n - 1][1] + 92} textAnchor="end" fontFamily={GROT} fontWeight={700} fontSize={64} fill={p.accent}>{last}</text>
        </g>}
        {pen && <ChartPencil x={pen[0]} y={pen[1]} ink={p.ink} op={ramp(t, 0.15, 0.2)} />}
      </g>
      {sub && (() => { const f = fitTitle(sub, 56, 900, { family: GROT, weight: 700 }, 0.75);
        return f.lines.map((l, i) => <text key={i} x={x0 + 40} y={top + 80 + i * f.size * 1.1} fontFamily={GROT} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={ramp(t, 4.8, 0.4)}>{l}</text>); })()}
      <ChartPaper id="cs-bf" />
    </Stage>
  );
};

/** morph: the bars held a beat; then each, in turn, sweeps into a grid of units (one square, one thing), its label fading
 *  as it goes; the last unit lands and the total lands with it; hold on the new form. */
const Morph: React.FC<SceneProps> = ({ palette, at = 0, items = ['Teachers', 'Nurses', 'Doctors'], values = [14, 9, 5], title = 'Every 28 people the town hired', label = 'one square, one person', sub = '28 people' }) => {
  const t = useT(at), p = usePalette(CHART_STORY, palette);
  const n = Math.max(1, Math.min(4, values.length, items.length)), vals = values.slice(0, n).map((x) => Math.max(1, Math.min(40, Math.round(x)))), total = vals.reduce((a, b) => a + b, 0);
  const cols = 8, cell = Math.min(84, 560 / Math.ceil(total / cols)), gx0 = 1060, gy0 = 900 - Math.ceil(total / cols) * cell;
  const x0 = 220, y0 = 900, bw = 150, slot = 230, unitH = Math.min(cell, 600 / Math.max(...vals)), fills = [p.ink, '#55504a', p.accent, '#2f5fa8'];
  const ft = fitTitle(title, 72, W - x0 - 120, { family: GROT, weight: 700 }, 0.75), up = (ft.lines.length - 1) * ft.size * 1.05;
  let idx = 0;
  const cells = vals.flatMap((val, b) => Array.from({ length: val }, (_, j) => { const g = idx++, start = 1.0 + b * 1.0 + j * (0.7 / val);
    const u = ramp(t, start, 0.55, inOut), fx = x0 + b * slot, fy = y0 - (j + 1) * unitH, tx = gx0 + (g % cols) * cell, ty = gy0 + Math.floor(g / cols) * cell;
    return { b, u, x: lerp(fx, tx, u), y: lerp(fy, ty, u), w: lerp(bw, cell - 8, u), h: lerp(unitH, cell - 8, u) }; }));
  const done = ramp(t, 1.0 + (n - 1) * 1.0 + 1.2, 0.4);
  const subF = sub ? fitTitle(sub, 72, 760, { family: GROT, weight: 700 }, 0.7) : null, legY = 420 + (subF ? (subF.lines.length - 1) * subF.size * 1.1 : -72) + 140;
  return (
    <Stage bg={p.ground}>
      {ft.lines.map((l, i) => <text key={i} x={x0} y={150 - up + i * ft.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}
      <text x={x0} y={212} fontFamily={INTER} fontSize={40} fill={p.dim}>{label}</text>
      {/* the bar chart's axis and names clear away once its units have all flown into the new form */}
      <line x1={x0 - 20} x2={x0 + n * slot - 60} y1={y0} y2={y0} stroke={p.ink} strokeWidth={4} opacity={1 - done} />
      {vals.map((val, b) => { const gone = ramp(t, 1.0 + b * 1.0, 0.6);
        return <g key={b} opacity={(1 - gone * 0.75) * (1 - done)}>
          <text x={x0 + b * slot + bw / 2} y={y0 + 58} textAnchor="middle" fontFamily={INTER} fontWeight={500} fontSize={40} fill={p.ink}>{items[b]}</text>
          <text x={x0 + b * slot + bw / 2} y={y0 - val * unitH - 18} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={44} fill={fills[b]} opacity={1 - gone}>{val}</text>
        </g>; })}
      {/* a paper sweep under the units in flight */}
      {cells.map((c, i) => <rect key={i} x={c.x} y={c.y + (c.u > 0 && c.u < 1 ? 0 : 0)} width={c.w} height={c.h - (c.u < 0.02 ? 2 : 0)} fill={fills[c.b]} />)}
      {/* the legend of the new form, under the total: one row per group, its swatch, its count and its name (the names
          would otherwise leave with the bar axis) */}
      {vals.map((val, b) => { const on = ramp(t, 1.0 + (n - 1) * 1.0 + 1.2 + b * 0.15, 0.4), ry = legY + b * 84, nm = fitTitle(`${val}  ${items[b] ?? ''}`, 48, 700, { family: INTER, weight: 600 }, 0.8);
        return <g key={b} opacity={on} transform={`translate(${lerp(-30, 0, on)} 0)`}><rect x={x0} y={ry - 38} width={44} height={44} fill={fills[b]} /><text x={x0 + 70} y={ry} fontFamily={INTER} fontWeight={600} fontSize={nm.size} fill={p.ink}>{nm.lines[0]}</text></g>; })}
      {subF && (() => { const f = subF;
        return f.lines.map((l, i) => <text key={i} x={x0} y={420 + i * f.size * 1.1} fontFamily={GROT} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={done}>{l}</text>); })()}
      <ChartPaper id="cs-mo" />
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
      {/* the formula and its change fit the space left of the readout; a long one breaks upward */}
      {([[title, p.ink, 1 - showSub], [sub, p.accent, showSub]] as const).map(([s, fill, op], k) => { const f = fitTitle(s, 54, 1110, { family: MONO, weight: 700 }, 0.75);
        return f.lines.map((l, i) => <text key={`${k}-${i}`} x={200} y={180 - (f.lines.length - 1 - i) * f.size * 1.1} fontFamily={MONO} fontWeight={700} fontSize={f.size} fill={fill} opacity={op}>{l}</text>); })}
      {/* the scope's measurements and a cursor that reads the trace */}
      {(() => { const cxp = 160 + 1600 * 0.62 * sweep, ph = ((cxp - 160) / 1600) * Math.PI * 4 * f + t * 2, cy = 540 - Math.sin(ph) * 300, on = ramp(t, 1.0, 0.4);
        return <g opacity={on}>
          <line x1={cxp} x2={cxp} y1={110} y2={970} stroke={p.accent} strokeWidth={2} strokeDasharray="10 8" />
          <circle cx={cxp} cy={cy} r={12} fill={p.accent} filter="url(#sc-p)" />
          {/* the reading sits right of the cursor until the cursor reaches the readout box's column; from there it sits
              left, so it never runs under the box and never jumps sides with each crest */}
          {(() => { const flip = cxp + 24 + 250 > 1320, tx = flip ? cxp - 24 - 250 : cxp + 24; return <>
          <rect x={tx} y={cy - 32} width={250} height={60} rx={6} fill={p.ground} opacity={0.85} />
          <text x={tx + 16} y={cy + 12} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.accent}>{`y ${(-Math.sin(ph) >= 0 ? '−' : '+')}${Math.abs(Math.sin(ph)).toFixed(2)}`}</text></>; })()}
        </g>; })()}
      <g fontFamily={MONO} fontSize={40} fill={p.ink} opacity={ramp(t, 0.4, 0.4)}>
        <rect x={1330} y={130} width={410} height={176} rx={10} fill={p.ground} opacity={0.8} />
        <text x={1360} y={186}>{`FREQ  ${f.toFixed(2)} Hz`}</text>
        <text x={1360} y={236}>{`PER   ${(1 / f).toFixed(2)} s`}</text>
        <text x={1360} y={286}>{'AMPL  1.00'}</text>
      </g>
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
      <rect x={180} y={128} width={title.length * 28 + 40} height={72} rx={8} fill={p.ground} opacity={0.85} />
      <text x={200} y={180} fontFamily={MONO} fontWeight={700} fontSize={46} fill={p.ink}>{title}</text>
      <g fontFamily={MONO} fontSize={40} fill={p.ink} opacity={ramp(t, 0.6, 0.4)}>
        <rect x={1400} y={790} width={340} height={160} rx={10} fill={p.ground} opacity={0.8} />
        <text x={1430} y={846}>{`RATIO ${a}:${b}`}</text>
        <text x={1430} y={906} fill={p.accent}>{`PHASE ${Math.round((ph * 180) / Math.PI)}°`}</text>
      </g>
      <rect x={dot[0] + 14} y={dot[1] - 70} width={330} height={64} rx={6} fill={p.ground} opacity={u > 0 && u < 1 ? 0.85 : 0} />
      <text x={dot[0] + 26} y={dot[1] - 22} fontFamily={MONO} fontSize={40} fill={p.accent} opacity={u > 0 && u < 1 ? 1 : 0}>{`(${Math.sin(a * s + ph).toFixed(2)}, ${Math.sin(b * s).toFixed(2)})`}</text>
      <Vignette id="li-v" op={0.8} />
    </Stage>
  );
};

/** epicycles: circles on circles build a square wave. One circle writes a plain sine; each new circle (odd harmonics,
 *  radius 1/k) grows from the last tip with a flash and the trace squares up; the readout counts N; the target shape
 *  waits faintly behind so the eye sees the chain closing on it. */
const Epicycles: React.FC<SceneProps> = ({ palette, at = 0, values = [7], title = 'square wave = sum of sines', sub = 'more circles, sharper corners' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const maxN = Math.max(1, Math.min(12, Math.round(values[0] ?? 7)));
  // circle k (1-based) arrives at arrive(k): the first at 0.2 s, the second at 1.5 s, then each gap 0.8 times the last
  const arrive = (k: number) => (k === 1 ? 0.2 : 1.5 + (0.6 * (1 - Math.pow(0.8, k - 2))) / 0.2);
  const grow = (k: number) => ramp(t, arrive(k), 0.4, inOut);
  const N = Array.from({ length: maxN }, (_, i) => i + 1).filter((k) => t >= arrive(k)).length;
  const R = 210, cx = 470, cy = 540, w = 2.4, th = t * w;
  const term = (k: number, a: number) => { const n = 2 * k - 1; return [Math.cos(n * a) * (R * 4 / (Math.PI * n)) * grow(k), Math.sin(n * a) * (R * 4 / (Math.PI * n)) * grow(k)]; };
  const chain: Array<[number, number, number]> = []; let x = cx, y = cy;
  for (let k = 1; k <= maxN; k++) { if (grow(k) <= 0) break; const [dx, dy] = term(k, th); chain.push([x, y, Math.hypot(dx, dy)]); x += dx; y -= dy; }
  const tip: [number, number] = [x, y], x0 = 880, span = 860, steps = 320;
  const yAt = (a: number) => { let v = 0; for (let k = 1; k <= maxN; k++) v += term(k, a)[1]; return cy - v; };
  let d = '';
  for (let i = 0; i <= steps; i++) { const a = th - (i / steps) * Math.PI * 4; d += `${i ? 'L' : 'M'}${(x0 + (i / steps) * span).toFixed(1)} ${yAt(a).toFixed(1)}`; }
  // the target: a square wave of the same height, faint and dashed, phase-locked to the trace
  let sq = '';
  for (let i = 0; i <= steps; i++) { const a = th - (i / steps) * Math.PI * 4, v = Math.sin(a) >= 0 ? R : -R; sq += `${i ? 'L' : 'M'}${(x0 + (i / steps) * span).toFixed(1)} ${(cy - v).toFixed(1)}`; }
  const flash = Math.max(0, ...Array.from({ length: maxN }, (_, i) => 1 - clamp((t - arrive(i + 1)) / 0.35)).filter((_, i) => t >= arrive(i + 1)));
  const fT = fitTitle(title, 54, 1110, { family: MONO, weight: 700 }, 0.75), showSub = ramp(t, 4.4, 0.4);
  return (
    <Stage bg={p.ground}>
      <Phosphor id="ep-p" color={p.ink} />
      <ScopeGrid p={p} />
      <path d={sq} fill="none" stroke={p.ink} strokeWidth={3} strokeDasharray="14 12" opacity={0.35 * ramp(t, 2.0, 0.8)} />
      {chain.map(([ax, ay, r], i) => <g key={i}><circle cx={ax} cy={ay} r={r} fill="none" stroke={p.ink} strokeWidth={i ? 2.5 : 3.5} opacity={i ? 0.75 : 0.9} />
        <line x1={ax} y1={ay} x2={i + 1 < chain.length ? chain[i + 1][0] : tip[0]} y2={i + 1 < chain.length ? chain[i + 1][1] : tip[1]} stroke={p.paper} strokeWidth={3} opacity={0.8} /></g>)}
      <line x1={tip[0]} y1={tip[1]} x2={x0} y2={yAt(th)} stroke={p.accent} strokeWidth={2} strokeDasharray="8 8" opacity={0.8} />
      <path d={d} fill="none" stroke={p.paper} strokeWidth={5} filter="url(#ep-p)" />
      <circle cx={tip[0]} cy={tip[1]} r={11 + 18 * flash} fill={p.accent} opacity={0.9} filter="url(#ep-p)" />
      {fT.lines.map((l, i) => <text key={i} x={200} y={180 - (fT.lines.length - 1 - i) * fT.size * 1.1} fontFamily={MONO} fontWeight={700} fontSize={fT.size} fill={p.ink}>{l}</text>)}
      <g fontFamily={MONO} fontSize={40} fill={p.ink} opacity={ramp(t, 0.4, 0.4)}>
        <rect x={1330} y={130} width={410} height={126} rx={10} fill={p.ground} opacity={0.8} />
        <text x={1360} y={186} fill={flash > 0.2 ? p.accent : p.ink}>{`N     ${N}`}</text>
        <text x={1360} y={236}>{`TERMS odd k`}</text>
      </g>
      {sub && (() => { const f = fitTitle(sub, 46, 1000, { family: MONO, weight: 700 }, 0.75);
        return f.lines.map((l, i) => <text key={i} x={1740} y={920 - (f.lines.length - 1 - i) * f.size * 1.1} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={showSub}>{l}</text>); })()}
      <Vignette id="ep-v" op={0.8} />
    </Stage>
  );
};

/** A line under the trace that reads at a scope's distance: fitTitle's one or two lines while they stay at `floor` px or
 *  more, else wrapped by measured width onto as many lines as it needs at `floor`, so a long line never shrinks to a whisper. */
const readLines = (text: string, size: number, maxW: number, family: string, minK = 0.75, floor = 42) => {
  const f = fitTitle(text, size, maxW, { family, weight: 700 }, minK);
  if (f.size >= floor) return f;
  const w = (l: string) => measureText({ text: l, fontFamily: family, fontWeight: '700', fontSize: floor }).width;
  const wrap = (m: number) => text.split(' ').reduce<string[]>((a, word) => { const l = a[a.length - 1]; if (l && w(l + ' ' + word) <= m) a[a.length - 1] = l + ' ' + word; else a.push(word); return a; }, []);
  // balanced: the narrowest measure that keeps the same number of lines, so no line is left with one short word
  const n = wrap(maxW).length; let lo = maxW / n, hi = maxW;
  for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (wrap(mid).length > n) lo = mid; else hi = mid; }
  return { lines: wrap(hi), size: floor };
};

/** cursor-measure: the trace runs, STOP freezes it, two amber cursors land on neighbouring peaks, an arrow grows
 *  between them and the measured period (and the frequency it means) lands. The screen spans 2 s across. */
const CursorMeasure: React.FC<SceneProps> = ({ palette, at = 0, values = [3], title = 'y = sin(2\u03c0 \u00b7 3t)', sub = 'one period' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const fq = Math.max(1.5, Math.min(8, values[0] ?? 3)), X0 = 160, SPAN = 1600, SEC = 2, Y = 520, A = 250;
  const stopAt = 1.0, run = Math.min(t, stopAt), frozen = t >= stopAt;
  const xs = (sec: number) => X0 + (sec / SEC) * SPAN, yOf = (sec: number) => Y - Math.sin(2 * Math.PI * fq * sec + run * 5) * A;
  let d = ''; for (let i = 0; i <= 480; i++) { const sec = (i / 480) * SEC; d += `${i ? 'L' : 'M'}${xs(sec).toFixed(1)} ${yOf(sec).toFixed(1)}`; }
  // the peaks of the frozen trace: sin(...) = 1 where 2 pi f s + phase = pi/2 + 2 pi k
  const ph = stopAt * 5, peak = (k: number) => ((Math.PI / 2 + 2 * Math.PI * k - ph) / (2 * Math.PI * fq));
  let k0 = 0; while (peak(k0) < 0.35) k0++;
  const p1 = peak(k0), p2 = peak(k0 + 1), c1 = ramp(t, 1.4, 0.6, inOut), c2 = ramp(t, 2.3, 0.6, inOut), arr = ramp(t, 3.1, 0.6, inOut), val = ramp(t, 3.6, 0.3);
  const cx1 = lerp(X0 + 40, xs(p1), c1), cx2 = lerp(X0 + SPAN - 40, xs(p2), c2), dt = p2 - p1, top = Y - A - 70;
  const fT = fitTitle(title, 54, 1110, { family: MONO, weight: 700 }, 0.75), BY = Y + A + 22;
  const bxR = xs(p2) + 36 + 400 > 1740, bx = bxR ? xs(p1) - 36 - 400 : xs(p2) + 36;
  return (
    <Stage bg={p.ground}>
      <Phosphor id="cm-p" color={p.ink} />
      <ScopeGrid p={p} />
      <path d={d} fill="none" stroke={p.paper} strokeWidth={5} filter="url(#cm-p)" opacity={frozen ? 0.92 : 1} />
      {fT.lines.map((l, i) => <text key={i} x={200} y={180 - (fT.lines.length - 1 - i) * fT.size * 1.1} fontFamily={MONO} fontWeight={700} fontSize={fT.size} fill={p.ink}>{l}</text>)}
      <g fontFamily={MONO} fontWeight={700} fontSize={40}>
        <rect x={1500} y={130} width={240} height={70} rx={8} fill={frozen ? '#3a1010' : p.ground} stroke={frozen ? '#ff5a4a' : p.dim} strokeWidth={3} />
        <text x={1620} y={180} textAnchor="middle" fill={frozen ? '#ff8a7a' : p.ink}>{frozen ? 'STOP' : 'RUN'}</text>
      </g>
      {[[cx1, c1], [cx2, c2]].map(([x, u], i) => u > 0 && <g key={i} opacity={clamp(u * 3)}>
        <line x1={x} x2={x} y1={110} y2={970} stroke={p.accent} strokeWidth={3} strokeDasharray="12 8" />
        <circle cx={x} cy={Y - A} r={10 + 10 * (1 - clamp((t - (i ? 2.9 : 2.0)) / 0.3))} fill={p.accent} filter="url(#cm-p)" opacity={u >= 1 ? 1 : 0} />
        <rect x={x - 32} y={922} width={64} height={48} rx={6} fill={p.accent} /><text x={x} y={960} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ground}>{i ? 'B' : 'A'}</text>
      </g>)}
      {arr > 0 && (() => { const xa = xs(p1), xb = lerp(xa, xs(p2), arr);
        return <g stroke={p.accent} strokeWidth={5} fill={p.accent}>
          <line x1={xa} x2={xb} y1={top} y2={top} />
          <path d={`M ${xa + 18} ${top - 12} L ${xa} ${top} L ${xa + 18} ${top + 12}`} fill="none" />
          {arr >= 1 && <path d={`M ${xb - 18} ${top - 12} L ${xb} ${top} L ${xb - 18} ${top + 12}`} fill="none" />}
        </g>; })()}
      {/* the reading sits under the troughs beside cursor B (left of A when B is far right), clear of the formula however long */}
      {val > 0 && (() => { const s1 = `\u0394t ${dt.toFixed(2)} s`, s2 = `= ${(1 / dt).toFixed(1)} Hz`;
        return <g opacity={val} fontFamily={MONO} fontWeight={700}>
          <rect x={bx} y={BY} width={400} height={124} rx={10} fill={p.ground} opacity={0.88} />
          <text x={bx + 24} y={BY + 52} fontSize={48} fill={p.accent}>{s1}</text>
          <text x={bx + 24} y={BY + 104} fontSize={40} fill={p.ink}>{s2}</text>
        </g>; })()}
      {sub && (() => { const left = bxR ? 200 : bx + 440, f = readLines(sub, 46, 1740 - left, MONO);
        // a long line wraps over the trace: it gets the readout's dark plate, so the wave does not run through the words
        const pw = Math.max(...f.lines.map((l) => measureText({ text: l, fontFamily: MONO, fontWeight: '700', fontSize: f.size }).width)) + 48, ph = f.lines.length * f.size * 1.1 + 30;
        return [f.lines.length > 2 && <rect key="pl" x={bxR ? 176 : 1764 - pw} y={BY + 52 - (f.lines.length - 1) * f.size * 1.1 - f.size - 8} width={pw} height={ph} rx={10} fill={p.ground} opacity={0.88 * ramp(t, 4.0, 0.4)} />, ...f.lines.map((l, i) => <text key={i} x={bxR ? 200 : 1740} y={BY + 52 - (f.lines.length - 1 - i) * f.size * 1.1} textAnchor={bxR ? 'start' : 'end'} fontFamily={MONO} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={ramp(t, 4.0, 0.4)}>{l}</text>)]; })()}
      <Vignette id="cm-v" op={0.8} />
    </Stage>
  );
};

/** knob-zoom: a slow wave with a tiny spike; an amber box marks it, then the timebase dives three detents of 10x each
 *  (a click and an amber flash on the readout each time), the spike opening into a ringing burst that fills the
 *  screen; the measured value lands beside it. */
const KnobZoom: React.FC<SceneProps> = ({ palette, at = 0, values = [2.5], title = 'what is inside the spike?', sub = 'it rings' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const kHz = Math.max(1, Math.min(9, values[0] ?? 2.5)), T0 = 1.27, X0 = 160, SPAN = 1600, Y = 540, A = 230;
  const det = [1.0, 2.0, 3.0], z = det.reduce((m, d) => m + ramp(t, d, 0.55, inOut), 0), win = 2 / Math.pow(10, z);
  // the burst: zoomed out, a scope cannot resolve the ringing, so it shows as a bright band (the envelope), at least a
  // few pixels wide so the spike reads at 1x; zoomed in, the band gives way to the ringing line itself
  const sw = Math.max(0.0007, win / 400), env = (s: number) => { const u = (s - T0) / sw; return 0.9 * Math.exp(-u * u); };
  const slow = (s: number) => 0.6 * Math.sin(2 * Math.PI * s), ring = (s: number) => Math.sin(2 * Math.PI * kHz * 1000 * (s - T0));
  const resolve = ramp(z, 1.3, 0.5), left = T0 - win / 2, xs = (s: number) => X0 + ((s - left) / win) * SPAN;
  let d = '', up = '', dn = '';
  for (let i = 0; i <= 900; i++) { const s = left + (i / 900) * win, x = (X0 + (i / 900) * SPAN).toFixed(1), e = env(s), b = slow(s);
    d += `${i ? 'L' : 'M'}${x} ${(Y - (b + e * ring(s) * resolve) * A).toFixed(1)}`;
    up += `${i ? 'L' : 'M'}${x} ${(Y - (b + e) * A).toFixed(1)}`; dn = `L${x} ${(Y - (b - e) * A).toFixed(1)}` + dn; }
  const step = Math.min(3, Math.floor(z + 0.001)), next = win / 10, boxOn = step < 3 ? clamp(ramp(t, 0.4, 0.4)) * (1 - clamp((z - step) * 3)) : 0;
  const div = 2 / Math.pow(10, Math.round(z)) / 10, unit = div >= 0.1 ? `${Math.round(div * 1000)} ms` : div >= 0.001 ? `${+(div * 1000).toPrecision(2)} ms` : `${Math.round(div * 1e6)} \u00b5s`;
  const flash = Math.max(0, ...det.map((dd) => (t >= dd + 0.5 ? 1 - clamp((t - dd - 0.5) / 0.4) : 0)));
  const val = ramp(t, 3.8, 0.4), fT = fitTitle(title, 54, 1110, { family: MONO, weight: 700 }, 0.75);
  return (
    <Stage bg={p.ground}>
      <Phosphor id="kz-p" color={p.ink} />
      <ScopeGrid p={p} />
      <clipPath id="kz-c"><rect x={160} y={110} width={1600} height={860} rx={40} /></clipPath>
      {resolve < 1 && <path d={`${up} ${dn} Z`} fill={p.paper} opacity={0.75 * (1 - resolve)} filter="url(#kz-p)" clipPath="url(#kz-c)" />}
      <path d={d} fill="none" stroke={p.paper} strokeWidth={5} strokeLinejoin="round" filter="url(#kz-p)" clipPath="url(#kz-c)" />
      {boxOn > 0 && (() => { const bw = Math.max(40, (next / win) * SPAN), bx = xs(T0) - bw / 2;
        return <rect x={bx} y={Y - A - 90} width={bw} height={2 * A + 180} fill="none" stroke={p.accent} strokeWidth={4} rx={6} opacity={boxOn} />; })()}
      {fT.lines.map((l, i) => <text key={i} x={200} y={180 - (fT.lines.length - 1 - i) * fT.size * 1.1} fontFamily={MONO} fontWeight={700} fontSize={fT.size} fill={p.ink}>{l}</text>)}
      <g fontFamily={MONO} fontSize={40} fontWeight={700}>
        <rect x={1330} y={130} width={410} height={126} rx={10} fill={p.ground} opacity={0.85} stroke={flash > 0.05 ? p.accent : 'none'} strokeWidth={3} />
        <text x={1360} y={186} fill={flash > 0.05 ? p.accent : p.ink}>{`${unit}/div`}</text>
        <text x={1360} y={236} fill={p.ink}>{`ZOOM  ${Math.pow(10, Math.round(z))}\u00d7`}</text>
      </g>
      {val > 0 && <g opacity={val} fontFamily={MONO} fontWeight={700}>
        <rect x={200} y={800} width={440} height={124} rx={10} fill={p.ground} opacity={0.88} />
        <text x={224} y={852} fontSize={48} fill={p.accent}>{`${kHz.toFixed(1)} kHz`}</text>
        <text x={224} y={904} fontSize={40} fill={p.ink}>{`period ${(1000 / kHz).toFixed(0)} \u00b5s`}</text>
      </g>}
      {sub && (() => { const f = fitTitle(sub, 46, 1000, { family: MONO, weight: 700 }, 0.75);
        return f.lines.map((l, i) => <text key={i} x={1740} y={904 - (f.lines.length - 1 - i) * f.size * 1.1} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={f.size} fill={p.accent} opacity={ramp(t, 4.2, 0.4)}>{l}</text>); })()}
      <Vignette id="kz-v" op={0.8} />
    </Stage>
  );
};

/** text-to-shape: the beam writes the word glyph by glyph (a tick per glyph, the beam dot riding the edge), it flashes
 *  white-hot, then its strokes unwind into one looping beam that straightens into the subject's curve, which starts
 *  running at its true rate. */
const TextToShape: React.FC<SceneProps> = ({ palette, at = 0, values = [2], title = 'pulse', sub = 'the word becomes the wave' }) => {
  const t = useT(at), p = usePalette(SCOPE_MATHS, palette);
  const cyc = Math.max(1, Math.min(6, values[0] ?? 2)), word = title || 'wave';
  const f = fitTitle(word, 220, 1300, { family: MONO, weight: 700 }, 0.5), size = f.size, line = f.lines.join(' ');
  const tw = Math.min(1400, measureText({ text: line, fontFamily: MONO, fontSize: size, fontWeight: '700' }).width), tx0 = W / 2 - tw / 2;
  const glyphs = Math.max(1, [...line].length), reveal = stepped(clamp((t - 0.2) / 1.6) * glyphs, 1) / glyphs;
  const flash = ramp(t, 2.0, 0.15) * (1 - ramp(t, 2.25, 0.4)), m = ramp(t, 2.3, 1.7, inOut), wordOp = 1 - ramp(t, 2.3, 0.5);
  // the unwinding beam: loops over the word (a prolate cycloid, the shape of joined-up writing) easing into the wave
  const N = 500, loops = Math.max(3, glyphs * 1.4), r = size * 0.32, run = Math.max(0, t - 4.0) * 5;
  const pt = (k: number): [number, number] => { const sA = k / N;
    const ax = tx0 + sA * tw - r * 0.6 * Math.sin(sA * loops * 2 * Math.PI), ay = H / 2 - size * 0.32 - r * Math.cos(sA * loops * 2 * Math.PI);
    const bx = 160 + sA * 1600, by = H / 2 - Math.sin(sA * cyc * 2 * Math.PI - run) * 260;
    return [lerp(ax, bx, m), lerp(ay, by, m)]; };
  let d = ''; if (m > 0) for (let k = 0; k <= N; k++) { const [x, y] = pt(k); d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  const edge = tx0 + tw * reveal;
  return (
    <Stage bg={p.ground}>
      <Phosphor id="tt-p" color={p.ink} />
      <ScopeGrid p={p} />
      <clipPath id="tt-c"><rect x={tx0 - 20} y={0} width={Math.max(0, edge - tx0 + 20)} height={H} /></clipPath>
      {wordOp > 0 && <g opacity={wordOp}>
        <text x={W / 2} y={H / 2} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={size} fill="none" stroke={flash > 0.1 ? '#ffffff' : p.paper} strokeWidth={4 + 6 * flash} clipPath="url(#tt-c)" filter="url(#tt-p)">{line}</text>
        {reveal < 1 && t > 0.2 && <circle cx={edge} cy={H / 2 - size * 0.35} r={12} fill={p.accent} filter="url(#tt-p)" />}
      </g>}
      {m > 0 && <path d={d} fill="none" stroke={p.paper} strokeWidth={5} strokeLinejoin="round" filter="url(#tt-p)" opacity={clamp(m * 4)} />}
      <g fontFamily={MONO} fontSize={40} fill={p.ink} opacity={ramp(t, 4.0, 0.4)}>
        <rect x={1330} y={130} width={410} height={76} rx={10} fill={p.ground} opacity={0.8} />
        <text x={1360} y={184}>{`CYCLES  ${cyc}`}</text>
      </g>
      {sub && (() => { const fs = readLines(sub, 46, 1100, MONO);
        return fs.lines.map((l, i) => <text key={i} x={200} y={920 - (fs.lines.length - 1 - i) * fs.size * 1.1} fontFamily={MONO} fontWeight={700} fontSize={fs.size} fill={p.accent} opacity={ramp(t, 4.3, 0.4)}>{l}</text>); })()}
      <Vignette id="tt-v" op={0.8} />
    </Stage>
  );
};

export const NUMBER_LOOKS = [CHART_STORY, SCOPE_MATHS];
export const NUMBER_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'chart-story/bar-build': BarBuild,
  'chart-story/line-reveal': LineReveal,
  'chart-story/one-mark': OneMark,
  'chart-story/empty-cell': EmptyCell,
  'chart-story/break-frame': BreakFrame,
  'chart-story/morph': Morph,
  'scope-maths/scope-wave': ScopeWave,
  'scope-maths/lissajous': Lissajous,
  'scope-maths/epicycles': Epicycles,
  'scope-maths/cursor-measure': CursorMeasure,
  'scope-maths/knob-zoom': KnobZoom,
  'scope-maths/text-to-shape': TextToShape,
};
void SERIF; void easeOut; void stepped;
