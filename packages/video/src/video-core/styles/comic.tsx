// Comic Explainer: ink-and-paper panels on a dark printed page, hard outlines, halftone shading, hand lettering and
// one red. The presenter (rich/character.tsx) acts inside the panels: it asks, reacts and points, so a scene tells a
// small story instead of showing a word. Objects are inked props with halftone shade, not flat shapes. The camera
// reads a page like an eye does: it settles on each panel as that step is said.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { VideoProvider } from '../context.tsx';
import { Character } from '../rich/character.tsx';
import type { Expression, PoseName } from '../rich/poses.ts';
import { fitTitle, type Look, type Palette, type SceneProps, W, H, back, clamp, easeOut, inOut, lerp, ramp, rnd, useT, usePalette } from './shared.tsx';

const GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", "Inter", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace';
export const COMIC: Look = { id: 'comic', title: 'Comic Explainer', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#0b101c', ground2: '#1a2438', ink: '#15100c', paper: '#f3ead6', accent: '#d4553f', dim: '#e2d3b0' }, feel: { ease: 'overshoot', maxSpeed: 0.25 } };
const NAVY = '#2b3b5e', SKY = '#cfdbe6', WARM = '#f6c66b';
/** The presenter's colours on an inked page: warm skin, a navy jumper, ink lines. */
const INKED = { skin: '#e9b98f', body: '#2b3b5e', pants: '#1a2438', hair: '#15100c', line: '#15100c', shoe: '#15100c', coat: '#fffaf0' };

// ---------------------------------------------------------------- page, panels, lettering

/** Halftone patterns every panel can use: ink dots for shade, red dots, navy dots for the page. */
const Dots: React.FC<{ p: Palette }> = ({ p }) => (
  <svg width={0} height={0} style={{ position: 'absolute' }}>
    <defs>
      <pattern id="cx-ink" width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={6} cy={6} r={2.6} fill={p.ink} /></pattern>
      <pattern id="cx-red" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={5} cy={5} r={2.4} fill="#8e2f20" /></pattern>
      <pattern id="cx-sky" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={7} cy={7} r={3} fill="#9fb4c8" /></pattern>
      <pattern id="cx-page" width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={8} cy={8} r={2.6} fill={p.ground2} /></pattern>
    </defs>
  </svg>
);

/** The printed page and the reading camera: (cx, cy) is the page point at the centre of the frame. */
const Page: React.FC<{ p: Palette; cx?: number; cy?: number; zoom?: number; children?: React.ReactNode }> = ({ p, cx = W / 2, cy = H / 2, zoom = 1, children }) => (
  <VideoProvider ground="paper" lang="en">
    <AbsoluteFill style={{ background: p.ground, overflow: 'hidden' }}>
      <Dots p={p} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><rect width={W} height={H} fill="url(#cx-page)" opacity={0.7} /></svg>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) scale(${zoom}) translate(${-cx}px, ${-cy}px)` }}>{children}</div>
    </AbsoluteFill>
  </VideoProvider>
);

/** One panel: thick ink border, paper outline, hard shadow. `art` is SVG in panel units; `cast` is HTML (the presenter). */
const Panel: React.FC<{ x: number; y: number; w: number; h: number; on: number; t: number; p: Palette; bg?: string; tilt?: number; art?: React.ReactNode; cast?: React.ReactNode; over?: React.ReactNode }> =
  ({ x, y, w, h, on, t, p, bg, tilt = 0, art, cast, over }) => {
    const u = back((t - on) / 0.4);
    if (t < on) return null;
    return (
      <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${tilt}deg) scale(${0.86 + 0.14 * u})`, opacity: clamp((t - on) / 0.15) }}>
        <div style={{ position: 'absolute', left: 18, top: 18, width: w, height: h, background: '#03050a' }} />
        <div style={{ position: 'absolute', inset: 0, background: bg ?? p.paper, border: `9px solid ${p.ink}`, outline: `4px solid ${p.dim}`, overflow: 'hidden', boxSizing: 'border-box' }}>
          <svg width={w - 18} height={h - 18} style={{ position: 'absolute', left: 0, top: 0 }}>{art}</svg>
          {cast}
          <svg width={w - 18} height={h - 18} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>{over}</svg>
        </div>
      </div>
    );
  };

