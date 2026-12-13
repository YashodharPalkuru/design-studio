// Cast members for meaning-driven motion. Each actor draws itself from a flat set of numbers (props sampled from the
// tracks at this frame), in 1080-reference px inside one SVG. They own no timing: the grammar moves them.
//   padlock   body + shackle; closed, crack, split (halves fall apart), dashed (unproven), firm (holds: a ring),
//             click (snap), lift/mark (point). tone ink (the old lock) or accent (the new lock, lattice dots)
//   steps     a wall made of steps that can morph into a gentle ramp (height, ramp, len, rise; ground = ground line drawn 0..1)
//   dot       a small mover (the one trying to climb, a packet on a wire) with an optional hand note; q = orbit rings (quantum)
//   bar       a length that grows (a key, a share); n = number shown at its end
//   note      a hand-lettered note (the one label a moment needs, never a pill)
//   link      a ring that holds two actors together (draw 0..1)
//   wire      a line between two points (draw 0..1)
//   counter   a number that ticks (n), with a unit
//   window    a browser window outline;  server  a small server stack
//   photo     a real image on a white print card (media.src from the Media step's shots); crack tears it, split pulls the
//             two torn halves apart, lift/mark point at it
//   cutout    a real image cut out along its own shape with a white sticker edge; crack/split/point as photo
import React from 'react';
import { Img } from 'remotion';
import { useVideo } from '../context.tsx';
import { mediaSrc, useTreatment } from '../media/components.tsx';
import type { Treatment } from '../media/treatments.ts';
import { tremor, type Props } from './grammar.ts';

export type ActorKind = 'padlock' | 'steps' | 'dot' | 'bar' | 'note' | 'link' | 'wire' | 'counter' | 'window' | 'server' | 'photo' | 'cutout';
/** A real image for photo/cutout: path under public/ (or a URL), its box in 1080-reference px, and the look applied to it. */
export type CastMedia = { src: string; w: number; h: number; treatment?: Treatment; alt?: string; credit?: string; focus?: [number, number] };
export type CastMember = { kind: ActorKind; props: Props; text?: string; tone?: 'ink' | 'accent' | 'muted'; size?: number; unit?: string; between?: [string, string]; rotate?: number; z?: number;
  /** steps: geometry (x0 = left of the run, base = ground line y, w = run width, h = wall height, rampRise = ramp top height). */
  geo?: { x0: number; base: number; w: number; h: number; rampRise: number; n?: number };
  /** photo / cutout: the image. */
  media?: CastMedia };

type DrawArgs = { id: string; m: CastMember; p: Props; t: number; all: Record<string, Props> };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export function Actor(a: DrawArgs) {
  const { m, p, t } = a;
  if ((p.o ?? 0) <= 0.001) return null;
  const x = p.x + tremor(t, p.shake ?? 0), y = p.y + (p.dy ?? 0) - 16 * (p.lift ?? 0);
  const s = (p.s ?? 1) * (1 + 0.06 * (p.click ?? 0));
  const body = DRAW[m.kind](a);
  if (m.kind === 'steps' || m.kind === 'link' || m.kind === 'wire') return <g opacity={p.o}>{body}</g>;
  return <g opacity={p.o} transform={`translate(${x} ${y}) scale(${s}) rotate(${m.rotate ?? 0})`}>{body}</g>;
}

const useInk = (tone: CastMember['tone'] = 'ink') => { const v = useVideo(); return tone === 'accent' ? v.c.accent : tone === 'muted' ? v.c.lineStrong : v.c.ink; };

const DRAW: Record<ActorKind, (a: DrawArgs) => React.ReactNode> = {
  padlock: (a) => <Padlock {...a} />,
  steps: (a) => <Steps {...a} />,
  dot: (a) => <Dot {...a} />,
  bar: (a) => <Bar {...a} />,
  note: (a) => <Note {...a} />,
  link: (a) => <Link {...a} />,
  wire: (a) => <Wire {...a} />,
  counter: (a) => <Counter {...a} />,
  window: (a) => <Win {...a} />,
  server: (a) => <Server {...a} />,
  photo: (a) => <Picture {...a} />,
  cutout: (a) => <Picture {...a} />,
};

