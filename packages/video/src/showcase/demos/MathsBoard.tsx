// Maths board sample (review only): one 80 s lesson, "What is an eigenvector?", on a sheet of graph paper that really
// moves. Everything drawn is computed from the matrix A below. Composition ShowcaseMathsBoard.
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProvider } from '../../video-core/index.ts';
import { loadFonts } from '../../video-core/fonts.ts';
import { Finished } from '../../video-core/styles/finish.tsx';
import { Tex } from '../../video-math/index.ts';
import { applyMat, det, lerpMat, type Mat } from '../../video-math/linear.ts';
import { smooth, thereAndBack } from '../../video-math/rate.ts';

void loadFonts();

export const MATHS_BOARD_FRAMES = Math.round(81.4 * 30);
/** The lesson's matrix: eigenvector (2, 1) doubles, eigenvector (1, -1) halves. */
export const A: Mat = [1.5, 1, 0.5, 1];
const I: Mat = [1, 0, 0, 1];

const C = { desk: '#C9D9CB', sheet: '#F0F6EC', minor: '#A9CDB4', major: '#5FA37A', page: '#FCFBF6', margin: '#E58B7B', ink: '#17213A', soft: '#56617A', quiet: '#8D97A8', one: '#D8361A', two: '#1F4FD1', area: '#F2B632' };
const FONT = "'Alegreya Sans', sans-serif";
const PAGE_W = 640, CX = 1280, CY = 540;

type Key = [at: number, seconds: number];
const prog = (t: number, [at, s]: Key) => smooth((t - at) / s);
/** Visible between a and b, with short fades. */
const show = (t: number, a: number, b: number, fade = 0.4) => Math.min(smooth((t - a) / fade), 1 - smooth((t - b + fade) / fade));

/** 0 = resting sheet, 1 = the matrix has acted. */
const act = (t: number) => {
  const turns: Array<[on: Key, off: Key]> = [[[1.95, 2.2], [9.2, 0.8]], [[11.7, 1.6], [14.1, 0.75]], [[15.9, 1.7], [23.9, 0.75]], [[25.9, 1.4], [30.1, 0.75]], [[33.8, 1.8], [37.8, 0.75]], [[74.9, 1.8], [99, 1]]];
  return turns.reduce((v, [on, off]) => v + prog(t, on) - prog(t, off), 0);
};
/** Lambda being subtracted from the diagonal while we search. */
const lam = (t: number) => 0.5 * smooth((t - 42) / 4.6) + 1.5 * smooth((t - 49.4) / 1.9);
const FIND: [number, number] = [38.7, 57.3];

function sheetAt(t: number): Mat {
  const inFind = prog(t, [FIND[0], 1.2]) - prog(t, [FIND[1], 0.9]);
  if (inFind <= 0) return lerpMat(I, A, act(t));
  const l = lam(t); return lerpMat(I, [A[0] - l, A[1], A[2], A[3] - l], inFind);
}

const Svg: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, opacity }}>{children}</svg>;

function Arrow({ x, y, color, unit, width = 11, op = 1, p = 1, dash }: { x: number; y: number; color: string; unit: number; width?: number; op?: number; p?: number; dash?: boolean }) {
  const L = Math.hypot(x, y) * unit * p; if (L < 1.5 || op <= 0) return null;
  const a = Math.atan2(-y, x) * 180 / Math.PI, h = Math.min(width * 3.6, L * 0.6), w = h * 0.5;
  const shape = (extra: number, col: string) => <g stroke={col} fill={col} strokeWidth={extra} strokeLinejoin="round"><line x1={0} y1={0} x2={L - h * 0.8} y2={0} strokeWidth={width + extra} strokeLinecap="round" strokeDasharray={dash ? '4 26' : undefined} /><path d={`M${L} 0L${L - h} ${w}L${L - h} ${-w}Z`} /></g>;
  return <g transform={`translate(${CX} ${CY}) rotate(${a})`} opacity={op}>{!dash && shape(7, C.sheet)}{shape(0, color)}</g>;
}

/** An eigen direction drawn right across the sheet. */
const Line: React.FC<{ v: [number, number]; color: string; op: number; width?: number }> = ({ v, color, op, width = 6 }) => {
  const n = Math.hypot(...v), k = 900 * smooth(op); return op <= 0 ? null : <line x1={CX - v[0] / n * k} y1={CY + v[1] / n * k} x2={CX + v[0] / n * k} y2={CY - v[1] / n * k} stroke={color} strokeWidth={width} strokeDasharray="2 18" strokeLinecap="round" opacity={0.75 * op} />;
};