/** Heavy lettering: ink outline and an offset shadow, scaled in with a pop. */
const Letter: React.FC<{ x: number; y: number; text: string; size: number; u: number; fill: string; ink: string; rot?: number }> = ({ x, y, text, size, u, fill, ink, rot = 0 }) => u <= 0 ? null : (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${back(u)})`} opacity={clamp(u * 4)}>
    {[[size * 0.06, size * 0.07, ink, ink], [0, 0, fill, ink]].map(([dx, dy, f, s], i) => (
      <text key={i} x={dx} y={dy} textAnchor="middle" dominantBaseline="central" fontFamily={GROT} fontWeight={700} fontSize={size} letterSpacing={-size * 0.01}
        fill={f as string} stroke={s as string} strokeWidth={size * 0.13} strokeLinejoin="round" paintOrder="stroke">{text}</text>
    ))}
  </g>
);

/** The narrator's box, top-left of a panel, typed on as it is said. */
const Caption: React.FC<{ x: number; y: number; text: string; u: number; p: Palette; size?: number; max?: number }> = ({ x, y, text, u, p, size = 40, max = 620 }) => {
  if (u <= 0) return null;
  const lines = wrap(text, Math.floor((max - 44) / (size * 0.7)));
  const w = Math.min(max, Math.max(...lines.map((l) => l.length)) * size * 0.7 + 44), h = lines.length * size * 1.15 + 30;
  const shown = Math.floor(clamp(u * 1.4) * text.length);
  let used = 0;
  return (
    <g transform={`translate(${x} ${y})`} opacity={clamp(u * 5)}>
      <rect x={8} y={8} width={w} height={h} fill={p.ink} />
      <rect width={w} height={h} fill={WARM} stroke={p.ink} strokeWidth={6} />
      {lines.map((l, i) => { const s = l.slice(0, Math.max(0, shown - used)); used += l.length + 1; return <text key={i} x={22} y={15 + size * (0.9 + i * 1.15)} fontFamily={GROT} fontWeight={700} fontSize={size} fill={p.ink}>{s.toUpperCase()}</text>; })}
    </g>
  );
};
const wrap = (s: string, n: number) => s.split(' ').reduce<string[]>((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);

/** A speech balloon with a tail toward (tx, ty), panel units. */
const Balloon: React.FC<{ x: number; y: number; text: string; tx: number; ty: number; u: number; p: Palette; size?: number }> = ({ x, y, text, tx, ty, u, p, size = 42 }) => {
  if (u <= 0) return null;
  const lines = wrap(text.toUpperCase(), 14), w = Math.max(...lines.map((l) => l.length)) * size * 0.7 + 70, h = lines.length * size * 1.12 + 50;
  const bx = x - w / 2, by = y - h / 2, ex = x + (tx - x) * 0.35, ey = y + h / 2 - 6;
  return (
    <g transform={`translate(${x} ${y}) scale(${back(u)}) translate(${-x} ${-y})`} opacity={clamp(u * 5)}>
      <path d={`M ${ex - 26} ${ey} L ${tx} ${ty} L ${ex + 26} ${ey} Z`} fill="#fffaf0" stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
      <ellipse cx={x} cy={y} rx={w / 2 + 6} ry={h / 2 + 6} fill="#fffaf0" stroke={p.ink} strokeWidth={7} />
      <path d={`M ${ex - 20} ${ey - 4} L ${ex + 20} ${ey - 4}`} stroke="#fffaf0" strokeWidth={12} />
      {lines.map((l, i) => <text key={i} x={x} y={by + 25 + size * (0.95 + i * 1.12)} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={size} fill={p.ink}>{l}</text>)}
      <rect x={bx} y={by} width={0} height={0} />
    </g>
  );
};

/** A jagged burst behind a sound word. */
const Burst: React.FC<{ x: number; y: number; rx: number; ry: number; u: number; fill: string; ink: string; seed?: number }> = ({ x, y, rx, ry, u, fill, ink, seed = 1 }) => {
  if (u <= 0) return null;
  const n = 16, pts = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.7 + 0.12 * rnd(seed + i) : 0.95 + 0.15 * rnd(seed + i); return `${(Math.cos(a) * rx * k).toFixed(1)},${(Math.sin(a) * ry * k).toFixed(1)}`; }).join(' ');
  return <g transform={`translate(${x} ${y}) scale(${back(u)}) rotate(${-4 + 8 * rnd(seed)})`}><polygon points={pts} transform="translate(10 12)" fill={ink} /><polygon points={pts} fill={fill} stroke={ink} strokeWidth={8} strokeLinejoin="round" /></g>;
};

/** Focus lines from a point, for the moment that lands. */
const Rays: React.FC<{ cx: number; cy: number; r0: number; r1: number; u: number; ink: string; seed?: number }> = ({ cx, cy, r0, r1, u, ink, seed = 3 }) => (
  <g opacity={clamp(u) * 0.85}>{Array.from({ length: 70 }, (_, i) => { const a = (i / 70) * Math.PI * 2 + rnd(seed + i) * 0.05, w = 3 + rnd(seed + i * 3) * 9, r = r0 + rnd(seed + i * 7) * 60;
    return <path key={i} d={`M ${cx + Math.cos(a - 0.012) * r} ${cy + Math.sin(a - 0.012) * r} L ${cx + Math.cos(a) * r1} ${cy + Math.sin(a) * r1} L ${cx + Math.cos(a + 0.012) * r} ${cy + Math.sin(a + 0.012) * r} Z`} fill={ink} strokeWidth={w} />; })}</g>
);

// ---------------------------------------------------------------- props: inked objects with halftone shade

/** An inked object (centre x, y; s = scale, about 300 px tall at 1): phone, battery, bulb, led, chip, server. `glow` 0-1 lights it. */
const Prop: React.FC<{ kind: string; x: number; y: number; s?: number; glow?: number; p: Palette; heat?: number }> = ({ kind, x, y, s = 1, glow = 0, p, heat = 0 }) => {
  const L = { stroke: p.ink, strokeWidth: 7, strokeLinejoin: 'round' as const };
  const shade = (d: string) => <path d={d} fill="url(#cx-ink)" opacity={0.55} />;
  const body: Record<string, React.ReactNode> = {
    phone: <>
      <rect x={-95} y={-170} width={190} height={340} rx={30} fill={NAVY} {...L} />
      <rect x={-78} y={-140} width={156} height={270} rx={10} fill={glow > 0 ? '#e9f2fb' : '#16213a'} {...L} strokeWidth={5} />
      {glow > 0 && <g opacity={glow}><rect x={-60} y={-110} width={120} height={18} rx={6} fill="#9fb4c8" /><rect x={-60} y={-80} width={86} height={14} rx={6} fill="#c9d6e2" /><rect x={-60} y={40} width={120} height={60} rx={10} fill={p.accent} opacity={0.85} /></g>}
      {shade('M 40 -170 L 95 -170 L 95 170 L 60 170 Z')}
      <circle cx={0} cy={150} r={9} fill={p.paper} {...L} strokeWidth={4} />
      <path d="M -60 -160 L -20 -160" stroke={p.paper} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
    </>,
    battery: <>
      <rect x={-80} y={-150} width={160} height={300} rx={18} fill={p.paper} {...L} />
      <rect x={-30} y={-178} width={60} height={30} rx={6} fill={p.dim} {...L} />
      <rect x={-62} y={150 - 22 - 236 * clamp(glow)} width={124} height={236 * clamp(glow)} rx={8} fill={p.accent} />
      {shade('M 30 -150 L 80 -150 L 80 150 L 40 150 Z')}
      <path d="M 12 -60 L -22 10 L 6 10 L -10 70 L 30 -10 L 2 -10 Z" fill={WARM} {...L} strokeWidth={5} />
    </>,
    bulb: <>
      {glow > 0 && <circle cx={0} cy={-60} r={190} fill={WARM} opacity={0.35 * glow} />}
      <path d="M -95 -60 A 95 95 0 1 1 95 -60 C 95 0 55 25 50 80 L -50 80 C -55 25 -95 0 -95 -60 Z" fill={glow > 0 ? '#fff2c4' : p.paper} {...L} />
      <path d="M -30 75 L -20 -40 Q 0 -70 20 -40 L 30 75" fill="none" stroke={p.ink} strokeWidth={5} />
      {shade('M 40 -120 A 95 95 0 0 1 95 -60 C 95 0 60 25 52 80 L 30 80 C 40 20 70 -10 60 -70 Z')}
      {[0, 1, 2].map((i) => <rect key={i} x={-52} y={84 + i * 26} width={104} height={24} rx={6} fill={p.dim} {...L} strokeWidth={5} />)}
      <path d="M -30 165 L 30 165 L 14 185 L -14 185 Z" fill={p.ink} />
    </>,
    led: <>
      {glow > 0 && <circle cx={0} cy={-50} r={170} fill="#e3f0ff" opacity={0.5 * glow} />}
      <path d="M -70 20 L -70 -70 A 70 70 0 0 1 70 -70 L 70 20 Z" fill={glow > 0 ? '#eef6ff' : p.paper} {...L} />
      <rect x={-90} y={20} width={180} height={34} rx={6} fill={p.dim} {...L} />
      <path d="M -40 54 L -40 190 M 40 54 L 40 160" stroke={p.ink} strokeWidth={10} strokeLinecap="round" />
      {shade('M 30 -125 A 70 70 0 0 1 70 -70 L 70 20 L 40 20 Z')}
      <path d="M -20 -30 L 20 -30 L 0 -60 Z" fill={p.accent} {...L} strokeWidth={4} />
    </>,
    chip: <>
      {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={-118} y={-96 + i * 30} width={26} height={12} fill={p.dim} {...L} strokeWidth={4} /><rect x={92} y={-96 + i * 30} width={26} height={12} fill={p.dim} {...L} strokeWidth={4} /></g>)}
      <rect x={-95} y={-120} width={190} height={240} rx={14} fill={NAVY} {...L} />
      <rect x={-55} y={-70} width={110} height={110} fill={glow > 0 ? p.accent : '#3c4d72'} {...L} strokeWidth={5} />
      {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M ${-55 + 22 * (i + 1)} -70 L ${-55 + 22 * (i + 1)} 40 M -55 ${-70 + 22 * (i + 1)} L 55 ${-70 + 22 * (i + 1)}`} stroke={p.ink} strokeWidth={2} opacity={0.5} />)}
      {shade('M 40 -120 L 95 -120 L 95 120 L 60 120 Z')}
      <circle cx={-70} cy={95} r={8} fill={p.paper} />
    </>,
    server: <>
      {[0, 1, 2].map((i) => <g key={i}><rect x={-120} y={-150 + i * 100} width={240} height={86} rx={8} fill={NAVY} {...L} />
        {[0, 1, 2, 3].map((j) => <rect key={j} x={-96 + j * 34} y={-128 + i * 100} width={22} height={42} rx={3} fill="#3c4d72" stroke={p.ink} strokeWidth={3} />)}
        <circle cx={80} cy={-107 + i * 100} r={10} fill={glow > 0 && (i + Math.floor(glow * 9)) % 2 ? '#7fe08a' : p.dim} stroke={p.ink} strokeWidth={4} /></g>)}
      {shade('M 70 -150 L 120 -150 L 120 136 L 90 136 Z')}
    </>,
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={200} rx={150} ry={22} fill={p.ink} opacity={0.22} />
      {heat > 0 && Array.from({ length: 3 }, (_, i) => <path key={i} d={`M ${-60 + i * 60} -200 q 18 -30 0 -60 q -18 -30 0 -60`} fill="none" stroke={p.accent} strokeWidth={8} strokeLinecap="round" opacity={heat * (0.6 + 0.4 * Math.sin(i))} />)}
      {body[kind] ?? body.chip}
    </g>
  );
};