// A torn edge down the middle of a w x h box: seeded jitter so the same actor always tears the same way.
const tearPath = (w: number, h: number, seed: number) => {
  const n = 14; const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const r = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; const j = (r - Math.floor(r) - 0.5) * w * 0.09;
    pts.push(`${(i === 0 || i === n ? 0 : j).toFixed(1)} ${(-h / 2 + (h * i) / n).toFixed(1)}`);
  }
  return pts;
};
const seedOf = (id: string) => [...id].reduce((a, c) => a + c.charCodeAt(0), 0);

/**
 * A real image as an actor. photo = white print card with a soft shadow; cutout = the image's own shape with a white
 * sticker edge (alpha grown by an SVG filter, as Cutout in media/). The image is a Remotion <Img> inside a foreignObject
 * so the render waits for it to load. crack draws a torn line, split pulls the halves apart along it.
 */
function Picture({ id, m, p }: DrawArgs) {
  const v = useVideo(); const md = m.media!; const k = m.size ?? 1;
  const cut = m.kind === 'cutout';
  const W = md.w * k, H = md.h * k, pad = cut ? 0 : 14 * k;
  const crack = clamp(p.crack ?? 0), split = clamp(p.split ?? 0);
  const { filter, defs } = useTreatment(md.treatment ?? (cut ? 'none' : 'mono'));
  const uid = `pic${id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const tear = tearPath(W + 2 * pad, H + 2 * pad, seedOf(id));
  const edge = (side: -1 | 1) => `M ${side * (W + 2 * pad)} ${-H} L ${tear.map((q) => q).join(' L ')} L ${side * (W + 2 * pad)} ${H} Z`;
  const [fx, fy] = md.focus ?? [0.5, 0.5];
  const image = (
    <foreignObject x={-W / 2} y={-H / 2} width={W} height={H}>
      <Img src={mediaSrc(md.src)} alt={md.alt ?? ''} style={{ width: '100%', height: '100%', objectFit: cut ? 'contain' : 'cover', objectPosition: `${fx * 100}% ${fy * 100}%`, filter, display: 'block' }} />
    </foreignObject>
  );
  const card = (
    <g filter={cut ? `url(#${uid}s)` : `url(#${uid}d)`}>
      {!cut && <rect x={-W / 2 - pad} y={-H / 2 - pad} width={W + 2 * pad} height={H + 2 * pad} rx={4 * k} fill="#FFFFFF" />}
      {image}
    </g>
  );
  const half = (side: -1 | 1) => (
    <g transform={`translate(${side * split * 60 * k} ${split * split * 30 * k}) rotate(${side * split * 7})`}>
      <g clipPath={`url(#${uid}${side > 0 ? 'r' : 'l'})`}>{card}</g>
    </g>
  );
  const sw = 10 * k * (cut ? 0.8 : 0.6);
  return (
    <g>
      {defs}
      <defs>
        <filter id={`${uid}d`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx={0} dy={12 * k} stdDeviation={14 * k} floodColor="#000" floodOpacity={0.28} /></filter>
        <filter id={`${uid}s`} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius={(sw * 0.85).toFixed(1)} result="grow" />
          <feGaussianBlur in="grow" stdDeviation={(sw * 0.35).toFixed(1)} result="soft" />
          <feComponentTransfer in="soft" result="edge"><feFuncA type="linear" slope={8} intercept={-3.5} /></feComponentTransfer>
          <feFlood floodColor="#FFFFFF" /><feComposite in2="edge" operator="in" result="ring" />
          <feDropShadow in="ring" dx={0} dy={10 * k} stdDeviation={12 * k} floodColor="#000" floodOpacity={0.25} result="ringS" />
          <feMerge><feMergeNode in="ringS" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id={`${uid}l`}><path d={edge(-1)} /></clipPath>
        <clipPath id={`${uid}r`}><path d={edge(1)} /></clipPath>
      </defs>
      {split > 0 ? <>{half(-1)}{half(1)}</> : card}
      {crack > 0 && split < 0.05 && <path d={`M ${tear.join(' L ')}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - crack} fill="none" stroke={v.c.bg} strokeWidth={7 * k} strokeLinejoin="round" />}
      {(p.mark ?? 0) > 0 && <path d={`M ${-W / 2} ${H / 2 + pad + 30 * k} q ${W / 2} ${12 * k} ${W} ${-5 * k}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(p.mark)} fill="none" stroke={v.c.accentText} strokeWidth={9 * k} strokeLinecap="round" />}
    </g>
  );
}

function Padlock({ id, m, p }: DrawArgs) {
  const v = useVideo(); const col = useInk(m.tone); const k = (m.size ?? 1);
  const W = 170 * k, H = 140 * k, R = 18 * k, sw = 16 * k;
  const closed = clamp(p.closed ?? 1), crack = clamp(p.crack ?? 0), split = clamp(p.split ?? 0), dashed = clamp(p.dashed ?? 0), firm = p.firm ?? 0;
  const lift = (1 - closed) * 46 * k; // shackle rises when open
  const sx = W * 0.3, top = -H / 2 - 70 * k;
  const shackle = `M ${-sx} ${-H / 2 + 4} V ${top + 40 * k} A ${sx} ${sx} 0 0 1 ${sx} ${top + 40 * k} V ${-H / 2 + 4 - (1 - closed) * 26 * k}`;
  const cid = `pl${id}`;
  // Crack: a zigzag down the middle, drawn to `crack`. Split: halves part and tip.
  const zig = `M 0 ${-H / 2} L ${-10 * k} ${-H / 6} L ${12 * k} ${H / 10} L ${-8 * k} ${H / 3} L 0 ${H / 2}`;
  const fill = dashed > 0 ? `color-mix(in srgb, ${col} ${Math.round((1 - dashed) * 100)}%, transparent)` : col;
  const lattice = m.tone === 'accent' ? [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => <circle key={`${i}${j}`} cx={i * W * 0.24} cy={j * H * 0.24 + 6 * k} r={6 * k} fill={dashed > 0.5 ? col : v.c.onAccent} opacity={0.9} />)) : null;
  const half = (side: -1 | 1) => (
    <g transform={`translate(${side * split * 46 * k} ${split * split * 26 * k}) rotate(${side * split * 14})`}>
      <g clipPath={`url(#${cid}${side > 0 ? 'r' : 'l'})`}>
        <path d={shackle} transform={`translate(0 ${-lift})`} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" />
        <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={R} fill={fill} stroke={col} strokeWidth={dashed > 0 ? 6 * k : 0} strokeDasharray={dashed > 0 ? `${16 * k} ${12 * k}` : undefined} />
        {lattice}
      </g>
    </g>
  );
  return (
    <g>
      <defs>
        <clipPath id={`${cid}l`}><path d={`M ${-W} ${-H * 2} H 0 V ${-H / 2} L ${-10 * k} ${-H / 6} L ${12 * k} ${H / 10} L ${-8 * k} ${H / 3} L 0 ${H / 2} V ${H} H ${-W} Z`} /></clipPath>
        <clipPath id={`${cid}r`}><path d={`M ${W} ${-H * 2} H 0 V ${-H / 2} L ${-10 * k} ${-H / 6} L ${12 * k} ${H / 10} L ${-8 * k} ${H / 3} L 0 ${H / 2} V ${H} H ${W} Z`} /></clipPath>
      </defs>
      {firm > 0.01 && firm < 0.999 && <circle r={lerp(W * 0.55, W * 1.05, clamp(firm))} fill="none" stroke={v.c.accent} strokeWidth={8 * k * (1 - clamp(firm))} />}
      {split > 0 ? <>{half(-1)}{half(1)}</> : (
        <>
          <path d={shackle} transform={`translate(0 ${-lift})`} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" />
          <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={R} fill={fill} stroke={col} strokeWidth={dashed > 0 ? 6 * k : 0} strokeDasharray={dashed > 0 ? `${16 * k} ${12 * k}` : undefined} />
          {lattice}
        </>
      )}
      {crack > 0 && split < 0.05 && <path d={zig} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - crack} fill="none" stroke={v.c.bg} strokeWidth={9 * k} strokeLinejoin="round" />}
      {(p.mark ?? 0) > 0 && <path d={`M ${-W / 2} ${H / 2 + 28 * k} q ${W / 2} ${10 * k} ${W} ${-4 * k}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(p.mark)} fill="none" stroke={v.c.accentText} strokeWidth={8 * k} strokeLinecap="round" />}
    </g>
  );
}

function Steps({ m, p }: DrawArgs) {
  const v = useVideo(); const g = m.geo!; const n = g.n ?? 12;
  const height = clamp(p.height ?? 1), ramp = clamp(p.ramp ?? 0), len = p.len ?? 1, rise = p.rise ?? 1;
  const runW = g.w * lerp(1, len, ramp);
  // Each step morphs on its own, left to right, so the change reads as a wave and not a crossfade.
  const pts: string[] = [`${g.x0} ${g.base}`];
  const wallW = g.w / n;
  for (let i = 0; i < n; i++) {
    const pi = clamp((ramp - (i / n) * 0.45) / 0.55);
    const wallH = i === n - 1 ? g.h * height : 0;
    const rampH = ((i + 1) / n) * g.rampRise * rise;
    const hh = lerp(wallH, rampH, pi);
    const x1 = lerp(g.x0 + i * wallW, g.x0 + (i * runW) / n, pi), x2 = lerp(g.x0 + (i + 1) * wallW, g.x0 + ((i + 1) * runW) / n, pi);
    pts.push(`${x1} ${g.base - hh}`, `${x2} ${g.base - hh}`);
  }
  const end = lerp(g.x0 + g.w, g.x0 + runW, ramp);
  pts.push(`${end} ${g.base}`);
  return (
    <g>
      <line x1={g.x0 - 120} x2={g.x0 - 120 + (g.w * 1.75 + 120) * clamp(p.ground ?? 1)} y1={g.base} y2={g.base} stroke={v.c.ink} strokeWidth={5} strokeLinecap="round" />
      <polygon points={pts.join(' ')} fill={v.c.ink} />
    </g>
  );
}

function Dot({ m, p }: DrawArgs) {
  const v = useVideo(); const r = 20 * (m.size ?? 1);
  return (
    <g>
      <circle r={r} cy={-r} fill={m.tone === 'ink' ? v.c.ink : v.c.accent} />
      {(p.q ?? 0) > 0 && [0, 60, 120].map((a) => <ellipse key={a} cx={0} cy={-r} rx={r * 2.3 * clamp(p.q)} ry={r * 0.8 * clamp(p.q)} transform={`rotate(${a + (p.q ?? 0) * 40} 0 ${-r})`} fill="none" stroke={v.c.accent} strokeWidth={3} opacity={clamp(p.q)} />)}
      {m.text && <text x={-r} y={-r * 2 - 26} textAnchor="end" transform={`rotate(-4 ${-r} ${-r * 2})`} fontFamily={v.font.hand} fontSize={52 * (m.size ?? 1)} fontWeight={600} fill={v.c.accentText} opacity={clamp(p.label ?? 1)}>{m.text}</text>}
    </g>
  );
}

function Bar({ m, p }: DrawArgs) {
  const v = useVideo(); const col = useInk(m.tone); const w = Math.max(0, p.v ?? 0);
  return (
    <g>
      <rect x={0} y={-18} width={w} height={36} rx={6} fill={col} />
      {m.text && <text x={0} y={-36} fontFamily={v.font.mono} fontSize={34} letterSpacing="0.08em" fill={v.c.lineStrong}>{m.text.toUpperCase()}</text>}
      {p.n != null && <text x={w + 22} y={14} fontFamily={v.font.number} fontSize={40} fontWeight={700} fill={v.c.ink}>{Math.round(p.n).toLocaleString('en-US')}{m.unit ? ` ${m.unit}` : ''}</text>}
    </g>
  );
}

function Note({ m }: DrawArgs) {
  const v = useVideo();
  return <text x={0} y={0} textAnchor="middle" fontFamily={v.font.hand} fontSize={68 * (m.size ?? 1)} fontWeight={600} fill={m.tone === 'ink' ? v.c.ink : v.c.accentText} transform={`rotate(${m.rotate ?? -3})`}>{m.text}</text>;
}

function Link({ m, p, all }: DrawArgs) {
  const v = useVideo(); const [a, b] = m.between!; const A = all[a], B = all[b];
  if (!A || !B) return null;
  const d = clamp(p.draw ?? 0);
  // A hand-drawn bracket over both shackles: the two locks now close one door.
  const sc = Math.min(A.s ?? 1, B.s ?? 1); const y = Math.min(A.y + (A.dy ?? 0), B.y + (B.dy ?? 0)) - 200 * sc; const x1 = A.x + tremor(0, A.shake ?? 0), x2 = B.x;
  const e = 70 * sc; const path = `M ${x1 - e} ${y + 40 * sc} C ${x1 - e} ${y - 10 * sc}, ${x1 - 20 * sc} ${y - 20 * sc}, ${(x1 + x2) / 2} ${y - 22 * sc} S ${x2 + e} ${y - 10 * sc}, ${x2 + e} ${y + 40 * sc}`;
  return <path d={path} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - d} fill="none" stroke={v.c.accentText} strokeWidth={12 * sc} strokeLinecap="round" />;
}

function Wire({ m, p }: DrawArgs) {
  const v = useVideo(); const g = m.geo!; const d = clamp(p.draw ?? 0);
  return <line x1={g.x0} y1={g.base} x2={g.x0 + g.w * d} y2={g.base} stroke={v.c.lineStrong} strokeWidth={5} strokeDasharray="2 16" strokeLinecap="round" />;
}

function Counter({ m, p }: DrawArgs) {
  const v = useVideo();
  const k = m.size ?? 1, w = 150 * k;
  // point: the number gets the same short accent underline as notes and padlocks (it had none, so point did not show)
  return (
    <g>
      <text x={0} y={0} textAnchor="middle" fontFamily={v.font.number} fontSize={84 * k} fontWeight={700} fill={m.tone === 'accent' ? v.c.accentText : v.c.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.round(p.n ?? 0).toLocaleString('en-US')}{m.unit ? <tspan fontSize={44} fontFamily={v.font.mono} fill={v.c.lineStrong}>{` ${m.unit}`}</tspan> : null}</text>
      {(p.mark ?? 0) > 0 && <path d={`M ${-w} ${26 * k} q ${w} ${12 * k} ${2 * w} ${-5 * k}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp(p.mark)} fill="none" stroke={v.c.accentText} strokeWidth={9 * k} strokeLinecap="round" />}
    </g>
  );
}

