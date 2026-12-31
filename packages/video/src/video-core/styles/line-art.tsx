// Line Art: flat objects drawn only by thick, even off-white lines on a near-black ground, labelled in monospace
// capitals beside the object with a leader, and one accent colour that marks the subject the story follows and nothing
// else. Lines draw from one end at an even rate; labels draw with their leaders after their part settles; a counter
// rolls in a fixed slot. Subjects are real things drawn with care: a village hand pump, the path of rain to a tap, two
// monuments at one scale, a great banyan. No gradients, glows or textures.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, clamp, fitTitle, inOut, lerp, ramp, useT, usePalette } from './shared.tsx';

/** Tracking for Latin capitals only: Indic scripts join their clusters, so spacing would split them. */
const ls = (text: string, px: number) => (/[\u0900-\u0DFF]/.test(text) ? 0 : px);
const GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace';
export const LINE_ART: Look = { id: 'line-art', title: 'Line Art', fonts: { display: GROT, text: MONO, mono: MONO },
  palette: { ground: '#111111', ground2: '#1c1c1c', ink: '#f2f2ee', paper: '#2b2b2b', accent: '#ff5438', dim: '#8c8c88' }, feel: { ease: 'in-out', maxSpeed: 0.12 } };
// paper = the flat fill that makes a shape read as solid; dim = the muted line for hidden or secondary parts.

