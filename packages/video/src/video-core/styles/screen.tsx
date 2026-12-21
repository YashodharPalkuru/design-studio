// Screen Walkthrough ("App Walkthrough"): the product's own window floats on a calm desktop with a soft shadow.
// A cursor moves on eased paths and presses on click; keystrokes show in a small pill. A pixel mascot (hard-edged,
// low-res in a sharp world) hops through the UI and every hop changes something real. Chapter pill top left,
// frosted caption pill at the bottom, a spotlight freeze to land the point.
//   Browser walk   add a task in a task app; the mascot hops down the list ticking rows; spotlight on the count
//   Terminal type  type a build command; output runs as a time-lapse with a speed tag; the mascot cheers at the end
//   Spotlight freeze  undo a sent mail; the camera pushes on the "undone" toast, the rest darkens and holds still
import React from 'react';
import { FitLines, W, H, Stage, Cam, clamp, inOut, lerp, ramp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';

const INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', GROT = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", "Inter", sans-serif';

export const SCREEN_WALKTHROUGH: Look = { id: 'screen-walkthrough', title: 'App Walkthrough', fonts: { display: INTER, text: INTER, mono: MONO },
  // ground = wallpaper, ground2 = wallpaper light, ink = UI text, paper = window, accent = the mascot, dim = UI lines
  palette: { ground: '#2b2f3a', ground2: '#4a5266', ink: '#1f2328', paper: '#ffffff', accent: '#ff7a1a', dim: '#d0d7de' }, feel: { ease: 'in-out', maxSpeed: 0.5 } };
const GLASS = '#f4f5f7', DARKWIN = '#1e1f24', UI = '#2f6df6', MUTED = '#6e7781';

// ------------------------------------------------------------------ the mascot: our own pixel bot, 12 × 12 cells
// . empty, o body, d dark body, e eye, w visor, a antenna, f foot
const BOT_IDLE = [
  '.....aa.....',
  '.....aa.....',
  '......o.....',
  '..oooooooo..',
  '.oowwwwwwoo.',
  '.owweewweeo.',
  '.owweewweeo.',
  '.oowwwwwwoo.',
  '..oooooooo..',
  '..dooooood..',
  '...f....f...',
  '..ff....ff..',
];
const BOT_CROUCH = ['............', '.....aa.....', '.....aa.....', '..oooooooo..', '.oowwwwwwoo.', '.owweewweeo.', '.owweewweeo.', '.oowwwwwwoo.', '.oooooooooo.', '.dooooooood.', '..ff....ff..', '.fff....fff.'];
const BOT_JUMP = ['....aa......', '....aa......', '.....o......', '..oooooooo..', '.oowwwwwwoo.', '.owweewweeo.', '.owweewweeo.', '.oowwwwwwoo.', '..oooooooo..', '...doooood..', '...f....f...', '...f....f...'];
type Pose = 'idle' | 'crouch' | 'jump';
const Bot: React.FC<{ x: number; y: number; px?: number; pose?: Pose; blink?: boolean; look?: number; p: Palette }> = ({ x, y, px = 9, pose = 'idle', blink = false, look = 0, p }) => {
  const g = pose === 'crouch' ? BOT_CROUCH : pose === 'jump' ? BOT_JUMP : BOT_IDLE, cells: React.ReactNode[] = [];
  g.forEach((row, r) => row.split('').forEach((c, k) => {
    if (c === '.') return;
    let fill = c === 'o' ? p.accent : c === 'd' ? '#c2560c' : c === 'w' ? '#2a1a10' : c === 'a' ? '#ffd2a8' : c === 'f' ? '#2a1a10' : '#ffffff';
    if (c === 'e' && blink) fill = '#2a1a10';
    const dx = c === 'e' ? look : 0;
    cells.push(<rect key={`${r}-${k}`} x={x + (k - 6 + dx) * px} y={y + (r - 12) * px} width={px} height={px} fill={fill} />);
  }));
  return <g shapeRendering="crispEdges">{cells}</g>;
};
/** Square pixel puffs where the mascot lands. */
const Dust: React.FC<{ x: number; y: number; u: number; px?: number }> = ({ x, y, u, px = 8 }) => u <= 0 || u >= 1 ? null : (
  <g shapeRendering="crispEdges" opacity={1 - u}>{[-1, 1].flatMap((s) => [0, 1, 2].map((k) => <rect key={`${s}${k}`} x={x + s * (40 + u * 70 + k * 18) - px / 2} y={y - 10 - k * 8 - u * 14} width={px} height={px} fill="#c9ced6" />))}</g>
);
const Sparkles: React.FC<{ x: number; y: number; u: number; p: Palette }> = ({ x, y, u, p }) => u <= 0 || u >= 1 ? null : (
  <g shapeRendering="crispEdges" opacity={1 - u}>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, r = 50 + u * 110; return <g key={i} transform={`translate(${x + Math.cos(a) * r} ${y + Math.sin(a) * r})`}><rect x={-4} y={-12} width={8} height={24} fill={i % 2 ? p.accent : '#ffd2a8'} /><rect x={-12} y={-4} width={24} height={8} fill={i % 2 ? p.accent : '#ffd2a8'} /></g>; })}</g>
);