function Win({ m }: DrawArgs) {
  const v = useVideo();
  return (
    <g>
      <rect x={-110} y={-80} width={220} height={160} rx={14} fill="none" stroke={v.c.ink} strokeWidth={8} />
      <line x1={-110} x2={110} y1={-42} y2={-42} stroke={v.c.ink} strokeWidth={6} />
      {[0, 1, 2].map((i) => <circle key={i} cx={-84 + i * 22} cy={-61} r={6} fill={v.c.ink} />)}
      {m.text && <text y={130} textAnchor="middle" fontFamily={v.font.mono} fontSize={28} letterSpacing="0.08em" fill={v.c.lineStrong}>{m.text.toUpperCase()}</text>}
    </g>
  );
}

function Server({ m }: DrawArgs) {
  const v = useVideo();
  return (
    <g>
      {[0, 1, 2].map((i) => <g key={i}><rect x={-90} y={-90 + i * 62} width={180} height={50} rx={8} fill="none" stroke={v.c.ink} strokeWidth={7} /><circle cx={60} cy={-65 + i * 62} r={7} fill={v.c.ink} /></g>)}
      {m.text && <text y={130} textAnchor="middle" fontFamily={v.font.mono} fontSize={28} letterSpacing="0.08em" fill={v.c.lineStrong}>{m.text.toUpperCase()}</text>}
    </g>
  );
}