/** The presenter inside a panel: box in panel px. */
const Actor: React.FC<{ x: number; y: number; h: number; pose: PoseName; expression?: Expression; facing?: 'left' | 'right'; outfit?: 'casual' | 'lab' }> = ({ x, y, h, pose, expression, facing = 'right', outfit = 'casual' }) => (
  <Character pose={pose} expression={expression} facing={facing} outfit={outfit} badge={false} at={-5000} ink tint={INKED} box={{ x: x - h * 0.25, y, w: h * 0.5, h }} />
);

/** A sky-and-floor backdrop for a panel, so no panel is an empty field. */
const Room: React.FC<{ w: number; h: number; p: Palette; floor?: number; tone?: string; window?: number; shelf?: number; socket?: number }> = ({ w, h, p, floor = 0.78, tone = SKY, window: win, shelf, socket }) => {
  const fy = h * floor, L = { stroke: p.ink, strokeWidth: 6, strokeLinejoin: 'round' as const };
  return (
    <>
      <rect width={w} height={h} fill={tone} />
      <rect width={w} height={fy} fill="url(#cx-sky)" opacity={0.4} />
      {/* skirting board and floorboards */}
      <rect y={fy - 22} width={w} height={22} fill={p.paper} {...L} strokeWidth={4} />
      <rect y={fy} width={w} height={h - fy} fill={p.dim} />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M ${(i + 0.5) * w / 6 - 60} ${h} L ${(i + 0.5) * w / 6 - 10} ${fy}`} stroke={p.ink} strokeWidth={3} opacity={0.35} />)}
      <rect y={fy} width={w} height={h - fy} fill="url(#cx-ink)" opacity={0.16} />
      <path d={`M 0 ${fy} L ${w} ${fy}`} stroke={p.ink} strokeWidth={6} />
      {win !== undefined && <g transform={`translate(${win} ${h * 0.12})`}>
        <rect x={10} y={10} width={200} height={230} fill={p.ink} />
        <rect width={200} height={230} fill="#9fc7e6" {...L} />
        <rect width={200} height={230} fill="url(#cx-sky)" opacity={0.5} />
        <path d="M 30 70 q 20 -26 46 -8 q 20 -20 40 4 q 22 2 14 22 l -96 0 q -16 -6 -4 -18 Z" fill="#fffaf0" stroke={p.ink} strokeWidth={4} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={14 + i * 46} y={150 - (i % 2) * 40} width={34} height={80 + (i % 2) * 40} fill="#5d7396" stroke={p.ink} strokeWidth={3} />)}
        <path d="M 100 0 L 100 230 M 0 115 L 200 115" stroke={p.ink} strokeWidth={8} />
        <rect x={-14} y={226} width={228} height={18} fill={p.paper} {...L} strokeWidth={4} />
      </g>}
      {shelf !== undefined && <g transform={`translate(${shelf} ${h * 0.2})`}>
        <rect y={60} width={190} height={16} fill="#a8774f" {...L} strokeWidth={4} />
        {[[8, 18, '#d4553f'], [30, 12, '#2b3b5e'], [46, 22, '#f6c66b'], [72, 14, '#3c4d72']].map(([x, wd, c], i) => <rect key={i} x={x as number} y={i % 2 ? 6 : 0} width={wd as number} height={i % 2 ? 54 : 60} fill={c as string} stroke={p.ink} strokeWidth={3} />)}
        <path d="M 120 60 q 10 -40 30 -40 q 20 0 26 40 Z" fill="#7fb07a" stroke={p.ink} strokeWidth={3} />
      </g>}
      {socket !== undefined && <g transform={`translate(${socket} ${fy - 120})`}>
        <rect x={-34} y={-44} width={68} height={88} rx={8} fill="#fffaf0" {...L} strokeWidth={5} />
        <circle cx={-12} cy={-6} r={6} fill={p.ink} /><circle cx={12} cy={-6} r={6} fill={p.ink} /><rect x={-4} y={14} width={8} height={14} fill={p.ink} />
      </g>}
    </>
  );
};

/** A charging cable from a wall socket to a phone, with current running along it while `flow` > 0. */
const Cable: React.FC<{ from: [number, number]; to: [number, number]; t: number; flow: number; p: Palette }> = ({ from, to, t, flow, p }) => {
  const mx = (from[0] + to[0]) / 2, my = Math.max(from[1], to[1]) + 80, d = `M ${from[0]} ${from[1]} Q ${mx} ${my} ${to[0]} ${to[1]}`;
  return (
    <g>
      <path d={d} fill="none" stroke={p.ink} strokeWidth={14} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#fffaf0" strokeWidth={6} strokeLinecap="round" />
      {flow > 0 && <path d={d} fill="none" stroke={WARM} strokeWidth={8} strokeLinecap="round" strokeDasharray="10 26" strokeDashoffset={-t * 90} opacity={flow} />}
    </g>
  );
};

/** The phone opened up: its battery inside fills as power runs in, the cell warms. */
const PhoneXray: React.FC<{ x: number; y: number; s: number; fill: number; heat: number; t: number; p: Palette }> = ({ x, y, s, fill, heat, t, p }) => {
  const L = { stroke: p.ink, strokeWidth: 7, strokeLinejoin: 'round' as const };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={205} rx={150} ry={20} fill="#000" opacity={0.3} />
      <rect x={-110} y={-190} width={220} height={380} rx={34} fill={NAVY} {...L} />
      <rect x={-92} y={-170} width={184} height={340} rx={20} fill="#1a2438" stroke="#8fa3c4" strokeWidth={3} strokeDasharray="10 8" />
      {/* board strip with chips across the top */}
      <rect x={-80} y={-158} width={160} height={70} rx={6} fill="#2f6b4f" {...L} strokeWidth={4} />
      {[[-62, -146, 36, 26], [-16, -150, 50, 38], [44, -140, 24, 20]].map(([a, b, c, d], i) => <rect key={i} x={a} y={b} width={c} height={d} fill="#15100c" stroke="#8fa3c4" strokeWidth={2} />)}
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-74 + i * 28} -96 l 0 -8`} stroke={WARM} strokeWidth={3} />)}
      {/* the battery cell */}
      <rect x={-72} y={-70} width={144} height={220} rx={12} fill="#e2d3b0" {...L} strokeWidth={5} />
      <rect x={-60} y={138 - 196 * clamp(fill)} width={120} height={196 * clamp(fill)} rx={6} fill={heat > 0.4 ? p.accent : '#7fbf6a'} />
      <rect x={-60} y={-58} width={120} height={196} rx={6} fill="url(#cx-ink)" opacity={0.15} />
      <path d="M 10 -30 L -22 40 L 4 40 L -12 104 L 30 20 L 2 20 Z" fill={WARM} {...L} strokeWidth={4} />
      <text x={0} y={-82} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={26} fill="#fffaf0">{Math.round(clamp(fill) * 100)}%</text>
      {/* port and incoming charge */}
      <rect x={-26} y={176} width={52} height={14} rx={5} fill="#8fa3c4" stroke={p.ink} strokeWidth={4} />
      {heat > 0 && Array.from({ length: 4 }, (_, i) => <path key={i} d={`M ${-90 + i * 60} ${-215 - ((t * 60 + i * 20) % 40)} q 14 -22 0 -44 q -14 -22 0 -44`} fill="none" stroke={p.accent} strokeWidth={8} strokeLinecap="round" opacity={heat * 0.8} />)}
    </g>
  );
};