const Label: React.FC<{ x: number; y: number; color?: string; size?: number; op: number; children: React.ReactNode }> = ({ x, y, color = C.ink, size = 52, op, children }) => op <= 0 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.92 + 0.08 * op})`, opacity: op, background: C.page, color, borderRadius: 10, padding: '4px 22px 8px', font: `700 ${size}px/1.15 ${FONT}`, fontVariantNumeric: 'lining-nums', whiteSpace: 'nowrap', boxShadow: '0 2px 0 rgba(23,33,58,.16)' }}>{children}</div>
);

function Sheet({ t }: { t: number }) {
  const find = prog(t, [FIND[0], 1.2]) - prog(t, [FIND[1], 0.9]);
  const R = 16 - 14.4 * find, unit = 110 + 40 * find;
  const M = sheetAt(t);
  const P = (x: number, y: number) => { const q = applyMat(M, x, y); return `${(CX + q.x * unit).toFixed(1)} ${(CY - q.y * unit).toFixed(1)}`; };
  const minor: string[] = [], major: string[] = [];
  // Fine lines only where they can be seen: the full sheet needs unit lines far out, fifths near the middle.
  const step = 0.2, n = Math.floor(R / step + 1e-6);
  for (let i = -n; i <= n; i++) { const k = i * step; (i % 5 === 0 ? major : minor).push(`M${P(k, -R)}L${P(k, R)}`, `M${P(-R, k)}L${P(R, k)}`); }
  const desk: string[] = []; for (let i = -7; i <= 7; i++) desk.push(`M${CX + i * unit} 0V1080`, `M${PAGE_W} ${CY + i * unit}H1920`);
  const sq = `M${P(0, 0)}L${P(1, 0)}L${P(1, 1)}L${P(0, 1)}Z`;
  const D = det(M), bridge = show(t, 65.6, 72.7);
  return <>
    <path d={desk.join('')} stroke="#AFC4B3" strokeWidth={2} fill="none" />
    <path d={`M${P(-R, -R)}L${P(R, -R)}L${P(R, R)}L${P(-R, R)}Z`} fill={C.sheet} stroke={C.major} strokeWidth={4} strokeLinejoin="round" />
    <path d={minor.join('')} stroke={C.minor} strokeWidth={1.4} fill="none" opacity={0.75} />
    <path d={major.join('')} stroke={C.major} strokeWidth={2.6} fill="none" opacity={0.8} />
    <path d={`M${P(-R, 0)}L${P(R, 0)}M${P(0, -R)}L${P(0, R)}`} stroke={C.ink} strokeWidth={4} opacity={0.6 * (1 - bridge)} fill="none" />
    {find > 0 && <path d={sq} fill={D < 0 ? C.quiet : C.area} fillOpacity={0.72 * find} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" opacity={find} />}
  </>;
}

/** Arrows all round the clock, plus the two eigen directions exactly. */
const FAN: Array<[number, number]> = Array.from({ length: 16 }, (_, i) => { const a = (i * 22.5 + 11) * Math.PI / 180; return [1.9 * Math.cos(a), 1.9 * Math.sin(a)] as [number, number]; });
const E1: [number, number] = [2, 1], E2: [number, number] = [2, -2];

function Vectors({ t }: { t: number }) {
  const M = sheetAt(t), go = (v: [number, number]) => applyMat(M, v[0], v[1]);
  const out: React.ReactNode[] = [];
  // Opening and closing fan
  for (const [a, b] of [[0.4, 9.6], [72.6, 99]] as const) {
    const op = show(t, a, b); if (op <= 0) continue;
    const dim = a < 1 ? prog(t, [8.0, 0.5]) : prog(t, [74.1, 0.6]);
    FAN.forEach((v, i) => { const q = go(v); out.push(<Arrow key={`g${a}${i}`} x={v[0]} y={v[1]} color={C.quiet} unit={110} width={5} op={op * 0.5 * act(t) * (1 - dim)} />, <Arrow key={`f${a}${i}`} {...q} color={C.soft} unit={110} width={8} op={op * (1 - 0.72 * dim)} p={smooth((t - a - i * 0.03) / 0.6)} />); });
    out.push(<Line key={`l1${a}`} v={E1} color={C.one} op={op * dim} />, <Line key={`l2${a}`} v={E2} color={C.two} op={op * dim} />);
    out.push(<Arrow key={`e1${a}`} {...go([1.7, 0.85])} color={dim > 0.02 ? C.one : C.soft} unit={110} width={8 + 5 * dim} op={op} p={smooth((t - a) / 0.6)} />, <Arrow key={`e2${a}`} {...go([1.34, -1.34])} color={dim > 0.02 ? C.two : C.soft} unit={110} width={8 + 5 * dim} op={op} p={smooth((t - a) / 0.6)} />);
  }
  const single = (key: string, v: [number, number], color: string, a: number, b: number, line: number) => {
    const op = show(t, a, b); if (op <= 0) return;
    out.push(<Line key={`${key}l`} v={v} color={color} op={op * prog(t, [line, 0.7])} />, <Arrow key={`${key}g`} x={v[0]} y={v[1]} color={color} unit={110} width={9} op={op * 0.32 * act(t)} />, <Arrow key={key} {...go(v)} color={color} unit={110} width={14} op={op} p={prog(t, [a, 0.6])} />);
  };
  single('ord', [0, 2], C.ink, 10.3, 14.95, 10.9);
  single('v1', E1, C.one, 15.0, 24.75, 15.5);
  single('v2', E2, C.two, 25.1, 30.95, 25.4);
  { // formula: both, together
    const op = show(t, 31.3, 38.5); if (op > 0) { out.push(<Line key="q1" v={E1} color={C.one} op={op} />, <Arrow key="q1g" x={2} y={1} color={C.one} unit={110} width={9} op={op * 0.32 * act(t)} />, <Arrow key="q1a" {...go(E1)} color={C.one} unit={110} width={14} op={op} p={prog(t, [31.3, 0.6])} />); }
  }
  { // search: each eigenvector is crushed to nothing at its own lambda
    const op = show(t, FIND[0] + 0.9, FIND[1] + 0.3); if (op > 0) { out.push(<Arrow key="k1" {...go([1, 0.5])} color={C.one} unit={150} width={12} op={op} />, <Arrow key="k2" {...go([0.8, -0.8])} color={C.two} unit={150} width={12} op={op} />); }
  }
  { // again and again: direction of A^s v, lengths kept equal
    const op = show(t, 58.3, 65.5); if (op > 0) {
      const s = stepsDone(t); out.push(<Line key="r" v={E1} color={C.one} op={op * prog(t, [62.3, 1])} width={8} />);
      for (let i = 0; i < 24; i++) {
        const a = (i * 15 + 6) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a);
        const c1 = (x + y) / 3, c2 = (x - 2 * y) / 3; // v = c1 (2,1) + c2 (1,-1)
        const X = 2 * c1 * 2 ** s + c2 * 0.5 ** s, Y = c1 * 2 ** s - c2 * 0.5 ** s, n = Math.hypot(X, Y) / 3.4;
        const near = Math.abs((X * 2 + Y) / (n * 3.4 * Math.sqrt(5)));
        out.push(<Arrow key={`s${i}`} x={X / n} y={Y / n} color={near > 0.9995 ? C.one : C.soft} unit={110} width={9} op={op} p={smooth((t - 58.3 - i * 0.015) / 0.5)} />);
      }
    }
  }
  return <>{out}</>;
}
/** How many times the matrix has been applied (each step 0.55 s). */
const STEPS = [59.75, 60.4, 61.05, 61.8, 62.5];
const stepsDone = (t: number) => STEPS.reduce((v, a) => v + prog(t, [a, 0.55]), 0);

/** 45 degree arc from the arrow's old line to its new one. */
const Turn: React.FC<{ t: number }> = ({ t }) => { const p = show(t, 13.0, 14.3) * act(t); if (p <= 0) return null; const r = 170, e = (90 - 45 * act(t)) * Math.PI / 180; return <path d={`M${CX} ${CY - r}A${r} ${r} 0 0 1 ${CX + r * Math.cos(e)} ${CY - r * Math.sin(e)}`} fill="none" stroke={C.ink} strokeWidth={6} opacity={p} strokeLinecap="round" />; };

/** Where an arrow's tip was before the matrix acted: a bar across its line, so the stretch can be measured by eye. */
const Before: React.FC<{ v: [number, number]; color: string; op: number }> = ({ v, color, op }) => {
  const n = Math.hypot(...v), x = CX + v[0] * 110, y = CY - v[1] * 110, dx = v[1] / n * 30, dy = v[0] / n * 30;
  return op <= 0 ? null : <path d={`M${x - dx} ${y - dy}L${x + dx} ${y + dy}`} stroke={color} strokeWidth={8} strokeLinecap="round" opacity={op} />;
};

/** Two sway shapes of a beam held at both ends: sin(pi x) and sin(2 pi x); the second runs 4 times as fast. */
function Bridge({ t }: { t: number }) {
  const op = show(t, 65.6, 72.7); if (op <= 0) return null;
  const x0 = 760, x1 = 1800, N = 40, start = prog(t, [67.0, 1]);
  const one = (y: number, n: number, color: string, hz: number, name: string) => {
    const amp = (n === 1 ? 92 : 66) * start, c = Math.cos(2 * Math.PI * hz * (t - 67));
    const pt = (i: number, dy: number, k = c) => `${x0 + (x1 - x0) * i / N} ${(y + dy - amp * Math.sin(n * Math.PI * i / N) * k).toFixed(1)}`;
    const run = (dy: number, k = c) => Array.from({ length: N + 1 }, (_, i) => `${i ? 'L' : 'M'}${pt(i, dy, k)}`).join('');
    const web = Array.from({ length: N / 2 }, (_, i) => `M${pt(i * 2, 44)}L${pt(i * 2 + 1, 0)}L${pt(i * 2 + 2, 44)}`).join('');
    return <g key={name}>
      <path d={`${run(0, 1)}`} stroke={color} strokeWidth={4} strokeDasharray="3 14" strokeLinecap="round" fill="none" opacity={0.6 * start} /><path d={run(0, -1)} stroke={color} strokeWidth={4} strokeDasharray="3 14" strokeLinecap="round" fill="none" opacity={0.6 * start} />
      {[x0, x1].map((x) => <path key={x} d={`M${x - 34} ${y + 48}H${x + 34}L${x + 46} ${y + 176}H${x - 46}Z`} fill={C.ink} />)}
      <path d={web} stroke={C.ink} strokeWidth={6} fill="none" strokeLinejoin="round" />
      <path d={run(44)} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={run(0)} stroke={color} strokeWidth={16} fill="none" strokeLinecap="round" />
    </g>;
  };
  return <><Svg opacity={op}>{one(270, 1, C.one, 0.5, 'a')}{one(770, 2, C.two, 2, 'b')}</Svg>
    <Label x={1280} y={485} color={C.one} op={op * prog(t, [70.5, 0.4])}>sways slowly</Label><Label x={1280} y={940} color={C.two} op={op * prog(t, [70.9, 0.4])}>4 times as fast</Label></>;
}

const H: React.FC<{ y: number; op: number; color?: string; size?: number; children: React.ReactNode }> = ({ y, op, color = C.ink, size = 84, children }) => op <= 0 ? null : <div style={{ position: 'absolute', left: 116, top: y, width: 490, opacity: op, color, font: `700 ${size}px/1.02 ${FONT}`, fontVariantNumeric: 'lining-nums', letterSpacing: '-0.01em' }}>{children}</div>;
const T: React.FC<{ y: number; op: number; color?: string; children: React.ReactNode }> = ({ y, op, color = C.soft, children }) => op <= 0 ? null : <div style={{ position: 'absolute', left: 116, top: y, width: 490, opacity: op, color, font: `400 46px/1.2 ${FONT}`, fontVariantNumeric: 'lining-nums' }}>{children}</div>;
const At = 'A=\\begin{bmatrix}1.5&1\\\\0.5&1\\end{bmatrix}';
const f2 = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);

function Page({ t }: { t: number }) {
  const s = (a: number, b: number) => show(t, a, b);
  const m = (tex: string, y: number, size: number, op: number, color: 'ink' | 'ink2' | 'accent' | 'v2' = 'ink', x = 116) => op <= 0 ? null : <Tex tex={tex} x={x} y={y} size={size} color={color} anchor="left" opacity={op} />;
  const l = lam(t), area = (A[0] - l) * (A[3] - l) - A[1] * A[2];
  const open = s(0.2, 9.9), ord = s(10.2, 14.9), v1 = s(15.0, 24.7), v2 = s(25.0, 30.8), eq = s(31.0, 38.6), find = s(38.8, 53.1), dt = s(53.2, 58.1), rep = s(58.3, 65.6), br = s(65.8, 72.7), end = s(72.9, 99);
  const graph = Math.max(find, dt) * prog(t, [41.4, 0.6]), gx = (v: number) => 140 + v * 176, gy = (v: number) => 800 - v * 150;
  const curve = Array.from({ length: 61 }, (_, i) => { const x = Math.min(i / 60 * 2.45, l); return `${i ? 'L' : 'M'}${gx(x)} ${gy(x * x - 2.5 * x + 1)}`; }).join('');
  return <>
    <H y={130} op={open} size={92}>What is an eigenvector?</H>{m(At, 660, 78, open * prog(t, [0.9, 0.5]))}
    <H y={130} op={ord}>An ordinary arrow</H>{m('\\begin{bmatrix}0\\\\2\\end{bmatrix}\\to\\begin{bmatrix}2\\\\2\\end{bmatrix}', 520, 84, ord * prog(t, [12.0, 0.5]))}<T y={680} op={ord * prog(t, [13.0, 0.4])}>Knocked off its line, by 45°.</T>
    <H y={130} op={v1} color={C.one}>{t < 19.3 ? 'This one stays' : 'Eigenvector'}</H>{m('\\begin{bmatrix}2\\\\1\\end{bmatrix}\\to\\begin{bmatrix}4\\\\2\\end{bmatrix}', 450, 84, v1 * prog(t, [16.2, 0.5]))}<T y={590} op={v1 * prog(t, [20.7, 0.4])}>Same line, twice as long.</T>{m('\\lambda=2', 800, 130, v1 * prog(t, [21.9, 0.5]), 'accent')}<T y={890} op={v1 * prog(t, [22.6, 0.4])}>its eigenvalue</T>
    <H y={130} op={v2} color={C.two}>The other eigenvector</H>{m('\\begin{bmatrix}2\\\\-2\\end{bmatrix}\\to\\begin{bmatrix}1\\\\-1\\end{bmatrix}', 450, 84, v2 * prog(t, [26.0, 0.5]))}<T y={590} op={v2 * prog(t, [26.9, 0.4])}>Same line, half as long.</T>{m('\\lambda=\\tfrac{1}{2}', 800, 130, v2 * prog(t, [28.0, 0.5]), 'v2')}<T y={900} op={v2 * prog(t, [28.4, 0.4])}>its eigenvalue</T>
    <T y={150} op={eq}>The exam formula</T>
    {m('A', 330, 150, eq * prog(t, [31.8, 0.4]))}{m('v', 340, 150, eq * prog(t, [32.0, 0.4]), 'accent', 218)}{m('=', 335, 130, eq * prog(t, [32.2, 0.4]), 'ink', 318)}{m('\\lambda', 328, 150, eq * prog(t, [32.4, 0.4]), 'ink', 430)}{m('v', 340, 150, eq * prog(t, [32.6, 0.4]), 'accent', 512)}
    <T y={500} op={eq * prog(t, [33.7, 0.4])} color={C.ink}>The matrix acting on the arrow</T><T y={640} op={eq * prog(t, [35.5, 0.4])} color={C.ink}>only stretches it, by λ.</T>
    <T y={90} op={find}>Take λ off the diagonal</T>
    {find > 0 && (t < 41.9 ? m('\\begin{bmatrix}1.5-\\lambda&1\\\\0.5&1-\\lambda\\end{bmatrix}', 260, 68, find * prog(t, [39.9, 0.5])) : m(`\\begin{bmatrix}${f2(1.5 - l)}&1\\\\0.5&${f2(1 - l)}\\end{bmatrix}`, 260, 68, find))}
    {m(`\\lambda=${f2(l)}`, 430, 92, find * prog(t, [41.4, 0.4]))}
    {m('\\det(A-\\lambda I)=0', 170, 66, dt)}{m('\\lambda^2-2.5\\lambda+1=0', 300, 56, dt * prog(t, [54.2, 0.5]), 'ink2')}{m('\\lambda=\\tfrac{1}{2}', 440, 76, dt * prog(t, [56.0, 0.4]), 'v2')}{m('\\lambda=2', 440, 76, dt * prog(t, [56.3, 0.4]), 'accent', 390)}
    {graph > 0 && <><Svg opacity={graph}>
      <path d={`M${gx(0)} ${gy(1.25)}V${gy(-0.85)}M${gx(0)} ${gy(0)}H${gx(2.6)}`} stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={curve} stroke={C.area} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {t > 46.4 && <circle cx={gx(0.5)} cy={gy(0)} r={16 + 14 * thereAndBack((t - 46.4) / 0.8)} fill={C.two} />}{t > 51.1 && <circle cx={gx(2)} cy={gy(0)} r={16 + 14 * thereAndBack((t - 51.1) / 0.8)} fill={C.one} />}
      <circle cx={gx(l)} cy={gy(area)} r={13} fill={C.ink} />
    </Svg>
      <div style={{ position: 'absolute', left: 170, top: 565, opacity: graph, font: `700 42px/1 ${FONT}`, fontVariantNumeric: 'lining-nums', color: C.ink }}>area of the square</div>
      <div style={{ position: 'absolute', left: gx(0.5) - 20, top: gy(0) + 26, opacity: graph * prog(t, [46.4, 0.4]), font: `700 44px/1 ${FONT}`, fontVariantNumeric: 'lining-nums', color: C.two }}>½</div><div style={{ position: 'absolute', left: gx(2) - 4, top: gy(0) + 26, opacity: graph * prog(t, [51.1, 0.4]), font: `700 44px/1 ${FONT}`, fontVariantNumeric: 'lining-nums', color: C.one }}>2</div>
      <div style={{ position: 'absolute', left: gx(2.6) + 8, top: gy(0) - 30, opacity: graph, font: `700 44px/1 ${FONT}`, fontVariantNumeric: 'lining-nums', color: C.ink }}>λ</div></>}
    <H y={130} op={rep}>Again and again</H>{rep > 0 && m(Math.round(stepsDone(t)) < 2 ? 'Av' : `A^{${Math.round(stepsDone(t))}}v`, 460, 150, rep * prog(t, [59.6, 0.4]))}<T y={620} op={rep * prog(t, [62.3, 0.4])}>Almost every arrow ends on one line: the biggest λ wins.</T><T y={960} op={rep * 0.9}><span style={{ fontSize: 36 }}>Arrows drawn the same length</span></T>
    <H y={130} op={br}>Bridges have them too</H><T y={440} op={br * prog(t, [68.4, 0.4])} color={C.ink}>Sway shape = eigenvector</T><T y={580} op={br * prog(t, [70.0, 0.4])} color={C.ink}>How fast = from its eigenvalue</T>
    <H y={130} op={end} color={C.one}>Eigenvector</H><T y={250} op={end * prog(t, [74.0, 0.4])} color={C.ink}>a direction the matrix cannot turn</T><H y={520} op={end * prog(t, [76.2, 0.4])}>Eigenvalue</H><T y={640} op={end * prog(t, [77.2, 0.4])} color={C.ink}>how much it stretches</T>
  </>;
}

export const MathsBoard: React.FC<{ voice?: boolean }> = ({ voice = true }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const plane = 1 - show(t, 65.6, 72.7);
  const one = act(t);
  return (
    <VideoProvider ground="paper" colors={{ ink: C.ink, ink2: C.soft, accentText: C.one }}>
      <Finished finish={{ paper: 0.1, grain: 0.02, vignette: 0.12, light: { x: 0.35, y: 0.1, color: '#fffdf2', op: 0.14 } }}>
        <AbsoluteFill style={{ background: C.desk, fontVariantNumeric: 'lining-nums' }}>
          <Svg><Sheet t={t} /></Svg>
          <Svg opacity={plane}><Turn t={t} /><Vectors t={t} /><Before v={E1} color={C.one} op={one * Math.max(show(t, 16, 24.6), show(t, 33.8, 38.4))} /><Before v={E2} color={C.two} op={one * show(t, 26, 30.8)} /></Svg>
          <Label x={1660} y={300} op={show(t, 13.2, 14.4)}>new line</Label>
          <Label x={1420} y={385} color={C.one} op={show(t, 20.8, 24.2) * one}>×2</Label>
          <Label x={1440} y={505} color={C.two} op={show(t, 26.6, 30.4) * one}>×½</Label>
          <Label x={1280} y={930} op={show(t, 46.5, 49.3)}>area 0, and the blue arrow is gone</Label><Label x={1280} y={930} op={show(t, 51.2, 53.3)}>area 0 again, and the red arrow is gone</Label>
          <Label x={1280} y={930} color={C.soft} op={show(t, 49.7, 51.0, 0.25)}>flipped over</Label>
          <Bridge t={t} />
          <AbsoluteFill style={{ width: PAGE_W, background: C.page, boxShadow: '6px 0 0 rgba(23,33,58,.14)' }}><div style={{ position: 'absolute', left: 78, top: 0, bottom: 0, width: 4, background: C.margin, opacity: 0.7 }} /></AbsoluteFill>
          <Page t={t} />
        </AbsoluteFill>
      </Finished>
      {voice && <Audio src={staticFile('showcase/maths-board/voice.mp3')} />}
    </VideoProvider>
  );
};