const LW = 10, LW2 = 7;
/** A path drawn from one end: u 0..1 is how much of it is drawn. Optional flat fill fades in once the outline closes. */
const Ln: React.FC<{ d: string; u: number; ink: string; w?: number; fill?: string; dash?: string }> = ({ d, u, ink, w = LW, fill, dash }) => u <= 0 ? null : (
  <>
    {fill && <path d={d} fill={fill} opacity={clamp((u - 0.85) / 0.15)} stroke="none" />}
    <path d={d} pathLength={1} fill="none" stroke={ink} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash ?? '1 1'} strokeDashoffset={dash ? undefined : 1 - clamp(u)} opacity={dash ? clamp(u * 3) : 1} />
  </>
);
/** A label beside its part: the leader draws from the part to the text, then the text wipes on left to right. */
let lblId = 0;
const Lbl: React.FC<{ x: number; y: number; to: [number, number]; text: string; u: number; ink: string; dim: string; anchor?: 'start' | 'end'; size?: number; sub?: string }> = ({ x, y, to, text, u, ink, dim, anchor = 'start', size = 42, sub }) => {
  if (u <= 0) return null;
  const id = `la-clip-${lblId++ % 1000}`, k = inOut(clamp(u / 0.45)), wipe = inOut(clamp((u - 0.4) / 0.6));
  const tw = Math.max(text.length, (sub ?? '').length) * size * 0.62 + 20, from: [number, number] = [anchor === 'start' ? x - 18 : x + 18, y - size * 0.32];
  return (
    <g>
      <path d={`M ${to[0]} ${to[1]} L ${lerp(to[0], from[0], k)} ${lerp(to[1], from[1], k)}`} stroke={dim} strokeWidth={6} strokeLinecap="round" fill="none" />
      <circle cx={to[0]} cy={to[1]} r={9} fill={ink} />
      <clipPath id={id}><rect x={anchor === 'start' ? x - 4 : x - tw * wipe} y={y - size * 1.2} width={tw * wipe + 8} height={size * (sub ? 2.6 : 1.6)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {/* two voices: what a thing is (its name) is set in the grotesk of the title; measures and units stay mono */}
        <text x={x} y={y} textAnchor={anchor} fontFamily={GROT} fontWeight={600} fontSize={size} letterSpacing={ls(text, 1.5)} fill={ink}>{text}</text>
        {sub && <text x={x} y={y + size * 1.15} textAnchor={anchor} fontFamily={MONO} fontSize={size * 0.95} fill={dim}>{sub}</text>}
      </g>
    </g>
  );
};
const Title: React.FC<{ text?: string; u: number; ink: string }> = ({ text, u, ink }) => !text || u <= 0 ? null : (
  <text x={W / 2} y={128 + (1 - inOut(u)) * 14} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={60} letterSpacing={ls(text, 3)} fill={ink} opacity={clamp(u * 2)}>{text.toUpperCase()}</text>
);
const Ground: React.FC<{ x0: number; x1: number; y: number; u: number; dim: string }> = ({ x0, x1, y, u, dim }) => (
  <Ln d={`M ${x0} ${y} L ${x1} ${y}`} u={u} ink={dim} w={6} />
);
const Stage: React.FC<{ bg: string; zoom?: number; cx?: number; cy?: number; children: React.ReactNode; fixed?: React.ReactNode }> = ({ bg, zoom = 1, cx = W / 2, cy = H / 2, children, fixed }) => (
  <AbsoluteFill style={{ background: bg }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
      {/* the board: a faint lift in the middle and a fine grain, so the black reads as a surface */}
      <defs>
        <radialGradient id="la-lift" cx="50%" cy="52%" r="65%"><stop offset="0" stopColor="#fff" stopOpacity={0.05} /><stop offset="1" stopColor="#000" stopOpacity={0.35} /></radialGradient>
        <filter id="la-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.06 0" /></filter>
      </defs>
      <rect width={W} height={H} fill="url(#la-lift)" />
      <rect width={W} height={H} filter="url(#la-grain)" />
      {/* a drafting board: a faint 60 px construction grid and corner crop marks, so the plain black reads as a sheet
          being drawn on rather than an empty screen */}
      <defs><pattern id="la-grid" width={60} height={60} patternUnits="userSpaceOnUse"><path d="M 60 0 L 0 0 0 60" fill="none" stroke="#fff" strokeOpacity={0.035} strokeWidth={2} /></pattern></defs>
      <rect width={W} height={H} fill="url(#la-grid)" />
      {[[60, 60, 1, 1], [W - 60, 60, -1, 1], [60, H - 60, 1, -1], [W - 60, H - 60, -1, -1]].map(([x, y, sx, sy], i) =>
        <path key={i} d={`M ${x} ${y + sy * 44} L ${x} ${y} L ${x + sx * 44} ${y}`} fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={3} />)}
      <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-cx} ${-cy})`}>{children}</g>{fixed}
    </svg>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- draw-on: a village hand pump

const DrawOn: React.FC<SceneProps> = ({ palette, at = 0, title = 'The hand pump', items = ['HANDLE', 'PUMP HEAD', 'SPOUT', 'WATER'] }) => {
  const p = usePalette(LINE_ART, palette), t = useT(at), ink = p.ink, fill = p.paper;
  const zoom = lerp(1.2, 1.27, inOut(t / 5.5));
  const out = ramp(t, 0.2, 1.1, (u) => u), handle = ramp(t, 1.2, 0.5, (u) => u), spout = ramp(t, 2.0, 0.45, (u) => u), bucket = ramp(t, 2.6, 0.5, (u) => u);
  const pumping = t > 3.2 ? Math.sin((t - 3.2) * Math.PI * 1.4) : 0, ang = -8 * Math.max(0, pumping) + 3 * Math.min(0, pumping);
  const flow = t > 3.35 ? clamp((t - 3.35) / 0.3) : 0;
  // the one who pumps: drawn on in the same line once the pump stands, both hands on the handle's end; she dips at the
  // knees as she pushes down and rises as it comes up, her arms reaching the grip wherever the handle is (two-bone IK)
  const who = ramp(t, 2.7, 0.6, (u) => u), push = Math.max(0, pumping), dip = 16 * push;
  const rot = (x: number, y: number): [number, number] => { const a = (ang * Math.PI) / 180, dx = x - 850, dy = y - 500; return [850 + dx * Math.cos(a) - dy * Math.sin(a), 500 + dx * Math.sin(a) + dy * Math.cos(a)]; };
  const px = 360, sh: [number, number] = [px + 12 + push * 8, 616 + dip], hip: [number, number] = [px, 744 + dip];
  const arm = (h: [number, number], L = 96) => { const dx = h[0] - sh[0], dy = h[1] - sh[1], d = Math.min(Math.hypot(dx, dy), 2 * L - 1), a = Math.atan2(dy, dx), b = Math.acos(d / (2 * L)); const e: [number, number] = [sh[0] + Math.cos(a + b) * L, sh[1] + Math.sin(a + b) * L]; return `M ${sh[0]} ${sh[1]} L ${e[0]} ${e[1]} L ${h[0]} ${h[1]}`; };
  const knee = (fx: number) => { const k: [number, number] = [lerp(hip[0], fx, 0.5) + 10 + dip * 0.6, lerp(hip[1], 900, 0.5)]; return `M ${hip[0]} ${hip[1]} L ${k[0]} ${k[1]} L ${fx} 900`; };
  return (
    <Stage bg={p.ground} zoom={zoom} cx={790} cy={650} fixed={<Title text={title} u={ramp(t, 0.1, 0.6)} ink={ink} />}>
      <Ground x0={200} x1={1420} y={900} u={ramp(t, 0, 0.6, (u) => u)} dim={p.dim} />
      {/* apron, body, flanges, head and cap */}
      <Ln d="M 600 900 L 610 872 L 1230 872 L 1240 900" u={out} ink={ink} fill={fill} />
      <Ln d="M 862 872 L 862 560 L 938 560 L 938 872" u={out} ink={ink} fill={fill} />
      <Ln d="M 840 842 L 960 842 M 840 600 L 960 600" u={ramp(t, 0.9, 0.4, (u) => u)} ink={ink} />
      <Ln d="M 826 560 L 826 486 Q 900 436 974 486 L 974 560 Z" u={out} ink={ink} fill={fill} />
      {[848, 952].map((x, i) => [600, 842].map((y, j) => <circle key={`${i}${j}`} cx={x} cy={y} r={7} fill={ink} opacity={ramp(t, 1.2, 0.3)} />))}
      <Ln d="M 880 540 L 920 540" u={ramp(t, 1.15, 0.2, (u) => u)} ink={ink} w={LW2} />
      {[0, 1, 2].map((i) => <Ln key={i} d={`M ${868 + i * 32} 500 L ${868 + i * 32} 520`} u={ramp(t, 1.1 + i * 0.05, 0.2, (u) => u)} ink={p.dim} w={LW2} />)}
      {/* handle on its pivot */}
      <g transform={`rotate(${ang} 850 500)`}>
        <Ln d="M 850 486 L 480 420 Q 450 416 452 440 Q 454 460 480 458 L 850 514 Z" u={handle} ink={ink} fill={fill} />
        <Ln d="M 880 506 L 900 470" u={handle} ink={ink} w={LW2} />
      </g>
      <circle cx={850} cy={500} r={14} fill={p.ground} stroke={ink} strokeWidth={LW2} opacity={clamp(handle * 4)} />
      {who > 0 && <g>
        <Ln d={`M ${sh[0] - 4} ${sh[1] - 8} Q ${px - 30} ${(sh[1] + hip[1]) / 2} ${hip[0] - 34} ${hip[1] + 34} L ${hip[0] + 40} ${hip[1] + 34} Q ${px + 30} ${(sh[1] + hip[1]) / 2} ${sh[0] + 18} ${sh[1] - 4} Z`} u={who} ink={ink} fill={fill} w={LW2} />
        <Ln d={`${knee(px - 30)} M ${hip[0] + 6} ${hip[1]} ${knee(px + 34).slice(1)}`} u={who} ink={ink} w={LW2} />
        <Ln d={`M ${sh[0] + 4} ${sh[1] - 74} m -32 0 a 32 32 0 1 0 64 0 a 32 32 0 1 0 -64 0`} u={who} ink={ink} fill={fill} w={LW2} />
        <Ln d={`M ${sh[0] - 22} ${sh[1] - 92} Q ${sh[0] - 40} ${sh[1] - 60} ${sh[0] - 30} ${sh[1] - 34}`} u={who} ink={p.dim} w={LW2} />
        <Ln d={arm(rot(470, 440))} u={who} ink={ink} w={LW2} />
        <Ln d={arm(rot(510, 446))} u={who} ink={ink} w={LW2} />
      </g>}
      {/* spout */}
      <Ln d="M 938 626 L 1034 626 Q 1076 626 1076 668 L 1076 700 L 1044 700 L 1044 672 Q 1044 658 1030 658 L 938 658" u={spout} ink={ink} fill={fill} />
      {/* bucket */}
      <Ln d="M 1002 790 L 1018 872 L 1102 872 L 1118 790 Z" u={bucket} ink={ink} fill={fill} />
      <Ln d="M 1004 792 Q 1060 720 1116 792" u={bucket} ink={p.dim} w={LW2} />
      {/* water: the accent, the one thing the story follows */}
      {flow > 0 && <g>
        <path d={`M 1060 702 L 1060 ${lerp(702, 790, flow)}`} stroke={p.accent} strokeWidth={14} strokeLinecap="round" />
        {[0, 1, 2].map((i) => { const ph = ((t - 3.35) * 2.2 + i / 3) % 1; return <circle key={i} cx={1046 + i * 14} cy={786 - Math.sin(ph * Math.PI) * 26} r={6} fill={p.accent} opacity={flow * (1 - ph)} />; })}
        <path d={`M 1014 ${800 - 20 * flow} L 1106 ${800 - 20 * flow}`} stroke={p.accent} strokeWidth={8} strokeLinecap="round" opacity={flow} />
      </g>}
      <Lbl x={650} y={620} to={[690, 488]} text={items[0]} u={ramp(t, 1.75, 0.6, (u) => u)} ink={ink} dim={p.dim} anchor="end" />
      <Lbl x={1150} y={470} to={[976, 512]} text={items[1]} u={ramp(t, 2.25, 0.6, (u) => u)} ink={ink} dim={p.dim} />
      <Lbl x={1150} y={610} to={[1076, 660]} text={items[2]} u={ramp(t, 2.6, 0.6, (u) => u)} ink={ink} dim={p.dim} />
      <Lbl x={1160} y={760} to={[1066, 750]} text={items[3]} u={ramp(t, 3.7, 0.6, (u) => u)} ink={ink} dim={p.dim} />
    </Stage>
  );
};

// ---------------------------------------------------------------- you-dot: rain to a village tap

const pathLen = (pts: [number, number][]) => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
const pointAt = (pts: [number, number][], s: number): [number, number] => {
  let left = s;
  for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (left <= L) { const u = L ? left / L : 0; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } left -= L; }
  return pts[pts.length - 1];
};
const RIVER: [number, number][] = [[360, 560], [400, 610], [470, 650], [560, 668], [660, 676], [780, 684]];
const DOT_PATH: [number, number][] = [[300, 320], [360, 560], ...RIVER.slice(1), [840, 700], [900, 760], [1240, 760], [1240, 560], [1270, 560], [1270, 840], [1560, 840], [1560, 770]];
const STOPS = [0, 6, 10, 14]; // indices in DOT_PATH where the dot rests

const YouDot: React.FC<SceneProps> = ({ palette, at = 0, title = 'From rain to your tap', items = ['RAIN', 'RESERVOIR', 'OVERHEAD TANK', 'TAP'] }) => {
  const p = usePalette(LINE_ART, palette), t = useT(at), ink = p.ink, fill = p.paper;
  const d = (a: number, dd = 0.6) => ramp(t, a, dd, (u) => u);
  // stop positions along the path (arc length) and a schedule: travel 0.7 s, rest 0.55 s
  const stopS = STOPS.map((i) => pathLen(DOT_PATH.slice(0, i + 1)));
  const t0 = 0.8, travel = 0.5, rest = 0.4; // every label is whole by ~4 s, so the held frame names all four stops
  let s = 0, reached = 0;
  for (let k = 0; k < stopS.length; k++) {
    const arrive = t0 + k * (travel + rest) - (k === 0 ? travel : 0);
    if (t >= arrive) { s = stopS[k]; reached = k + 1; }
    if (k + 1 < stopS.length) { const go = arrive + rest; if (t > go) s = lerp(stopS[k], stopS[k + 1], inOut((t - go) / travel)); }
  }
  const [dx, dy] = pointAt(DOT_PATH, s);
  const lblAt = (k: number) => t0 + k * (travel + rest) - (k === 0 ? travel : 0);
  return (
    <Stage bg={p.ground} fixed={<Title text={title} u={ramp(t, 0.1, 0.6)} ink={ink} />}>
      <Ground x0={100} x1={1820} y={840} u={d(0, 0.6)} dim={p.dim} />
      {/* cloud and rain: the streaks keep falling, a slow loop, so the sky is never frozen */}
      <Ln d="M 180 300 Q 150 250 200 232 Q 220 180 280 196 Q 320 150 370 196 Q 430 196 420 250 Q 450 300 400 300 Z" u={d(0.1)} ink={ink} fill={fill} />
      <Ln d="M 330 210 Q 360 190 392 214" u={d(0.3, 0.3)} ink={p.dim} w={5} />
      <g opacity={d(0.4, 0.4)}>{[0, 1, 2, 3, 4].map((i) => { const f = ((t * 0.9 + i * 0.37) % 1), y = 322 + f * 70;
        return <line key={i} x1={212 + i * 44 - f * 10} y1={y} x2={202 + i * 44 - f * 10} y2={y + 26} stroke={p.dim} strokeWidth={LW2} strokeLinecap="round" opacity={1 - f * 0.7} />; })}</g>
      {/* hills: the ridge line, snow caps, hatching on the shaded flanks, a few pines at the foot */}
      <Ln d="M 90 840 L 270 450 L 360 560 L 450 400 L 700 840" u={d(0.2)} ink={ink} />
      <Ln d="M 230 536 L 270 450 L 310 536 M 410 487 L 450 400 L 490 487" u={d(0.5, 0.3)} ink={p.dim} w={6} />
      <Ln d={[0, 1, 2, 3, 4, 5].map((i) => `M ${300 + i * 9} ${600 + i * 34} L ${318 + i * 9} ${626 + i * 34}`).join(' ') + ' ' + [0, 1, 2, 3, 4, 5, 6].map((i) => `M ${478 + i * 20} ${480 + i * 44} L ${498 + i * 20} ${508 + i * 44}`).join(' ')} u={d(0.7, 0.4)} ink={p.dim} w={4} />
      <Ln d={[150, 196, 560].map((x, i) => `M ${x} 840 L ${x} ${812 - (i % 2) * 6} M ${x - 22} 816 L ${x} 760 L ${x + 22} 816 Z`).join(' ')} u={d(0.9, 0.4)} ink={ink} w={5} />
      <Ln d={`M ${RIVER.map(([x, y]) => `${x} ${y}`).join(" L ")}`} u={d(0.35)} ink={ink} w={LW2} />
      {/* reservoir: the lake behind the dam, its surface lines drifting slowly */}
      <Ln d="M 636 700 L 800 700" u={d(0.45)} ink={ink} w={5} />
      <g opacity={d(0.55, 0.4)}>{[0, 1, 2].map((i) => { const y = 730 + i * 34, edge = 450 + (y - 400) * 0.568 + 18, x = edge + 10 + 8 + 8 * Math.sin(t * 0.9 + i * 1.7);
        return <line key={i} x1={x} y1={y} x2={Math.min(790, x + 96 - i * 22)} y2={y} stroke={p.dim} strokeWidth={5} strokeLinecap="round" />; })}</g>
      <Ln d="M 800 600 L 840 600 L 900 840 L 800 840 Z" u={d(0.5)} ink={ink} fill={fill} />
      <Ln d="M 808 650 L 852 650 M 808 710 L 866 710 M 808 770 L 882 770" u={d(0.7, 0.3)} ink={p.dim} w={4} />
      {/* the pipe drawn as a hollow tube, water moving inside it once the drop has gone through */}
      <Ln d="M 900 760 L 1240 760 L 1240 560" u={d(0.6)} ink={ink} w={22} />
      <Ln d="M 900 760 L 1240 760 L 1240 560" u={d(0.62)} ink={p.ground} w={10} />
      <Ln d="M 1270 560 L 1270 840 L 1560 840 L 1560 770" u={d(0.85)} ink={ink} w={22} />
      <Ln d="M 1270 560 L 1270 840 L 1560 840 L 1560 770" u={d(0.87)} ink={p.ground} w={10} />
      {reached >= 2 && <path d="M 900 760 L 1240 760 L 1240 560" fill="none" stroke={p.dim} strokeWidth={5} strokeDasharray="18 26" strokeDashoffset={-t * 60} opacity={clamp((t - lblAt(1)) * 2)} />}
      {reached >= 3 && <path d="M 1270 560 L 1270 840 L 1560 840 L 1560 770" fill="none" stroke={p.dim} strokeWidth={5} strokeDasharray="18 26" strokeDashoffset={-t * 60} opacity={clamp((t - lblAt(2)) * 2)} />}
      {/* the overhead tank: drum, legs and braces, a ladder up one side, a water line inside */}
      <Ln d="M 1160 460 L 1160 560 Q 1255 590 1350 560 L 1350 460 Q 1255 430 1160 460 Z" u={d(0.65)} ink={ink} fill={fill} />
      <Ln d="M 1172 512 Q 1255 534 1338 512" u={d(0.8, 0.3)} ink={p.dim} w={4} />
      <Ln d="M 1175 570 L 1150 840 M 1335 570 L 1360 840 M 1165 650 L 1345 760 M 1345 650 L 1165 760" u={d(0.75)} ink={ink} w={LW2} />
      <Ln d={'M 1372 470 L 1388 840 M 1402 470 L 1418 840 ' + Array.from({ length: 9 }, (_, i) => `M ${1374 + i * 1.6} ${500 + i * 40} L ${1404 + i * 1.6} ${500 + i * 40}`).join(' ')} u={d(0.9, 0.5)} ink={p.dim} w={4} />
      {/* the house: walls and roof, roof courses, a framed window, the door; a bucket waits under the tap */}
      <Ln d="M 1500 840 L 1500 680 L 1800 680 L 1800 840 M 1470 690 L 1560 600 L 1740 600 L 1830 690 Z" u={d(0.8)} ink={ink} fill={fill} />
      <Ln d="M 1530 630 L 1770 630 M 1500 660 L 1800 660" u={d(0.95, 0.3)} ink={p.dim} w={4} />
      <Ln d="M 1700 720 L 1770 720 L 1770 790 L 1700 790 Z M 1735 720 L 1735 790 M 1700 755 L 1770 755" u={d(1.0, 0.4)} ink={ink} w={5} />
      <Ln d="M 1610 840 L 1610 740 L 1670 740 L 1670 840" u={d(0.95)} ink={ink} w={LW2} />
      <Ln d="M 1540 770 L 1580 770 L 1580 790" u={d(1.0, 0.3)} ink={ink} />
      <Ln d="M 1552 808 L 1608 808 L 1600 840 L 1560 840 Z" u={d(1.1, 0.3)} ink={ink} w={5} fill={fill} />
      {/* the drop: the accent, the one subject */}
      <circle cx={dx} cy={dy} r={20} fill={p.accent} opacity={clamp((t - 0.4) * 3)} />
      {reached >= 4 && <path d="M 1580 800 q -12 18 0 30 q 12 -12 0 -30" fill={p.accent} opacity={clamp((t - lblAt(3)) * 3)} />}
      <Lbl x={470} y={250} to={[436, 262]} text={items[0]} u={ramp(t, lblAt(0) + 0.05, 0.5, (u) => u)} ink={ink} dim={p.dim} />
      <Lbl x={700} y={960} to={[770, 760]} text={items[1]} u={ramp(t, lblAt(1) + 0.05, 0.5, (u) => u)} ink={ink} dim={p.dim} />
      <Lbl x={1400} y={420} to={[1350, 490]} text={items[2]} u={ramp(t, lblAt(2) + 0.05, 0.5, (u) => u)} ink={ink} dim={p.dim} />
      <Lbl x={1440} y={960} to={[1560, 800]} text={items[3]} u={ramp(t, lblAt(3) + 0.05, 0.5, (u) => u)} ink={ink} dim={p.dim} />
    </Stage>
  );
};

// ---------------------------------------------------------------- pair-compare: two monuments at one scale

/** Charminar, front view: the great arch, the gallery of small arches, four minarets (two seen) with balconies and domes. u = px per metre. */
const charminar = (cx: number, B: number, u: number) => {
  const m = (x: number, y: number) => `${(cx + x * u).toFixed(1)} ${(B - y * u).toFixed(1)}`;
  const body = `M ${m(-13, 0)} L ${m(-13, 32)} L ${m(13, 32)} L ${m(13, 0)} Z`;
  const arch = `M ${m(-5.5, 0)} L ${m(-5.5, 12)} Q ${m(-5.5, 17)} ${m(0, 19.5)} Q ${m(5.5, 17)} ${m(5.5, 12)} L ${m(5.5, 0)}`;
  const gallery = `M ${m(-13, 24)} L ${m(13, 24)} M ${m(-13, 26)} L ${m(13, 26)}`;
  const small = Array.from({ length: 7 }, (_, i) => { const x = -10.5 + i * 3.5; return `M ${m(x - 1, 26.4)} L ${m(x - 1, 29.5)} Q ${m(x, 31)} ${m(x + 1, 29.5)} L ${m(x + 1, 26.4)}`; }).join(' ');
  const parapet = Array.from({ length: 9 }, (_, i) => { const x = -12 + i * 3; return `M ${m(x, 32)} L ${m(x, 33.4)} L ${m(x + 1.5, 33.4)} L ${m(x + 1.5, 32)}`; }).join(' ');
  const minaret = (s: number) => {
    const x0 = s * 13, x1 = s * 17;
    const shaft = `M ${m(x0, 0)} L ${m(x0, 48)} L ${m(x1, 48)} L ${m(x1, 0)}`;
    const balc = [34, 42].map((y) => `M ${m(x0 - s * 0.8, y)} L ${m(x1 + s * 0.8, y)} L ${m(x1 + s * 0.8, y + 1.4)} L ${m(x0 - s * 0.8, y + 1.4)} Z`).join(' ');
    const mid = (x0 + x1) / 2;
    const dome = `M ${m(x0 - s * 0.3, 48)} Q ${m(x0 - s * 0.6, 52.5)} ${m(mid, 54)} Q ${m(x1 + s * 0.6, 52.5)} ${m(x1 + s * 0.3, 48)} M ${m(mid, 54)} L ${m(mid, 56)}`;
    return { shaft, balc, dome };
  };
  return { body, arch, gallery, small, parapet, mins: [minaret(-1), minaret(1)] };
};
/** Qutub Minar: a tapering fluted tower in five storeys with projecting balconies and a small top. */
const qutub = (cx: number, B: number, u: number) => {
  const r = (y: number) => lerp(7.15, 1.6, y / 72.5);
  const m = (x: number, y: number) => `${(cx + x * u).toFixed(1)} ${(B - y * u).toFixed(1)}`;
  const levels = [0, 29, 44.5, 56, 64.5, 70];
  const body = `M ${m(-r(0), 0)} L ${m(-r(70), 70)} L ${m(r(70), 70)} L ${m(r(0), 0)} Z`;
  const balconies = levels.slice(1).map((y) => `M ${m(-r(y) - 1.2, y)} L ${m(r(y) + 1.2, y)} L ${m(r(y) + 0.6, y - 1.6)} L ${m(-r(y) - 0.6, y - 1.6)} Z`).join(' ');
  const flutes = levels.slice(0, -1).map((y0, i) => { const y1 = levels[i + 1] - 1.6; return [-0.6, -0.2, 0.2, 0.6].map((f) => `M ${m(f * r(y0), y0)} L ${m(f * r(y1), y1)}`).join(' '); }).join(' ');
  const top = `M ${m(-1.6, 70)} L ${m(-1.2, 72.5)} L ${m(1.2, 72.5)} L ${m(1.6, 70)}`;
  return { body, balconies, flutes, top };
};

const PairCompare: React.FC<SceneProps> = ({ palette, at = 0, title = 'Which is taller?', items = ['Charminar|56', 'Qutub Minar|73'] }) => {
  const p = usePalette(LINE_ART, palette), t = useT(at), ink = p.ink, fill = p.paper;
  const [[n1, h1], [n2, h2]] = items.slice(0, 2).map((s) => { const [n, v] = s.split('|'); return [n, +v] as [string, number]; });
  const B = 880, u = 560 / Math.max(h1, h2, 1);
  const reflow = inOut((t - 1.9) / 0.9), c1 = lerp(960, 680, reflow), c2 = lerp(1500, 1220, reflow);
  const d = (a: number, dd = 0.9) => ramp(t, a, dd, (x) => x);
  const A = charminar(c1, B, u), Q = qutub(c2, B, u);
  const ft = (mt: number) => Math.round(mt * 3.281);
  const diff = h2 - h1, dimU1 = d(1.3, 0.5), dimU2 = d(3.0, 0.5), accU = d(3.8, 0.5);
  const dimX1 = c1 - 22 * u, dimX2 = c2 + 14 * u;
  return (
    <Stage bg={p.ground} fixed={<Title text={title} u={ramp(t, 0.1, 0.6)} ink={ink} />}>
      <Ground x0={260} x1={1660} y={B} u={d(0, 0.6)} dim={p.dim} />
      <Ln d={A.body} u={d(0.2)} ink={ink} fill={fill} />
      {A.mins.map((mm, i) => <g key={i}><Ln d={mm.shaft} u={d(0.4)} ink={ink} fill={fill} /><Ln d={mm.balc} u={d(0.8, 0.4)} ink={ink} fill={fill} w={LW2} /><Ln d={mm.dome} u={d(0.9, 0.4)} ink={ink} fill={fill} /></g>)}
      <Ln d={A.arch} u={d(0.7, 0.5)} ink={ink} />
      <Ln d={A.gallery} u={d(0.9, 0.4)} ink={p.dim} w={LW2} />
      <Ln d={A.small} u={d(1.0, 0.4)} ink={ink} w={LW2} />
      <Ln d={A.parapet} u={d(1.1, 0.3)} ink={ink} w={LW2} />
      {t > 2.0 && <g>
        <Ln d={Q.body} u={d(2.1, 0.8)} ink={ink} fill={fill} />
        <Ln d={Q.balconies} u={d(2.5, 0.5)} ink={ink} fill={fill} w={LW2} />
        <Ln d={Q.flutes} u={d(2.6, 0.5)} ink={p.dim} w={6} />
        <Ln d={Q.top} u={d(2.9, 0.2)} ink={ink} />
      </g>}
      {/* dimension lines */}
      <Ln d={`M ${dimX1} ${B} L ${dimX1} ${B - h1 * u} M ${dimX1 - 18} ${B - h1 * u} L ${dimX1 + 18} ${B - h1 * u} M ${dimX1 - 18} ${B} L ${dimX1 + 18} ${B}`} u={dimU1} ink={p.dim} w={6} />
      <g opacity={clamp(dimU1 * 2 - 1)}><text x={dimX1 - 32} y={B - (h1 * u) / 2} textAnchor="end" fontFamily={GROT} fontWeight={600} fontSize={52} fill={ink}>{h1} m</text><text x={dimX1 - 32} y={B - (h1 * u) / 2 + 50} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.dim}>{ft(h1)} FT</text></g>
      <Ln d={`M ${dimX2} ${B} L ${dimX2} ${B - h2 * u} M ${dimX2 - 18} ${B - h2 * u} L ${dimX2 + 18} ${B - h2 * u} M ${dimX2 - 18} ${B} L ${dimX2 + 18} ${B}`} u={dimU2} ink={p.dim} w={6} />
      <g opacity={clamp(dimU2 * 2 - 1)}><text x={dimX2 + 32} y={B - (h2 * u) / 2 + 60} fontFamily={GROT} fontWeight={600} fontSize={52} fill={ink}>{h2} m</text><text x={dimX2 + 32} y={B - (h2 * u) / 2 + 110} fontFamily={MONO} fontSize={40} fill={p.dim}>{ft(h2)} FT</text></g>
      {/* the difference: the accent */}
      {accU > 0 && <g>
        <path d={`M ${c1 + 18 * u} ${B - h1 * u} L ${lerp(c1 + 18 * u, dimX2, inOut(accU))} ${B - h1 * u}`} stroke={p.dim} strokeWidth={6} strokeDasharray="14 14" strokeLinecap="round" />
        <path d={`M ${dimX2} ${B - h1 * u} L ${dimX2} ${lerp(B - h1 * u, B - h2 * u, inOut(accU))}`} stroke={p.accent} strokeWidth={12} strokeLinecap="round" />
        <text x={dimX2 + 32} y={B - ((h1 + h2) / 2) * u + 18} fontFamily={GROT} fontWeight={700} fontSize={52} fill={p.accent} opacity={clamp(accU * 2 - 1)}>+{diff} m</text>
      </g>}
      {/* life at the foot and the top: a person walks between the two, a few birds wheel round the taller one */}
      {/* (no person here: at this scale one would be a speck, and a bigger one would lie about the heights) */}
      <Ln d={`M ${330 + 30 * Math.sin(t * 0.3)} 300 Q ${400 + 30 * Math.sin(t * 0.3)} 262 ${470 + 30 * Math.sin(t * 0.3)} 296 Q ${540 + 30 * Math.sin(t * 0.3)} 270 ${600 + 30 * Math.sin(t * 0.3)} 304`} u={d(1.6, 0.8)} ink={p.dim} w={5} />
      {[0, 1, 2].map((i) => { const a = t * 0.7 + (i * Math.PI * 2) / 3; return <Bird key={i} x={c2 + Math.cos(a) * (150 + i * 24)} y={B - h2 * u - 40 + Math.sin(a) * 34} t={t} dim={p.dim} op={d(3.4 + i * 0.15, 0.5)} k={1.05} />; })}
      <text x={c1} y={B + 70} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={44} letterSpacing={ls(n1, 1.5)} fill={ink} opacity={d(1.2, 0.4)}>{n1.toUpperCase()}</text>
      <text x={c2} y={B + 70} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={44} letterSpacing={ls(n2, 1.5)} fill={ink} opacity={d(2.8, 0.4)}>{n2.toUpperCase()}</text>
    </Stage>
  );
};

// ---------------------------------------------------------------- counter-land: the great banyan and its age

const canopy = (cx: number, cy: number, rx: number, ry: number, n = 15) => {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
    const x0 = cx + Math.cos(a0) * rx, y0 = cy + Math.sin(a0) * ry, x1 = cx + Math.cos(a1) * rx, y1 = cy + Math.sin(a1) * ry;
    if (i === 0) d += `M ${x0.toFixed(1)} ${y0.toFixed(1)} `;
    if (i < n) { const am = (a0 + a1) / 2, bx = cx + Math.cos(am) * rx * 1.12, by = cy + Math.sin(am) * ry * 1.16; d += `Q ${bx.toFixed(1)} ${by.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)} `; }
  }
  return d + `Q ${cx} ${cy + ry * 0.35} ${(cx - rx).toFixed(1)} ${cy}`;
};

/** A person for scale in the secondary line, walking: legs and arms swing on a stride, the body bobs with each step. */
const Walker: React.FC<{ x: number; gy: number; t: number; dim: string; op: number; dir?: 1 | -1; moving?: boolean }> = ({ x, gy, t, dim, op, dir = 1, moving = true }) => {
  const sw = moving ? Math.sin(t * Math.PI * 2.2) : 0, bob = moving ? Math.abs(Math.sin(t * Math.PI * 2.2)) * 3 : 0, hip = gy - 44 - bob;
  return <g opacity={op} transform={`translate(${x} 0) scale(${dir} 1)`} fill="none" stroke={dim} strokeWidth={6} strokeLinecap="round">
    <circle cx={0} cy={gy - 112 - bob} r={14} />
    <path d={`M 0 ${gy - 96 - bob} L 0 ${hip} L ${14 * sw} ${gy} M 0 ${hip} L ${-14 * sw} ${gy} M 0 ${gy - 82 - bob} L ${-16 * sw} ${gy - 56 - bob} M 0 ${gy - 82 - bob} L ${16 * sw} ${gy - 56 - bob}`} />
  </g>;
};
/** A bird as two strokes that flap, drifting on a slow circle. */
const Bird: React.FC<{ x: number; y: number; t: number; dim: string; op: number; k?: number }> = ({ x, y, t, dim, op, k = 1 }) => {
  const f = Math.sin(t * Math.PI * 3 + x) * 10 * k;
  return <path d={`M ${x - 22 * k} ${y - f} Q ${x - 10 * k} ${y - 6 * k} ${x} ${y} Q ${x + 10 * k} ${y - 6 * k} ${x + 22 * k} ${y - f}`} fill="none" stroke={dim} strokeWidth={5} strokeLinecap="round" opacity={op} />;
};

const CounterLand: React.FC<SceneProps> = ({ palette, at = 0, title = 'The Great Banyan, Kolkata', label = 'YEARS OLD', values = [250] }) => {
  const p = usePalette(LINE_ART, palette), t = useT(at), ink = p.ink, fill = p.paper;
  const d = (a: number, dd = 0.8) => ramp(t, a, dd, (x) => x);
  const target = values[0] ?? 0, roll = inOut((t - 1.4) / 1.8), v = Math.round(target * roll);
  const landed = t > 3.2, under = d(3.25, 0.4);
  const tx = 640, gy = 880, cy = 560;
  // the Great Banyan is a grove from one tree: a long low crown held up by pillar roots that became trunks
  const pillars = [-430, -350, -255, -150, 150, 250, 345, 430].map((dx, i) => ({ x: tx + dx, w: 20 + (i % 3) * 8, at: 1.0 + i * 0.1 }));
  const hangs = [-395, -300, -200, -110, 100, 200, 300, 390].map((dx, i) => ({ x: tx + dx + 18, y1: cy + 90 + (i % 3) * 45 }));
  return (
    <Stage bg={p.ground} fixed={<Title text={title} u={ramp(t, 0.1, 0.6)} ink={ink} />}>
      <Ground x0={140} x1={1780} y={gy} u={d(0, 0.6)} dim={p.dim} />
      <Ln d={`${canopy(tx, cy, 520, 230, 19)} Z`} u={d(0.15, 1.0)} ink={ink} fill={fill} />
      {/* the old trunk: a braid of strands, flared at the foot */}
      <Ln d={`M ${tx - 85} ${gy} Q ${tx - 50} ${gy - 120} ${tx - 60} ${cy} L ${tx + 60} ${cy} Q ${tx + 50} ${gy - 120} ${tx + 85} ${gy} Z`} u={d(0.4, 0.8)} ink={ink} fill={fill} />
      <Ln d={`M ${tx - 28} ${gy - 6} Q ${tx - 20} ${gy - 140} ${tx - 30} ${cy + 10} M ${tx + 22} ${gy - 6} Q ${tx + 14} ${gy - 160} ${tx + 26} ${cy + 10}`} u={d(0.7, 0.6)} ink={p.dim} w={6} />
      <Ln d={`M ${tx - 60} ${cy + 4} Q ${tx - 220} ${cy - 50} ${tx - 400} ${cy - 30} M ${tx + 60} ${cy + 4} Q ${tx + 220} ${cy - 60} ${tx + 410} ${cy - 30} M ${tx} ${cy} L ${tx + 6} ${cy - 150}`} u={d(0.75, 0.6)} ink={ink} w={LW2} />
      {pillars.map((r, i) => <Ln key={i} d={`M ${r.x - r.w / 2} ${gy} L ${r.x - r.w / 2 + 3} ${cy + 20} L ${r.x + r.w / 2 - 3} ${cy + 20} L ${r.x + r.w / 2} ${gy} Z`} u={d(r.at, 0.45)} ink={ink} fill={fill} w={LW2} />)}
      {/* the hanging roots sway a little in the air, each on its own beat */}
      {hangs.map((r, i) => { const sway = 7 * Math.sin(t * 1.3 + i * 1.1) * ramp(t, 2.0, 1.0);
        return <Ln key={i} d={`M ${r.x} ${cy + 24} Q ${r.x + sway * 0.4} ${(cy + 24 + r.y1) / 2} ${r.x + (i % 2 ? 3 : -3) + sway} ${r.y1}`} u={d(1.6 + i * 0.05, 0.4)} ink={p.dim} w={6} />; })}
      {[0, 1, 2].map((i) => <Bird key={i} x={tx - 260 + i * 150 + 40 * Math.sin(t * 0.5 + i * 2)} y={cy - 300 - i * 30 + 12 * Math.cos(t * 0.7 + i)} t={t} dim={p.dim} op={d(2.4 + i * 0.2, 0.4)} k={0.9 - i * 0.12} />)}
      {/* a person for scale, in the secondary line, walking in toward the grove */}
      <Walker x={tx + 600 - 110 * ramp(t, 2.0, 3.6)} gy={gy} t={t} dim={p.dim} op={d(2.0, 0.4)} dir={-1} moving={t > 2.0 && t < 5.6} />
      {/* the counter on a heritage board planted in the ground, drawn on in the same line: two posts, a board with an
          inner rule. It answers the tree across the frame, so the right third is not empty sky. The count is set to
          fit the board whatever the number or the label's script */}
      {(() => { const bx = 1300, bw = 400, by = 400, bh = 330, mx = bx + bw / 2, lf = fitTitle(label, 44, bw - 96, { family: MONO, weight: 700, spacing: ls(label, 3) }, 0.85), nf = fitTitle(String(target), 150, bw - 70, { family: GROT, weight: 700 }, 0.4).size;
        return <g>
          <Ln d={`M ${bx + 90} ${gy} L ${bx + 90} ${by + bh} M ${bx + bw - 90} ${gy} L ${bx + bw - 90} ${by + bh}`} u={d(1.0, 0.4)} ink={ink} w={LW2} />
          <Ln d={`M ${bx} ${by} L ${bx + bw} ${by} L ${bx + bw} ${by + bh} L ${bx} ${by + bh} Z`} u={d(1.1, 0.5)} ink={ink} fill={fill} />
          <Ln d={`M ${bx + 22} ${by + 22} L ${bx + bw - 22} ${by + 22} L ${bx + bw - 22} ${by + bh - 22} L ${bx + 22} ${by + bh - 22} Z`} u={d(1.3, 0.5)} ink={p.dim} w={4} />
          <g opacity={d(1.2, 0.4)}>
            <text x={mx} y={by + 175} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={nf} fill={ink} style={{ fontVariantNumeric: 'tabular-nums' }}>{v}</text>
            {lf.lines.map((l, i) => <text key={i} x={mx} y={by + 252 + i * lf.size * 1.05 - (lf.lines.length - 1) * 8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={lf.size} letterSpacing={ls(l, 3)} fill={landed ? ink : p.dim}>{l}</text>)}
          </g>
          {under > 0 && <path d={`M ${mx - 145 * inOut(under)} ${by + 200} L ${mx + 145 * inOut(under)} ${by + 200}`} stroke={p.accent} strokeWidth={12} strokeLinecap="round" />}
        </g>; })()}
    </Stage>
  );
};

export const LINE_ART_LOOKS = [LINE_ART];
export const LINE_ART_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'line-art/draw-on': DrawOn,
  'line-art/you-dot': YouDot,
  'line-art/pair-compare': PairCompare,
  'line-art/counter-land': CounterLand,
};