// ---------------------------------------------------------------- scenes

/** Three panels read left to right: the question, the thing, the answer. The camera settles on each as it is said. */
const ReadingRow: React.FC<SceneProps> = ({ palette, at = 0, title = 'HOT!', sub = 'Why does it get warm?', label = 'phone', items = ['You plug in your phone', 'Power rushes into the cell', 'Some of it turns to heat'] }) => {
  const t = useT(at), p = usePalette(COMIC, palette);
  // a real page: one tall panel on the left, two wide panels stacked on the right (the last one tilted)
  const P = [{ x: 90, y: 110, w: 640, h: 860 }, { x: 780, y: 110, w: 1060, h: 410 }, { x: 790, y: 560, w: 1040, h: 410 }];
  const beats = [0.2, 1.9, 3.5];
  const k = t < beats[1] - 0.3 ? 0 : t < beats[2] - 0.3 ? 1 : 2;
  const prev = Math.max(0, k - 1), u = inOut((t - (beats[k] - 0.3)) / 0.6);
  const fit = (i: number) => Math.min(1.5, (W - 160) / P[i].w, (H - 120) / P[i].h);
  const cxOf = (i: number) => P[i].x + P[i].w / 2, cyOf = (i: number) => P[i].y + P[i].h / 2;
  const cx = k === 0 ? cxOf(0) : lerp(cxOf(prev), cxOf(k), u), cy = k === 0 ? cyOf(0) : lerp(cyOf(prev), cyOf(k), u), zoom = k === 0 ? fit(0) : lerp(fit(prev), fit(k), u);
  const end = clamp((t - 4.6) / 0.6);
  const [a, b2, c] = P;
  return (
    <Page p={p} cx={lerp(cx, W / 2, inOut(end))} cy={lerp(cy, H / 2, inOut(end))} zoom={lerp(zoom, 1, inOut(end))}>
      <Panel x={a.x} y={a.y} w={a.w} h={a.h} on={beats[0] - 0.2} t={t} p={p}
        art={<Room w={a.w} h={a.h} p={p} window={330} socket={500} />}
        cast={<Actor x={a.w * 0.3} y={a.h * 0.32} h={a.h * 0.56} pose="think" expression="curious" />}
        over={<>
          <Cable from={[500, a.h * 0.78 - 106]} to={[a.w * 0.74, a.h * 0.7 + 92]} t={t} flow={clamp((t - beats[0] - 0.5) / 0.4)} p={p} />
          <Prop kind={label} x={a.w * 0.74} y={a.h * 0.7} s={0.48} p={p} glow={clamp((t - beats[0] - 0.6) / 0.3)} />
          <Letter x={a.w * 0.62} y={a.h * 0.55} text="ZZT" size={46} u={(t - beats[0] - 0.7) / 0.25} fill={WARM} ink={p.ink} rot={-12} />
          <Caption x={18} y={18} text={items[0]} u={(t - beats[0]) / 1.2} p={p} size={38} max={560} />
          <Balloon x={a.w * 0.5} y={a.h * 0.27} text={sub} tx={a.w * 0.36} ty={a.h * 0.35} u={(t - beats[0] - 0.7) / 0.35} p={p} size={38} />
        </>} />
      <Panel x={b2.x} y={b2.y} w={b2.w} h={b2.h} on={beats[1] - 0.25} t={t} p={p}
        art={<><rect width={b2.w} height={b2.h} fill="#1c2742" /><rect width={b2.w} height={b2.h} fill="url(#cx-page)" opacity={0.6} />
          <Rays cx={b2.w * 0.62} cy={b2.h * 0.52} r0={200} r1={900} u={(t - beats[1]) / 0.4} ink="#3c4d72" /></>}
        over={<>
          {label === 'phone'
            ? <PhoneXray x={b2.w * 0.62} y={b2.h * 0.56} s={0.62} fill={0.15 + 0.75 * clamp((t - beats[1] - 0.2) / 1.4)} heat={clamp((t - beats[1] - 0.9) / 0.5)} t={t} p={p} />
            : <Prop kind={label} x={b2.w * 0.62} y={b2.h * 0.52} s={0.7} p={p} glow={clamp((t - beats[1] - 0.3) / 0.6)} heat={clamp((t - beats[1] - 1) / 0.5) * 0.6} />}
          {[0, 1, 2].map((i) => { const v = ((t - beats[1]) * 1.3 + i / 3) % 1; return t > beats[1] + 0.2 && <path key={i} d={`M ${b2.w * 0.62 - 210} ${b2.h * 0.75 - v * 120} l 18 -26 l 18 26`} fill="none" stroke={WARM} strokeWidth={10} strokeLinecap="round" opacity={1 - v} />; })}
          {[0, 1, 2].map((i) => { const v = ((t - beats[1]) * 1.3 + i / 3 + 0.5) % 1; return t > beats[1] + 0.2 && <path key={`r${i}`} d={`M ${b2.w * 0.62 + 175} ${b2.h * 0.75 - v * 120} l 18 -26 l 18 26`} fill="none" stroke={WARM} strokeWidth={10} strokeLinecap="round" opacity={1 - v} />; })}
          <Caption x={18} y={18} text={items[1]} u={(t - beats[1]) / 1.2} p={p} size={38} max={460} />
        </>} />
      <Panel x={c.x} y={c.y} w={c.w} h={c.h} on={beats[2] - 0.25} t={t} p={p} tilt={-1.2}
        art={<><Room w={c.w} h={c.h} p={p} tone="#f2c9a8" shelf={700} floor={0.82} /><Rays cx={c.w * 0.3} cy={c.h * 0.5} r0={160} r1={900} u={(t - beats[2] - 0.2) / 0.3} ink={p.accent} /></>}
        cast={<Actor x={c.w * 0.62} y={c.h * 0.12} h={c.h * 0.78} pose="wow" expression="surprised" facing="left" />}
        over={<>
          <Prop kind={label} x={c.w * 0.82} y={c.h * 0.66} s={0.44} p={p} glow={1} heat={1} />
          <Caption x={18} y={18} text={items[2]} u={(t - beats[2]) / 1.2} p={p} size={38} max={460} />
          <Burst x={c.w * 0.3} y={c.h * 0.6} rx={220} ry={92} u={(t - beats[2] - 0.5) / 0.3} fill={p.accent} ink={p.ink} seed={7} />
          <Letter x={c.w * 0.3} y={c.h * 0.6} text={title} size={92} u={(t - beats[2] - 0.55) / 0.3} fill="#fffaf0" ink={p.ink} rot={-5} />
        </>} />
    </Page>
  );
};