// ------------------------------------------------------------------ desktop, windows, overlays
const Desk: React.FC<{ p: Palette; id: string }> = ({ p, id }) => (
  <g>
    <defs>
      <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="1"><stop offset={0} stopColor={p.ground2} /><stop offset={1} stopColor={p.ground} /></linearGradient>
      <radialGradient id={`${id}-glow`} cx="30%" cy="20%" r="70%"><stop offset={0} stopColor="#ffffff" stopOpacity={0.14} /><stop offset={1} stopColor="#ffffff" stopOpacity={0} /></radialGradient>
      <filter id={`${id}-sh`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx={0} dy={28} stdDeviation={34} floodColor="#000" floodOpacity={0.38} /></filter>
      <filter id={`${id}-soft`}><feGaussianBlur stdDeviation={5} /></filter>
      <filter id={`${id}-haze`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={120} /></filter>
      <filter id={`${id}-grain`}><feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={3} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" /></filter>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}-wall)`} />
    {/* a soft wallpaper: big blurred colour shapes, as a real desktop has, so the windows sit on something */}
    <g filter={`url(#${id}-haze)`} opacity={0.5}>
      <ellipse cx={W * 0.18} cy={H * 0.86} rx={620} ry={340} fill={p.accent} opacity={0.55} />
      <ellipse cx={W * 0.86} cy={H * 0.18} rx={560} ry={300} fill="#7c6cf0" opacity={0.45} />
      <ellipse cx={W * 0.62} cy={H * 1.02} rx={520} ry={220} fill="#2bb3a3" opacity={0.35} />
    </g>
    <rect width={W} height={H} fill={`url(#${id}-glow)`} />
    <rect width={W} height={H} filter={`url(#${id}-grain)`} />
  </g>
);
const Window: React.FC<{ x: number; y: number; w: number; h: number; id: string; dark?: boolean; title?: string; url?: string; children?: React.ReactNode }> = ({ x, y, w, h, id, dark = false, title, url, children }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={16} fill={dark ? DARKWIN : '#ffffff'} filter={`url(#${id}-sh)`} />
    <rect x={x} y={y} width={w} height={54} rx={16} fill={dark ? '#2a2c33' : GLASS} />
    <rect x={x} y={y + 38} width={w} height={16} fill={dark ? '#2a2c33' : GLASS} />
    <line x1={x} x2={x + w} y1={y + 54} y2={y + 54} stroke={dark ? '#000' : '#d8dde3'} strokeWidth={1.5} />
    {['#ff5f57', '#febc2e', '#28c840'].map((c, i) => <circle key={i} cx={x + 28 + i * 24} cy={y + 27} r={7.5} fill={c} />)}
    {url && <><rect x={x + w / 2 - 260} y={y + 12} width={520} height={30} rx={15} fill="#ffffff" stroke="#d8dde3" /><text x={x + w / 2} y={y + 33} textAnchor="middle" fontFamily={INTER} fontSize={17} fill={MUTED}>{url}</text></>}
    {title && <text x={x + w / 2} y={y + 33} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={17} fill={dark ? '#9aa0aa' : MUTED}>{title}</text>}
    {/* toolbar right: share and more icons, then the signed-in person, as real apps have */}
    {w > 700 && <g transform={`translate(${x + w - 30} ${y + 27})`}>
      <circle r={13} fill="#7c6cf0" /><text y={5} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={13} fill="#fff">A</text>
      <g transform="translate(-40 0)" fill={dark ? '#9aa0aa' : MUTED}><circle cx={-6} r={2.4} /><circle r={2.4} /><circle cx={6} r={2.4} /></g>
      <g transform="translate(-74 0)" fill="none" stroke={dark ? '#9aa0aa' : MUTED} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M -6 2 v 6 h 12 v -6 M 0 -8 v 11 M -4 -4 l 4 -4 l 4 4" /></g>
    </g>}
    <g>{children}</g>
  </g>
);
const Cursor: React.FC<{ x: number; y: number; press: number }> = ({ x, y, press }) => (
  <g transform={`translate(${x} ${y}) scale(${1 - 0.12 * Math.sin(clamp(press) * Math.PI)})`}>
    {press > 0 && press < 1 && <circle r={18 + 34 * press} fill="none" stroke={UI} strokeWidth={4} opacity={1 - press} />}
    <path d="M 0 0 L 0 40 L 10 31 L 18 49 L 26 45 L 18 28 L 32 28 Z" fill="#111" stroke="#fff" strokeWidth={2.5} strokeLinejoin="round" />
  </g>
);
/** Frosted pills: the chapter (top left), the caption (bottom centre), a keystroke and a speed tag. */
const Pill: React.FC<{ x: number; y: number; text: string; on: number; anchor?: 'start' | 'middle'; size?: number; dark?: boolean; accentDot?: boolean }> = ({ x, y, text, on, anchor = 'start', size = 38, dark = true, accentDot }) => {
  if (on <= 0) return null;
  const w = text.length * size * 0.56 + (accentDot ? 64 : 44), x0 = anchor === 'middle' ? x - w / 2 : x;
  return (
    <g opacity={clamp(on * 1.5)} transform={`translate(0 ${(1 - clamp(on)) * 12})`}>
      <rect x={x0} y={y - size - 10} width={w} height={size + 30} rx={(size + 30) / 2} fill={dark ? '#14161b' : '#ffffff'} opacity={dark ? 0.78 : 0.9} />
      {accentDot && <rect x={x0 + 22} y={y - size / 2 - 6} width={14} height={14} fill="#ff7a1a" shapeRendering="crispEdges" />}
      <text x={x0 + (accentDot ? 46 : 22)} y={y} fontFamily={INTER} fontWeight={600} fontSize={size} fill={dark ? '#ffffff' : '#1f2328'}>{text}</text>
    </g>
  );
};
/** Spotlight: everything outside the hole darkens. */
const Spot: React.FC<{ x: number; y: number; w: number; h: number; on: number }> = ({ x, y, w, h, on }) => on <= 0 ? null :
  <path d={`M -200 -200 H ${W + 200} V ${H + 200} H -200 Z M ${x} ${y + 14} q 0 -14 14 -14 H ${x + w - 14} q 14 0 14 14 V ${y + h - 14} q 0 14 -14 14 H ${x + 14} q -14 0 -14 -14 Z`} fill="#000" fillRule="evenodd" opacity={0.55 * clamp(on)} />;

const typedAt = (s: string, t: number, at: number, cps = 14) => s.slice(0, clamp(Math.floor((t - at) * cps), 0, s.length));

/** Keep the app window framed while the camera pushes: a window that fits the view stays whole in it, a bigger one
 *  fills it (the view never shows past the window's edge). Box = [x, y, w, h]; pad keeps the frame off the edge. */
const framed = (cx: number, cy: number, zoom: number, [x, y, w, h]: [number, number, number, number], pad = 24): [number, number] => {
  const axis = (c: number, lo: number, hi: number, full: number) => {
    const half = full / (2 * zoom);
    return hi - lo + 2 * pad <= 2 * half ? clamp(c, hi + pad - half, lo - pad + half) : clamp(c, lo + half, hi - half);
  };
  return [axis(cx, x, x + w, W), axis(cy, y, y + h, H)];
};

// ------------------------------------------------------------------ Browser walk
/** Task app: add a task, the mascot hops down the list ticking rows. Items may carry a tag: 'Fix the contrast|Design'. */
const BrowserWalk: React.FC<SceneProps> = ({ palette, at = 0, title = 'Today', sub = 'Each hop ticks a task', label = '1 · Add a task',
  items = ['Back up the photos', 'Renew the domain', 'Read chapter three', 'Book a bike service', 'Order a USB-C cable'] }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette), id = 'bw', frame = Math.round(t * 30);
  const X = 250, Y = 110, WW = 1420, HH = 830, side = 300, mx = X + side + 60, rowH = 84;
  const tagOf = new Map(items.map((s) => s.split('|') as [string, string | undefined])), names = items.map((s) => s.split('|')[0]);
  const add: [number, number] = [X + WW - 150, Y + 128], typedText = names[names.length - 1];
  const typeAt = 1.1, enter = 2.0, typedNow = typedAt(typedText, t, typeAt, typedText.length / 0.85);
  const newRow = ramp(t, enter, 0.35, inOut), rows = [typedText, ...names.slice(0, -1)];
  // cursor: start bottom right, to Add (click 0.95), then away
  const c1 = ramp(t, 0.35, 0.6, inOut), c2 = ramp(t, 2.2, 0.6, inOut);
  const cur: [number, number] = [lerp(lerp(1500, add[0], c1), 1560, c2), lerp(lerp(900, add[1] + 10, c1), 1000, c2)];
  const press = clamp((t - 0.95) / 0.35);
  // mascot hops row to row from 2.3 s, one row every 0.42 s; landing ticks the row
  const hop0 = 2.35, hopT = 0.42, n = 4, k = clamp(Math.floor((t - hop0) / hopT), -1, n - 1), f = clamp((t - hop0 - k * hopT) / hopT);
  const rowY = (i: number) => Y + 250 + i * rowH - (1 - newRow) * rowH * (i === 0 ? 0 : 1);
  const botX = X + WW - 80, botRowY = (i: number) => rowY(i) + 26;
  const fromY = k < 0 ? Y : botRowY(k), toY = botRowY(Math.min(n - 1, k + 1));
  const inHop = t >= hop0 - hopT && k < n - 1 && t < hop0 + (n - 1) * hopT;
  const hk = t < hop0 ? clamp((t - (hop0 - hopT)) / hopT) : f;
  const by = t < hop0 - hopT ? Y : inHop ? lerp(t < hop0 ? Y : fromY, t < hop0 ? botRowY(0) : toY, hk) - Math.sin(hk * Math.PI) * 70 : botRowY(n - 1);
  const pose: Pose = inHop ? (hk < 0.15 || hk > 0.9 ? 'crouch' : 'jump') : 'idle';
  const ticked = (i: number) => t >= hop0 + i * hopT - 0.02;
  const doneN = rows.filter((_, i) => i < n && ticked(i)).length;
  const spot = ramp(t, 4.15, 0.35, inOut), badge: [number, number, number, number] = [mx + 260, Y + 92, 170, 52];
  // camera follows the action: push in on the button and the typing, ease out to the list for the hops, then the badge
  const inA = ramp(t, 0.45, 0.6, inOut), outA = ramp(t, 2.05, 0.55, inOut);
  const camA: [number, number, number] = [lerp(W / 2, X + WW - 620, inA), lerp(H / 2, Y + 300, inA), lerp(1, 1.32, inA)];
  const camB: [number, number, number] = [X + WW - 560, Y + 420, 1.12];
  const cz = lerp(lerp(camA[2], camB[2], outA), 1.22, spot), ccx = lerp(lerp(camA[0], camB[0], outA), badge[0] + 85, spot), ccy = lerp(lerp(camA[1], camB[1], outA), badge[1] + 120, spot);
  const look = cur[0] < botX - 40 ? -1 : cur[0] > botX + 40 ? 1 : 0;
  return (
    <Stage bg={p.ground}>
      <Desk p={p} id={id} />
      <Cam zoom={cz} cx={framed(ccx, ccy, cz, [X, Y, WW, HH])[0]} cy={framed(ccx, ccy, cz, [X, Y, WW, HH])[1]}>
        <Window x={X} y={Y} w={WW} h={HH} id={id} url="tasks.example/today">
          <rect x={X} y={Y + 54} width={side} height={HH - 54} fill="#f6f8fa" />
          <line x1={X + side} x2={X + side} y1={Y + 54} y2={Y + HH} stroke="#e1e4e8" strokeWidth={1.5} />
          {['Today', 'Upcoming', 'Projects', 'Someday'].map((s, i) => <g key={s}>
            {i === 0 && <rect x={X + 16} y={Y + 90} width={side - 32} height={48} rx={10} fill="#e7efff" />}
            <rect x={X + 36} y={Y + 106 + i * 60} width={16} height={16} rx={4} fill={i === 0 ? UI : '#c4c9d0'} />
            <text x={X + 66} y={Y + 121 + i * 60} fontFamily={INTER} fontWeight={i === 0 ? 600 : 500} fontSize={22} fill={i === 0 ? UI : '#424a53'}>{s}</text></g>)}
          <text x={X + 36} y={Y + HH - 40} fontFamily={INTER} fontWeight={500} fontSize={20} fill={MUTED}>+ New list</text>
          <FitLines text={title} x={mx} y={Y + 136} size={48} maxW={Math.max(160, badge[0] - mx - 30)} family={INTER} weight={700} minK={0.5} fill={p.ink} />
          <rect x={badge[0]} y={badge[1] + 4} width={badge[2]} height={44} rx={22} fill={doneN ? '#e6f4ea' : '#eef1f4'} />
          <text x={badge[0] + badge[2] / 2} y={badge[1] + 34} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={22} fill={doneN ? '#1a7f37' : MUTED}>{`${doneN} of ${n + 1} done`}</text>
          <rect x={add[0] - 80} y={add[1] - 26} width={160} height={52} rx={12} fill={UI} opacity={press > 0 && press < 1 ? 0.85 : 1} />
          <text x={add[0]} y={add[1] + 8} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={22} fill="#fff">+ Add task</text>
          {/* the input row while typing */}
          {t > 1.0 && t < enter + 0.05 && <g>
            <rect x={mx - 10} y={Y + 180} width={WW - side - 100} height={64} rx={12} fill="#fff" stroke={UI} strokeWidth={2.5} />
            <text x={mx + 50} y={Y + 222} fontFamily={INTER} fontSize={26} fill={p.ink}>{typedNow}<tspan fill={UI}>{frame % 16 < 8 ? '|' : ''}</tspan></text></g>}
          {rows.map((s, i) => { if (i === 0 && t < enter) return null; const y = rowY(i), done = i < n && ticked(i), o = i === 0 ? newRow : 1;
            return <g key={s} opacity={o} transform={`translate(${i === 0 ? (1 - newRow) * -20 : 0} 0)`}>
              <line x1={mx - 10} x2={X + WW - 40} y1={y + rowH - 12} y2={y + rowH - 12} stroke="#eaeef2" strokeWidth={1.5} />
              <circle cx={mx + 16} cy={y + 32} r={15} fill={done ? UI : '#fff'} stroke={done ? UI : '#afb8c1'} strokeWidth={2.5} />
              {done && <path d={`M ${mx + 9} ${y + 32} l 5 6 l 10 -12`} fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />}
              <text x={mx + 50} y={y + 41} fontFamily={INTER} fontSize={26} fill={done ? '#8c959f' : p.ink} textDecoration={done ? 'line-through' : undefined}>{s}</text>
              <rect x={X + WW - 260} y={y + 16} width={110} height={32} rx={16} fill={['#fff1e5', '#e7efff', '#eaf6ec', '#f6eaff', '#fff8c5'][i % 5]} />
              <text x={X + WW - 205} y={y + 39} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={17} fill="#57606a">{tagOf.get(s) ?? ['Home', 'Work', 'Study', 'Bike', 'Shop'][i % 5]}</text>
            </g>; })}
          {/* below the list: a collapsed Upcoming group and a day progress bar, so the page is a real app, not a list on white */}
          <g opacity={0.9}>
            <text x={mx} y={Y + 250 + 5 * rowH + 52} fontFamily={INTER} fontWeight={600} fontSize={20} fill={MUTED}>{'›  Upcoming  ·  3'}</text>
            <rect x={mx} y={Y + HH - 40} width={WW - side - 100} height={10} rx={5} fill="#eef1f4" />
            <rect x={mx} y={Y + HH - 40} width={(WW - side - 100) * (doneN / (n + 1))} height={10} rx={5} fill="#1a7f37" />
            <text x={mx} y={Y + HH - 54} fontFamily={INTER} fontWeight={500} fontSize={17} fill={MUTED}>Today’s progress</text>
          </g>
          <Bot x={botX} y={by} px={8} pose={pose} blink={frame % 75 < 4} look={look} p={p} />
          {Array.from({ length: n }, (_, i) => <Dust key={i} x={botX} y={botRowY(i)} u={(t - (hop0 + i * hopT)) / 0.35} />)}
        </Window>
        <Cursor x={cur[0]} y={cur[1]} press={press} />
        <Spot x={badge[0] - 14} y={badge[1] - 8} w={badge[2] + 28} h={68} on={spot} />
      </Cam>
      <Pill x={70} y={84} text={label} on={ramp(t, 0.2, 0.3)} accentDot />
      {t > typeAt && t < enter + 0.3 && <Pill x={W - 300} y={H - 60} text={t > enter - 0.05 ? '⏎ Enter' : `⌨ ${typedNow.slice(-1) || ' '}`} on={1} size={28} />}
      <Pill x={W / 2} y={H - 56} text={sub} on={ramp(t, 2.6, 0.3)} anchor="middle" size={40} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Terminal type
const TerminalType: React.FC<SceneProps> = ({ palette, at = 0, title = 'npm run build', sub = 'It builds while you watch', label = '2 · Build it',
  items = ['resolving 214 packages', 'checking types', 'compiling 142 modules', 'bundling scenes', 'optimising images', 'rendering 48 previews', 'minifying 3 chunks', 'writing dist/', 'hashing assets', 'running smoke tests'] }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette), id = 'tt', frame = Math.round(t * 30);
  const X = 200, Y = 170, WW = 1140, HH = 720, cmd = typedAt(title, t, 0.5, title.length / 0.8), enter = 1.4;
  const lapse = clamp((t - 1.5) / 2.2), N = items.length, lines = Math.min(N, Math.floor(lapse * N + 0.999)), done = t > 3.8;
  const mood: Pose = done && t < 4.3 ? 'jump' : t > 1.5 && !done ? (frame % 10 < 5 ? 'crouch' : 'idle') : 'idle';
  const jumpY = done ? -Math.sin(clamp((t - 3.8) / 0.5) * Math.PI) * 60 : 0;
  return (
    <Stage bg={p.ground}>
      <Desk p={p} id={id} />
      <Cam zoom={lerp(1, 1.06, ramp(t, 0, 5, inOut))} cx={W / 2 - 40}>
        {/* the idle pane: an editor behind, softly out of focus while the build runs */}
        <g filter={lapse > 0 && !done ? `url(#${id}-soft)` : undefined} opacity={0.95}>
          <Window x={1020} y={110} w={760} h={620} id={id} title="scene.tsx">
            {Array.from({ length: 16 }, (_, i) => <g key={i}><text x={1046} y={196 + i * 32} fontFamily={MONO} fontSize={16} fill="#afb8c1">{i + 1}</text>
              <rect x={1090 + (i % 4) * 24} y={182 + i * 32} width={120 + rnd(i * 3) * 380} height={14} rx={4} fill={['#cf222e', '#0550ae', '#8250df', '#116329'][i % 4]} opacity={0.35} /></g>)}
          </Window>
        </g>
        {done && <rect x={X - 4} y={Y - 4} width={WW + 8} height={HH + 8} rx={19} fill="none" stroke="#3fb950" strokeWidth={4} opacity={1 - ramp(t, 4.1, 0.9)} />}
        <Window x={X} y={Y} w={WW} h={HH} id={id} dark title="~/studio — zsh">
          <text x={X + 40} y={Y + 110} fontFamily={MONO} fontSize={30} fill="#7ee787">$ <tspan fill="#e6edf3">{cmd}</tspan>{t < enter && <tspan fill="#e6edf3">{frame % 16 < 8 ? '█' : ''}</tspan>}</text>
          {t > enter && Array.from({ length: Math.min(lines, 11) }, (_, i) => { const li = Math.max(0, lines - 11) + i, finished = li < lines - 1 || done, ms = 300 + Math.round(rnd(li * 5 + 1) * 3900);
            return <text key={li} x={X + 40} y={Y + 160 + i * 40} fontFamily={MONO} fontSize={24} fill={finished ? '#8b949e' : '#e6edf3'}>
              <tspan fill={finished ? '#3fb950' : '#d29922'}>{finished ? '✓' : ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'][frame % 8]}</tspan>
              <tspan fill="#79c0ff">{` [${String(li + 1).padStart(2, '0')}/${N}]`}</tspan>{` ${items[li]}`}
              {finished && <tspan fill="#6e7681">{`  ${(ms / 1000).toFixed(1)} s`}</tspan>}</text>; })}
          {t > 1.5 && <g>
            <rect x={X + 40} y={Y + HH - 90} width={WW - 80} height={14} rx={7} fill="#30363d" />
            <rect x={X + 40} y={Y + HH - 90} width={(WW - 80) * lapse} height={14} rx={7} fill={done ? '#3fb950' : '#58a6ff'} />
            <text x={X + 40} y={Y + HH - 40} fontFamily={MONO} fontSize={24} fill={done ? '#3fb950' : '#8b949e'}>{done ? '✓ built in 42 s' : `${Math.round(lapse * 100)}%`}</text></g>}
        </Window>
        <Bot x={X + WW - 200} y={Y + jumpY} px={8} pose={mood} blink={frame % 70 < 4} look={-1} p={p} />
        <Sparkles x={X + WW - 200} y={Y - 50} u={(t - 3.85) / 0.7} p={p} />
      </Cam>
      <Pill x={70} y={84} text={label} on={ramp(t, 0.2, 0.3)} accentDot />
      {t > 0.5 && t < enter + 0.3 && <Pill x={W - 300} y={H - 60} text={t > enter - 0.05 ? '⏎ Enter' : `⌨ ${cmd.slice(-1) || ' '}`} on={1} size={28} />}
      {lapse > 0 && !done && <Pill x={W - 260} y={160} text="▶▶ ×8" on={ramp(t, 1.5, 0.2)} size={30} />}
      {done && (() => { const u = ramp(t, 3.95, 0.4, inOut), x = lerp(W + 20, W - 520, u);
        return <g opacity={clamp(u * 2)}><rect x={x} y={120} width={460} height={110} rx={18} fill="#ffffff" filter={`url(#${id}-sh)`} />
          <circle cx={x + 56} cy={175} r={24} fill="#1a7f37" /><path d={`M ${x + 45} 175 l 8 9 l 15 -18`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
          <text x={x + 100} y={166} fontFamily={INTER} fontWeight={700} fontSize={26} fill="#1f2328">Build ready</text>
          <text x={x + 100} y={200} fontFamily={INTER} fontSize={20} fill={MUTED}>dist/ · 48 previews · 0 errors</text></g>; })()}
      <Pill x={W / 2} y={H - 56} text={sub} on={ramp(t, 1.8, 0.3)} anchor="middle" size={40} />
    </Stage>
  );
};

// ------------------------------------------------------------------ State takeover (signature)
type Theme = { wall: string; win: string; side: string; text: string; muted: string; line: string; glass: string; card: string };
const LIGHT: Theme = { wall: '#2b2f3a', win: '#ffffff', side: '#f6f8fa', text: '#1f2328', muted: MUTED, line: '#e1e4e8', glass: GLASS, card: '#f6f8fa' };
const DARK: Theme = { wall: '#121419', win: DARKWIN, side: '#25272e', text: '#e6edf3', muted: '#8b949e', line: '#30363d', glass: '#2a2c33', card: '#2a2c33' };
/** A settings window in one theme; the toggle shows `on` (0-1). */
const Settings: React.FC<{ th: Theme; X: number; Y: number; WW: number; HH: number; on: number; id: string; prevDark: number }> = ({ th, X, Y, WW, HH, on, id, prevDark }) => {
  const side = 300, mx = X + side + 60, tg = { x: X + WW - 190, y: Y + 214 };
  const pv = { x: mx, y: Y + 470, w: 560, h: 300 }, pth = prevDark > 0.5 ? DARK : LIGHT;
  return (
    <g>
      <rect x={X} y={Y} width={WW} height={HH} rx={16} fill={th.win} filter={`url(#${id}-sh)`} />
      <rect x={X} y={Y} width={WW} height={54} rx={16} fill={th.glass} /><rect x={X} y={Y + 38} width={WW} height={16} fill={th.glass} />
      {['#ff5f57', '#febc2e', '#28c840'].map((c, i) => <circle key={i} cx={X + 28 + i * 24} cy={Y + 27} r={7.5} fill={c} />)}
      <text x={X + WW / 2} y={Y + 34} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={18} fill={th.muted}>Settings</text>
      <rect x={X} y={Y + 54} width={side} height={HH - 54} fill={th.side} />
      <line x1={X + side} x2={X + side} y1={Y + 54} y2={Y + HH} stroke={th.line} strokeWidth={1.5} />
      {['General', 'Appearance', 'Notifications', 'Privacy', 'Storage'].map((n, i) => <g key={n}>
        {i === 1 && <rect x={X + 16} y={Y + 84 + i * 60} width={side - 32} height={48} rx={10} fill={th === DARK ? '#2f3b55' : '#e7efff'} />}
        <rect x={X + 36} y={Y + 100 + i * 60} width={16} height={16} rx={4} fill={i === 1 ? UI : th.muted} opacity={i === 1 ? 1 : 0.5} />
        <text x={X + 66} y={Y + 115 + i * 60} fontFamily={INTER} fontWeight={i === 1 ? 600 : 500} fontSize={22} fill={i === 1 ? UI : th.text}>{n}</text></g>)}
      <text x={mx} y={Y + 140} fontFamily={INTER} fontWeight={700} fontSize={48} fill={th.text}>Appearance</text>
      {/* dark mode row */}
      <text x={mx} y={Y + 224} fontFamily={INTER} fontWeight={600} fontSize={30} fill={th.text}>Dark mode</text>
      <text x={mx} y={Y + 258} fontFamily={INTER} fontSize={20} fill={th.muted}>Use a dark background in every window</text>
      <rect x={tg.x - 46} y={tg.y - 25} width={92} height={50} rx={25} fill={on > 0.5 ? UI : th === DARK ? '#3a3d45' : '#d0d7de'} />
      <circle cx={tg.x - 21 + 42 * on} cy={tg.y} r={20} fill="#ffffff" />
      <line x1={mx} x2={X + WW - 60} y1={Y + 300} y2={Y + 300} stroke={th.line} strokeWidth={1.5} />
      <text x={mx} y={Y + 360} fontFamily={INTER} fontWeight={600} fontSize={30} fill={th.text}>Accent colour</text>
      {[UI, '#8250df', '#1a7f37', '#bf3989', '#9a6700'].map((c, i) => <circle key={c} cx={X + WW - 330 + i * 56} cy={Y + 350} r={18} fill={c} stroke={i === 0 ? th.text : 'none'} strokeWidth={3} />)}
      <line x1={mx} x2={X + WW - 60} y1={Y + 410} y2={Y + 410} stroke={th.line} strokeWidth={1.5} />
      {/* preview card: a little app in the chosen theme */}
      <text x={mx} y={pv.y - 14} fontFamily={INTER} fontWeight={600} fontSize={20} fill={th.muted}>PREVIEW</text>
      <rect x={pv.x} y={pv.y} width={pv.w} height={pv.h} rx={14} fill={pth.win} stroke={th.line} strokeWidth={2} />
      <rect x={pv.x} y={pv.y} width={pv.w} height={36} rx={14} fill={pth.glass} /><rect x={pv.x} y={pv.y + 24} width={pv.w} height={12} fill={pth.glass} />
      <rect x={pv.x} y={pv.y + 36} width={140} height={pv.h - 36} fill={pth.side} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={pv.x + 170} y={pv.y + 70 + i * 52} width={[300, 240, 330, 200][i]} height={18} rx={9} fill={pth.text} opacity={0.75} />)}
      {[0, 1, 2].map((i) => <rect key={i} x={pv.x + 20} y={pv.y + 66 + i * 40} width={90} height={14} rx={7} fill={pth.muted} opacity={0.6} />)}
      <rect x={pv.x + pv.w + 40} y={pv.y} width={WW - side - 60 - pv.w - 100} height={pv.h} rx={14} fill={th.card} />
      <text x={pv.x + pv.w + 70} y={pv.y + 60} fontFamily={INTER} fontWeight={600} fontSize={24} fill={th.text}>Schedule</text>
      {['Always', 'Sunset to sunrise', 'Never'].map((n, i) => <g key={n}><circle cx={pv.x + pv.w + 84} cy={pv.y + 112 + i * 54} r={12} fill="none" stroke={i === 0 ? UI : th.muted} strokeWidth={3} />{i === 0 && <circle cx={pv.x + pv.w + 84} cy={pv.y + 112} r={6} fill={UI} />}
        <text x={pv.x + pv.w + 110} y={pv.y + 120 + i * 54} fontFamily={INTER} fontSize={22} fill={th.text}>{n}</text></g>)}
    </g>
  );
};
const StateTakeover: React.FC<SceneProps> = ({ palette, at = 0, sub = 'Every window follows the switch', label = '3 · Go dark' }) => {
  const t = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette), id = 'st', frame = Math.round(t * 30);
  const X = 300, Y = 130, WW = 1320, HH = 820, tg: [number, number] = [X + WW - 190, Y + 214];
  // cursor to the toggle, click at 1.05 s; the dark state grows from the toggle, takes over, then folds into the preview
  const c1 = ramp(t, 0.25, 0.75, inOut), c2 = ramp(t, 1.4, 0.6, inOut);
  const cur: [number, number] = [lerp(lerp(1500, tg[0] + 6, c1), 1700, c2), lerp(lerp(980, tg[1] + 6, c1), 1010, c2)];
  const press = clamp((t - 1.05) / 0.35), on = ramp(t, 1.05, 0.2, inOut);
  const grow = ramp(t, 1.15, 0.65, inOut), fold = ramp(t, 3.55, 0.5, inOut);
  const pv = { x: X + 360, y: Y + 470, w: 560, h: 300 };
  // circle: centre moves from the toggle to the preview card as it folds; radius covers the screen, then the card
  const ccx = lerp(tg[0], pv.x + pv.w / 2, fold), ccy = lerp(tg[1], pv.y + pv.h / 2, fold), r = lerp(lerp(0, 2300, grow), 0, fold);
  const push = ramp(t, 0.35, 0.65, inOut) * (1 - ramp(t, 1.2, 0.6, inOut));
  const hop = t > 1.25 && t < 1.75 ? Math.sin(((t - 1.25) / 0.5) * Math.PI) : 0;
  const botX = X + WW - 360, botY = Y - hop * 70;
  return (
    <Stage bg={p.ground}>
      <Desk p={p} id={id} />
      <defs><clipPath id={`${id}-dark`}><circle cx={ccx} cy={ccy} r={Math.max(0.01, r)} /></clipPath></defs>
      <Cam zoom={1 + 0.14 * push} cx={lerp(W / 2, tg[0] - 200, push)} cy={lerp(H / 2, tg[1] + 120, push)}>
        <Settings th={LIGHT} X={X} Y={Y} WW={WW} HH={HH} on={on} id={id} prevDark={fold > 0.5 ? 1 : 0} />
        {r > 0.5 && <g clipPath={`url(#${id}-dark)`}>
          <rect x={-400} y={-400} width={W + 800} height={H + 800} fill={DARK.wall} />
          <Settings th={DARK} X={X} Y={Y} WW={WW} HH={HH} on={on} id={id} prevDark={1} />
        </g>}
        {r > 0.5 && fold < 1 && <circle cx={ccx} cy={ccy} r={r} fill="none" stroke={UI} strokeWidth={4} opacity={0.6 * (1 - grow) + 0.6 * fold} />}
        <Bot x={botX} y={botY} px={8} pose={hop > 0.1 ? 'jump' : t > 1.1 && t < 1.25 ? 'crouch' : 'idle'} blink={frame % 75 < 4} look={cur[0] < botX - 40 ? -1 : 1} p={p} />
        <Cursor x={cur[0]} y={cur[1]} press={press} />
      </Cam>
      <Pill x={70} y={84} text={label} on={ramp(t, 0.2, 0.3)} accentDot />
      <Pill x={W / 2} y={H - 56} text={sub} on={ramp(t, 1.9, 0.3)} anchor="middle" size={40} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Spotlight freeze (signature)
/** The one promise to remember: a mail app sends, the cursor hits Undo, and the moment the toast says the send is
 *  undone the camera pushes in 1.2x on it, the rest darkens to 55% and everything holds still for 1.5 s. */
const SpotlightFreeze: React.FC<SceneProps> = ({ palette, at = 0, title = 'Sending undone', sub = 'Nothing left your outbox', label = '4 · Undo send',
  items = ['Quarterly numbers', 'Re: bike service on Friday', 'Photos from the trip', 'Your domain renews soon', 'Chapter three notes'] }) => {
  const tReal = useT(at), p = usePalette(SCREEN_WALKTHROUGH, palette), id = 'sf';
  // freeze: from 2.75 s to 4.25 s the clock of everything inside the window stops
  const fz0 = 2.75, fz1 = 4.25, t = tReal < fz0 ? tReal : tReal < fz1 ? fz0 : tReal - (fz1 - fz0), frame = Math.round(t * 30);
  const X = 230, Y = 110, WW = 1460, HH = 840, side = 320, mx = X + side + 50;
  const send: [number, number] = [X + WW - 170, Y + HH - 90];
  // cursor: to Send (click 0.7), the toast rises (1.0), cursor to Undo (click 2.1), the toast turns to "undone" (2.35)
  const toast = { x: X + side + 30, y: Y + HH - 150, w: 520, h: 76 };
  const undo: [number, number] = [toast.x + toast.w - 80, toast.y + 40];
  const c1 = ramp(t, 0.1, 0.55, inOut), c2 = ramp(t, 1.3, 0.7, inOut), c3 = ramp(tReal, 4.4, 0.5, inOut);
  const cur: [number, number] = [lerp(lerp(lerp(1500, send[0], c1), undo[0], c2), 1720, c3), lerp(lerp(lerp(700, send[1] + 6, c1), undo[1] + 4, c2), 1010, c3)];
  const pressSend = clamp((t - 0.7) / 0.35), pressUndo = clamp((t - 2.1) / 0.35);
  const sent = ramp(t, 0.8, 0.3, inOut), up = ramp(t, 1.0, 0.35, inOut), undone = t >= 2.35;
  const back = ramp(t, 2.4, 0.4, inOut); // the draft slides back in
  const spot = ramp(tReal, fz0 - 0.35, 0.35, inOut) * (1 - ramp(tReal, fz1, 0.35, inOut));
  const cz = lerp(1, 1.2, spot), ccx = lerp(W / 2, toast.x + toast.w / 2, spot), ccy = lerp(H / 2, toast.y + toast.h / 2 - 40, spot);
  const draft = 1 - sent + back * sent;
  return (
    <Stage bg={p.ground}>
      <Desk p={p} id={id} />
      <Cam zoom={cz} cx={framed(ccx, ccy, cz, [X, Y, WW, HH])[0]} cy={framed(ccx, ccy, cz, [X, Y, WW, HH])[1]}>
        <Window x={X} y={Y} w={WW} h={HH} id={id} url="mail.example/inbox">
          <rect x={X} y={Y + 54} width={side} height={HH - 54} fill="#f6f8fa" />
          <line x1={X + side} x2={X + side} y1={Y + 54} y2={Y + HH} stroke="#e1e4e8" strokeWidth={1.5} />
          {['Inbox', 'Drafts', 'Sent', 'Outbox'].map((s, i) => { const n = i === 0 ? 12 : i === 1 ? (undone ? 1 : 0) + 2 : i === 3 ? (t > 0.8 && !undone ? 1 : 0) : 0;
            return <g key={s}>
              {i === 0 && <rect x={X + 16} y={Y + 90} width={side - 32} height={48} rx={10} fill="#e7efff" />}
              <text x={X + 44} y={Y + 121 + i * 60} fontFamily={INTER} fontWeight={i === 0 ? 600 : 500} fontSize={22} fill={i === 0 ? UI : '#424a53'}>{s}</text>
              {n > 0 && <text x={X + side - 40} y={Y + 121 + i * 60} textAnchor="end" fontFamily={INTER} fontWeight={600} fontSize={20} fill={i === 3 ? '#bc4c00' : MUTED}>{n}</text>}</g>; })}
          {items.map((s, i) => <g key={s}>
            <line x1={mx - 20} x2={X + WW} y1={Y + 150 + i * 76} y2={Y + 150 + i * 76} stroke="#eaeef2" strokeWidth={1.5} />
            <circle cx={mx + 18} cy={Y + 112 + i * 76} r={18} fill={['#ffd8b5', '#c8e1ff', '#d2f4d3', '#f0d4ff', '#fff3b0'][i % 5]} />
            <text x={mx + 54} y={Y + 120 + i * 76} fontFamily={INTER} fontWeight={i < 2 ? 600 : 400} fontSize={24} fill={p.ink}>{s}</text>
            <text x={X + WW - 40} y={Y + 120 + i * 76} textAnchor="end" fontFamily={INTER} fontSize={19} fill={MUTED}>{['09:12', '08:40', 'Tue', 'Mon', 'Sun'][i]}</text></g>)}
          {/* the compose card: slides away on Send, back on Undo */}
          {draft > 0.02 && <g opacity={draft} transform={`translate(0 ${(1 - draft) * 120})`}>
            <rect x={X + WW - 590} y={Y + HH - 470} width={550} height={430} rx={14} fill="#fff" stroke="#d0d7de" strokeWidth={1.5} filter={`url(#${id}-sh)`} />
            <rect x={X + WW - 590} y={Y + HH - 470} width={550} height={54} rx={14} fill="#24292f" />
            <text x={X + WW - 566} y={Y + HH - 435} fontFamily={INTER} fontWeight={600} fontSize={20} fill="#fff">To: Priya · {items[0]}</text>
            {[0, 1, 2, 3].map((k) => <rect key={k} x={X + WW - 560} y={Y + HH - 380 + k * 44} width={[460, 420, 480, 260][k]} height={14} rx={7} fill="#d8dee4" />)}
            <rect x={send[0] - 80} y={send[1] - 26} width={160} height={52} rx={12} fill={UI} />
            <text x={send[0]} y={send[1] + 8} textAnchor="middle" fontFamily={INTER} fontWeight={600} fontSize={22} fill="#fff">Send</text>
          </g>}
          {/* the toast */}
          {up > 0 && <g opacity={clamp(up * 2)} transform={`translate(0 ${(1 - up) * 40})`}>
            <rect x={toast.x} y={toast.y} width={toast.w} height={toast.h} rx={14} fill="#24292f" />
            {undone ? <>
              <circle cx={toast.x + 44} cy={toast.y + 38} r={18} fill="#3fb950" />
              <path d={`M ${toast.x + 35} ${toast.y + 38} l 6 7 l 12 -14`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
              <FitLines text={title} x={toast.x + 80} y={toast.y + 47} size={28} maxW={toast.w - 300} family={INTER} weight={700} minK={0.6} fill="#fff" />
              <text x={toast.x + toast.w - 30} y={toast.y + 47} textAnchor="end" fontFamily={INTER} fontWeight={500} fontSize={20} fill="#8b949e">draft restored</text>
            </> : <>
              <text x={toast.x + 30} y={toast.y + 47} fontFamily={INTER} fontWeight={500} fontSize={26} fill="#fff">Message sent</text>
              <rect x={toast.x + toast.w - 220} y={toast.y + 54} width={(1 - clamp((t - 1.0) / 1.6)) * 200} height={5} rx={2.5} fill="#58a6ff" />
              <text x={undo[0]} y={undo[1] + 8} textAnchor="middle" fontFamily={INTER} fontWeight={700} fontSize={26} fill="#58a6ff">Undo</text>
            </>}
          </g>}
          <Bot x={X + WW - 120} y={Y} px={8} pose={undone && t < 2.9 ? 'jump' : 'idle'} blink={frame % 75 < 4} look={cur[0] < X + WW - 160 ? -1 : 0} p={p} />
        </Window>
        <Spot x={toast.x - 6} y={toast.y - 6} w={toast.w + 12} h={toast.h + 12} on={spot} />
        <Cursor x={cur[0]} y={cur[1]} press={t < 1.3 ? pressSend : pressUndo} />
      </Cam>
      <Pill x={70} y={84} text={label} on={ramp(tReal, 0.2, 0.3)} accentDot />
      <Pill x={W / 2} y={H - 56} text={sub} on={ramp(tReal, fz0 - 0.1, 0.3)} anchor="middle" size={40} />
    </Stage>
  );
};

export const SCREEN_LOOKS = [SCREEN_WALKTHROUGH];
export const SCREEN_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'screen-walkthrough/browser-walk': BrowserWalk,
  'screen-walkthrough/terminal-type': TerminalType,
  'screen-walkthrough/state-takeover': StateTakeover,
  'screen-walkthrough/spotlight-freeze': SpotlightFreeze,
};
void GROT;