/** One splash panel: the presenter points, the key word lands in a burst with focus lines. */
const BigWord: React.FC<SceneProps> = ({ palette, at = 0, title = '1 BILLION', sub = 'switches in one chip', label = 'chip' }) => {
  const t = useT(at), p = usePalette(COMIC, palette);
  const land = 1.1;
  const zoom = 1.06 + 0.05 * inOut(t / 4.5) + 0.06 * Math.exp(-Math.max(0, t - land) * 6) * (t > land ? 1 : 0);
  return (
    <Page p={p} zoom={zoom} cx={W / 2 + 20} cy={H / 2}>
      <Panel x={70} y={60} w={1780} h={960} on={-1} t={t} p={p}
        art={<><Room w={1780} h={960} p={p} floor={0.82} tone="#f6e3c4" window={1500} shelf={60} /><Rays cx={1150} cy={390} r0={260} r1={1300} u={(t - land) / 0.25} ink={p.ink} /></>}
        cast={<Actor x={330} y={250} h={640} pose="point" expression="grin" outfit="lab" />}
        over={<>
          <Prop kind={label} x={660} y={640} s={0.8} p={p} glow={clamp((t - land) / 0.3)} />
          <Burst x={1150} y={390} rx={560} ry={230} u={(t - land) / 0.3} fill={p.accent} ink={p.ink} seed={11} />
          {(() => { const ft = fitTitle(title, 150, 1100, { family: GROT, weight: 700 }, 0.62); return ft.lines.map((l, i) => <Letter key={i} x={1150} y={380 + (i - (ft.lines.length - 1) / 2) * ft.size * 1.02} text={l} size={ft.size} u={(t - land - 0.05 - i * 0.08) / 0.3} fill="#fffaf0" ink={p.ink} rot={-4} />); })()}
          <Caption x={1150 - 300} y={720} text={sub} u={(t - land - 0.6) / 1} p={p} size={44} max={640} />
        </>} />
    </Page>
  );
};

/** Two equal panels, the same framing, held still; the difference is lettered in red. */
const SideBySide: React.FC<SceneProps> = ({ palette, at = 0, title = '8x LESS POWER', items = ['OLD BULB|bulb|60 W', 'LED|led|8 W'] }) => {
  const t = useT(at), p = usePalette(COMIC, palette);
  const rows = items.slice(0, 2).map((s) => { const [name, kind, value] = s.split('|'); return { name, kind, value }; });
  return (
    <Page p={p} zoom={1.02 + 0.02 * inOut(t / 4.5)}>
      {rows.map((r, i) => (
        <Panel key={i} x={110 + i * 870} y={130} w={830} h={720} on={0.1 + i * 0.5} t={t} p={p} tilt={i ? 0.6 : -0.6}
          art={<><Room w={830} h={720} p={p} floor={0.8} tone={i ? '#dbe8f3' : '#f3dcc0'} /></>}
          over={<>
            <Prop kind={r.kind} x={415} y={380} s={1.05} p={p} glow={clamp((t - 0.6 - i * 0.5) / 0.4)} heat={i ? 0 : clamp((t - 1 - i * 0.5) / 0.4)} />
            <rect x={0} y={0} width={812} height={86} fill={p.ink} />
            <text x={30} y={60} fontFamily={GROT} fontWeight={700} fontSize={48} fill="#fffaf0">{r.name}</text>
            <Letter x={640} y={620} text={r.value} size={88} u={(t - 0.9 - i * 0.5) / 0.3} fill={i ? '#fffaf0' : WARM} ink={p.ink} rot={-3} />
          </>} />
      ))}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <Burst x={W / 2} y={930} rx={420} ry={100} u={(t - 2.2) / 0.3} fill={p.accent} ink={p.ink} seed={5} />
        <Letter x={W / 2} y={928} text={title} size={84} u={(t - 2.25) / 0.3} fill="#fffaf0" ink={p.ink} rot={-2} />
      </svg>
    </Page>
  );
};

/** One held panel: each item inks in on its number with a tick, the presenter keeps count, the total lands last.
 * An item may name its prop: 'Charge|battery' (chip, battery, server, phone, bulb, led); otherwise props cycle from `label`. */
const InkCount: React.FC<SceneProps> = ({ palette, at = 0, title = '4 STEPS', items = ['Sense', 'Decide', 'Act', 'Check'], label = 'chip' }) => {
  const t = useT(at), p = usePalette(COMIC, palette);
  const list = items.slice(0, 6), gap = 0.55, start = 0.5, done = start + list.length * gap;
  const kinds = ['chip', 'battery', 'server', 'phone', 'bulb', 'led'];
  return (
    <Page p={p} zoom={1.03}>
      <Panel x={90} y={70} w={1740} h={940} on={-1} t={t} p={p}
        art={<><Room w={1740} h={940} p={p} floor={0.86} tone="#f3e6cf" shelf={1240} /></>}
        cast={<Actor x={1500} y={290} h={580} pose={t > done ? 'thumbsUp' : 'explain'} expression={t > done ? 'grin' : 'smile'} facing="left" />}
        over={<>
          {list.map((s, i) => {
            const [name, own] = s.split('|'), kind = own ?? kinds[(kinds.indexOf(label) + i) % kinds.length];
            const on = start + i * gap, u = (t - on) / 0.3, cx = list.length > 1 ? 200 + i * (920 / (list.length - 1)) : 660;
            return u > 0 && <g key={i}>
              <g transform={`translate(0 ${(1 - easeOut(clamp(u))) * -40})`} opacity={clamp(u * 3)}><Prop kind={kind} x={cx} y={420} s={0.86} p={p} glow={1} /></g>
              <circle cx={cx} cy={150} r={44} fill={p.accent} stroke={p.ink} strokeWidth={7} opacity={clamp(u * 3)} />
              <text x={cx} y={165} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={48} fill="#fffaf0" opacity={clamp(u * 3)}>{i + 1}</text>
              <text x={cx} y={655} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={48} fill={p.ink} opacity={clamp(u * 3)}>{name.toUpperCase()}</text>
            </g>;
          })}
          <Burst x={660} y={800} rx={300} ry={80} u={(t - done) / 0.3} fill={p.accent} ink={p.ink} seed={9} />
          <Letter x={660} y={798} text={title} size={76} u={(t - done - 0.05) / 0.3} fill="#fffaf0" ink={p.ink} rot={-3} />
        </>} />
    </Page>
  );
};

export const COMIC_LOOKS = [COMIC];
export const COMIC_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'comic/reading-row': ReadingRow,
  'comic/big-word': BigWord,
  'comic/side-by-side': SideBySide,
  'comic/ink-count': InkCount,
};
