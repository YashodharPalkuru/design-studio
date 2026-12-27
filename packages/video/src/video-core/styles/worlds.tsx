// Illustrated worlds family: drawn worlds with their own rules, for stories, history and size.
//   Scale Zoom      flat vector space; a zoom out through sizes (sand to Earth); things side by side with a ruler
//   History Comic   inked panels on warm paper with halftone, captions and speech bubbles; a comic timeline
//   Manga Action    black and white with screen tones, focus lines and big sound words; a page of slanted panels
//   Pixel Diorama   pixel art with depth: parallax layers, light shafts, soft focus and a dialogue box; a quest map
//   Low-poly World  a small faceted island seen from above that turns slowly; houses drop in one by one
import React from 'react';
import { W, H, Stage, Cam, Grain, Vignette, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, stepped, typed, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';
import { BOOK, DISPLAY, ENGRAVED as CAPS, glyphs, isIndic, wrapWords, solid } from './type.ts';
import { HISTORY_COMIC, Puppet, withArt } from './history-comic.tsx';
// CAPS comes from type.ts, not diorama.tsx: diorama imports PIXEL_DIORAMA from here, so importing back would be a cycle
// that leaves PIXEL_DIORAMA unset when the built package loads diorama first.
const QUEST_TEXT = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif';

const GROT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif', HAND = '"Caveat", "Noto Sans Telugu", "Noto Sans Devanagari", cursive';  // Indic fallbacks: a Telugu or Hindi title shapes in Noto, not the system monospace

const hexRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const shade = (h: string, k: number) => { const [r, g, b] = hexRgb(h); const f = (v: number) => Math.round(clamp(v * k, 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; };

// ------------------------------------------------------------------ Scale Zoom
export const SCALE_ZOOM: Look = { id: 'scale-zoom', title: 'Size Zoom', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#1d2052', ground2: '#252a63', ink: '#fff4e2', paper: '#fff4e2', accent: '#ffc84a', dim: '#9298d4' }, feel: { ease: 'overshoot', maxSpeed: 0.25 } };

const FLAT = ['#ff8a65', '#ffcf5c', '#7ed6a5', '#6ec3ff', '#c49bff', '#ff9ec7', '#9fe0d0'];
const sizeText = (m: number) => m < 0.01 ? `${+(m * 1000).toPrecision(2)} mm` : m < 1 ? `${+(m * 100).toPrecision(2)} cm` : m < 1000 ? `${+m.toPrecision(3)} m` : `${Math.round(m / 1000).toLocaleString('en-IN')} km`;
const parseThing = (s: string) => { const [name, size = '1', kind = 'dot'] = s.split('|'); return { name, size: +size, kind }; };

/** A flat silhouette of `kind`, `h` px tall, standing on (x, base). */
const Thing: React.FC<{ kind: string; h: number; x: number; base: number; col: string; ink: string }> = ({ kind, h, x, base, col, ink }) => {
  const d = shade(col, 0.75);
  switch (kind) {
    case 'bug': return <g><ellipse cx={x} cy={base - h * 0.45} rx={h * 0.9} ry={h * 0.4} fill={col} /><circle cx={x + h * 0.95} cy={base - h * 0.55} r={h * 0.28} fill={d} />
      {[-0.5, 0, 0.5].map((o) => <line key={o} x1={x + o * h} x2={x + o * h - h * 0.2} y1={base - h * 0.2} y2={base} stroke={d} strokeWidth={Math.max(1, h * 0.08)} />)}</g>;
    case 'person': return <g><circle cx={x} cy={base - h * 0.89} r={h * 0.11} fill={col} />
      <rect x={x - h * 0.13} y={base - h * 0.76} width={h * 0.26} height={h * 0.4} rx={h * 0.08} fill={col} />
      <rect x={x - h * 0.12} y={base - h * 0.4} width={h * 0.1} height={h * 0.4} rx={h * 0.04} fill={d} /><rect x={x + h * 0.02} y={base - h * 0.4} width={h * 0.1} height={h * 0.4} rx={h * 0.04} fill={d} /></g>;
    case 'tree': return <g><rect x={x - h * 0.05} y={base - h * 0.45} width={h * 0.1} height={h * 0.45} fill={shade('#a0704a', 1)} /><circle cx={x} cy={base - h * 0.66} r={h * 0.32} fill={col} /><circle cx={x - h * 0.12} cy={base - h * 0.72} r={h * 0.12} fill={shade(col, 1.12)} /></g>;
    case 'box': return <g><rect x={x - h * 1.6} y={base - h * 0.92} width={h * 3.2} height={h * 0.8} rx={h * 0.12} fill={col} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - h * 1.45 + i * h * 0.6} y={base - h * 0.8} width={h * 0.45} height={h * 0.3} rx={h * 0.05} fill={shade(col, 1.25)} />)}
      <circle cx={x - h * 1.0} cy={base - h * 0.12} r={h * 0.12} fill={ink} opacity={0.8} /><circle cx={x + h * 1.0} cy={base - h * 0.12} r={h * 0.12} fill={ink} opacity={0.8} /></g>;
    case 'tower': return <g><polygon points={`${x - h * 0.14},${base} ${x + h * 0.14},${base} ${x + h * 0.03},${base - h * 0.88} ${x - h * 0.03},${base - h * 0.88}`} fill={col} />
      <rect x={x - h * 0.006} y={base - h} width={h * 0.012} height={h * 0.13} fill={col} /><rect x={x - h * 0.07} y={base - h * 0.6} width={h * 0.14} height={h * 0.03} fill={d} /></g>;
    case 'mountain': return <g><polygon points={`${x - h * 1.3},${base} ${x},${base - h} ${x + h * 1.3},${base}`} fill={col} /><polygon points={`${x},${base - h} ${x + h * 1.3},${base} ${x + h * 0.3},${base}`} fill={d} />
      <polygon points={`${x - h * 0.26},${base - h * 0.8} ${x},${base - h} ${x + h * 0.26},${base - h * 0.8} ${x + h * 0.08},${base - h * 0.74} ${x - h * 0.06},${base - h * 0.82}`} fill="#fff" /></g>;
    default: return <circle cx={x} cy={base - h / 2} r={h / 2} fill={col} />;
  }
};

const Stars: React.FC<{ p: Palette; n?: number }> = ({ p, n = 90 }) => <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 300) * H * 0.75} r={1 + rnd(i + 600) * 2.2} fill={p.ink} opacity={0.2 + rnd(i + 900) * 0.4} />)}</g>;

const ScaleLadder: React.FC<SceneProps> = ({ palette, at = 0, title = 'From a grain of sand to Earth', items = ['Grain of sand|0.001|dot', 'Ant|0.004|bug', 'Child|1.1|person', 'Tower|330|tower', 'Mountain|8849|mountain', 'Earth|12742000|planet'] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette), things = items.map(parseThing);
  const base = 860, target = 440, slot = 1.0, move = 0.6;
  const lk = things.map((th) => Math.log10(target / th.size));
  const s = clamp((t - 0.5) / slot, 0, things.length - 1), i0 = Math.min(things.length - 2, Math.floor(s)), fr = s - i0;
  const logK = lerp(lk[i0], lk[i0 + 1], inOut(clamp(fr / move))), k = Math.pow(10, logK);
  const pos = i0 + inOut(clamp(fr / move)), cur = Math.round(pos);
  const planet = things.find((th) => th.kind === 'planet'), pr = planet ? (planet.size / 2) * k : 0;
  // on the last step the planet rises from under the ground line to sit whole in frame
  const lift = planet && things[things.length - 1] === planet && i0 === things.length - 2 ? inOut(clamp(fr / move)) : 0, pcy = base + pr - 2 * pr * lift;
  return (
    <Stage bg={p.ground}>
      <Stars p={p} />
      {/* the ground is the planet's surface until the planet is small enough to draw whole */}
      {planet && (pr > 20000 ? <rect x={0} y={base} width={W} height={H - base} fill={FLAT[3]} /> : <circle cx={W / 2} cy={pcy} r={pr} fill={FLAT[3]} />)}
      {planet && pr <= 20000 && pr > 40 && <path d={`M ${W / 2 - pr * 0.5} ${pcy - pr * 0.4} q ${pr * 0.3} ${-pr * 0.4} ${pr * 0.7} ${-pr * 0.1} q ${pr * 0.2} ${pr * 0.3} ${-pr * 0.2} ${pr * 0.5} z`} fill={FLAT[2]} />}
      {things.map((th, i) => ({ th, i })).reverse().filter(({ th }) => th.kind !== 'planet').map(({ th, i }) => {
        const hp = th.size * k; if (hp < 0.6 || hp > target * 3.2) return null;
        return <g key={i} opacity={clamp((target * 3.2 - hp) / target)}><Thing kind={th.kind} h={hp} x={W / 2} base={base} col={FLAT[i % FLAT.length]} ink={p.ground} /></g>;
      })}
      <line x1={0} x2={W} y1={base} y2={base} stroke={p.ink} strokeOpacity={0.25} strokeWidth={2} />
      <text x={100} y={130} fontFamily={GROT} fontWeight={700} fontSize={54} fill={p.ink}>{title}</text>
      {/* the name follows the camera, not the clock, so a thing is named for the whole time it is on screen */}
      {things.map((th, i) => { const on = clamp(1 - Math.abs(pos - i) * 1.6); return on > 0 && (
        <g key={i} opacity={on} transform={`translate(100 ${230 + (1 - on) * 20})`}>
          <text fontFamily={GROT} fontWeight={700} fontSize={84} fill={FLAT[i % FLAT.length]}>{th.name}</text>
          <text y={64} fontFamily={MONO} fontSize={40} fill={p.ink}>{`≈ ${sizeText(th.size)}`}</text>
        </g>); })}
      <g transform={`translate(${W - 420} ${H - 80})`}>
        {things.map((_, i) => <circle key={i} cx={i * 60} cy={0} r={i === cur ? 12 : 7} fill={i === cur ? p.accent : p.dim} />)}
      </g>
    </Stage>
  );
};

const SizeCompare: React.FC<SceneProps> = ({ palette, at = 0, title = 'How tall?', items = ['Person|1.75|person', 'Bus|3.2|box', 'Tree|12|tree'] }) => {
  const t = useT(at), p = usePalette(SCALE_ZOOM, palette), things = items.map(parseThing);
  const base = 900, top = 280, k = (base - top) / Math.max(...things.map((x) => x.size));
  const slotW = (W - 300) / things.length;
  return (
    <Stage bg={p.ground}>
      <Stars p={p} n={50} />
      {/* faint metre ruler */}
      {Array.from({ length: Math.floor((base - top) / k) + 2 }, (_, m) => <g key={m} opacity={0.6}>
        <line x1={48} x2={W - 80} y1={base - m * k} y2={base - m * k} stroke={p.dim} strokeWidth={m % 5 ? 1 : 2} strokeDasharray={m % 5 ? '4 10' : undefined} />
        {m % 5 === 0 && m > 0 && <text x={48} y={base - m * k - 14} fontFamily={MONO} fontSize={40} fill={p.ink}>{`${m} m`}</text>}</g>)}
      <rect x={0} y={base} width={W} height={H - base} fill={p.ground2} />
      {things.map((th, i) => { const grow = ramp(t, 0.5 + i * 0.7, 0.6, back), cx = 220 + slotW * (i + 0.5), hp = th.size * k * grow;
        return <g key={i}>
          <Thing kind={th.kind} h={Math.max(0.1, hp)} x={cx} base={base} col={FLAT[(i + 2) % FLAT.length]} ink={p.ground} />
          <g opacity={ramp(t, 1.0 + i * 0.7, 0.4)}>
            <text x={cx} y={base - th.size * k - 40} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.accent}>{sizeText(th.size)}</text>
            <text x={cx} y={base + 80} textAnchor="middle" fontFamily={GROT} fontWeight={600} fontSize={44} fill={p.ink}>{th.name}</text>
          </g>
        </g>; })}
      <text x={110} y={130} fontFamily={GROT} fontWeight={700} fontSize={64} fill={p.ink}>{title}</text>
    </Stage>
  );
};

// ------------------------------------------------------------------ History Comic
// HISTORY_COMIC lives in history-comic.tsx (imported above), so that file needs nothing from this one: no import cycle.
export { HISTORY_COMIC };

const Halftone: React.FC<{ id: string; color: string; size?: number }> = ({ id, color, size = 14 }) => (
  <defs><pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={size / 2} cy={size / 2} r={size * 0.26} fill={color} /></pattern></defs>
);


const Bubble: React.FC<{ x: number; y: number; w: number; text: string; tail: [number, number]; ink: string; paper: string; on: number }> = ({ x, y, w, text, tail, ink, paper, on }) => {
  const words = text.split(' '), lines: string[] = []; let cur = '';
  for (const wd of words) { if ((cur + ' ' + wd).trim().length > Math.floor(w / 26)) { lines.push(cur.trim()); cur = wd; } else cur += ' ' + wd; }
  if (cur.trim()) lines.push(cur.trim());
  const h = 40 + lines.length * 50; // 42 px speech: over the 40 px floor on screen
  return <g opacity={clamp(on * 3)} transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, on)})`}>
    <path d={`M ${-w / 2 + 40} ${h / 2} L ${tail[0]} ${tail[1]} L ${-w / 2 + 100} ${h / 2}`} fill={paper} stroke={ink} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.4} fill={paper} stroke={ink} strokeWidth={5} />
    <rect x={-w / 2 + 34} y={h / 2 - 8} width={72} height={14} fill={paper} />
    {lines.map((l, i) => <text key={i} x={0} y={-h / 2 + 62 + i * 50} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={42} fill={ink}>{l.toUpperCase()}</text>)}
  </g>;
};

/** A small prop for each panel, cycling: candle, telegraph, bulb. */
const Prop: React.FC<{ kind: number; x: number; y: number; ink: string; accent: string; glow: number }> = ({ kind, x, y, ink, accent, glow }) => {
  const k = kind % 3;
  if (k === 0) return <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth={5}><rect x={-20} y={-110} width={40} height={110} fill="#fff3d6" /><path d={`M 0 -112 q -14 -26 0 -52 q 14 26 0 52`} fill={accent} opacity={0.6 + 0.4 * glow} /></g>;
  if (k === 1) return <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth={5} fill="none"><line x1={0} y1={0} x2={0} y2={-300} /><line x1={-60} y1={-270} x2={60} y2={-270} /><path d="M -60 -270 Q -200 -230 -340 -275 M 60 -270 Q 200 -230 340 -275" strokeWidth={3} />
    <circle cx={-60} cy={-278} r={8} fill={ink} /><circle cx={60} cy={-278} r={8} fill={ink} /></g>;
  return <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth={5}>
    {glow > 0 && Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <line key={i} x1={Math.cos(a) * 80} y1={-130 + Math.sin(a) * 80} x2={Math.cos(a) * (80 + 40 * glow)} y2={-130 + Math.sin(a) * (80 + 40 * glow)} stroke={accent} strokeWidth={7} />; })}
    <circle cx={0} cy={-130} r={58} fill={glow > 0 ? '#ffe680' : '#fff'} /><rect x={-26} y={-78} width={52} height={50} fill="#bdb3a0" /></g>;
};

const PanelStrip: React.FC<SceneProps> = ({ palette, at = 0, items = ['1820|A candle was the only light at night.', '1870|Wires began to carry messages.', '1879|Then a glass bulb glowed for hours!'] }) => {
  const t = useT(at), p = usePalette(HISTORY_COMIC, palette);
  const pw = 540, ph = 760, gap = 36, x0 = (W - (pw * 3 + gap * 2)) / 2, y0 = 160; // the year tags sit whole inside the frame through the drift
  return (
    <Stage bg={p.ground}>
      <Halftone id="hc-dots" color={p.ground2} size={16} />
      <rect width={W} height={H} fill="url(#hc-dots)" />
      <Cam cx={W / 2 + lerp(-20, 20, inOut(t / 6))} zoom={1.02}>
        {items.slice(0, 3).map((it, i) => { const [year, line = ''] = it.split('|'), on = ramp(t, 0.3 + i * 1.2, 0.5, back), x = x0 + i * (pw + gap);
          const cols = ['#cfe4f2', '#f6d9a8', '#f2c6c0'];
          return <g key={i} opacity={clamp(on * 2)} transform={`translate(${x + pw / 2} ${y0 + ph / 2}) rotate(${(1 - on) * (i % 2 ? 4 : -4)}) scale(${lerp(0.85, 1, on)}) translate(${-pw / 2} ${-ph / 2})`}>
            <defs><clipPath id={`hc-clip${i}`}><rect width={pw} height={ph} /></clipPath><Halftone id={`hc-sky${i}`} color={shade(cols[i], 0.86)} size={18} /></defs>
            <g clipPath={`url(#hc-clip${i})`}>
              <rect width={pw} height={ph} fill={cols[i]} /><rect width={pw} height={ph * 0.6} fill={`url(#hc-sky${i})`} />
              <path d={`M 0 ${ph - 170} Q ${pw / 2} ${ph - 210} ${pw} ${ph - 160} L ${pw} ${ph} L 0 ${ph} Z`} fill={shade(cols[i], 0.72)} stroke={p.ink} strokeWidth={5} />
              <Prop kind={i} x={pw * 0.72} y={ph - 175} ink={p.ink} accent={p.accent} glow={ramp(t, 1.1 + i * 1.2, 0.4)} />
              {/* the cut-paper puppets of the other History Comic scenes, so the strip matches them (they were flat stick toons) */}
              <Puppet x={pw * 0.3} y={ph - 150} s={0.86} side={i % 2 ? 'B' : 'A'} shadow={6} pose={{ arm: i === 2 ? lerp(20, -130, ramp(t, 1.0 + i * 1.2, 0.4, back)) : 20, fore: i === 2 ? -10 : -20, hop: 6 * Math.max(0, Math.sin(t * 2.6 + i)) }} />
            </g>
            <rect width={pw} height={ph} fill="none" stroke={p.ink} strokeWidth={9} />
            <g transform="translate(-14 -14)"><rect width={170} height={70} fill="#ffe14d" stroke={p.ink} strokeWidth={6} /><text x={85} y={50} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontSize={42} fill={p.ink}>{year}</text></g>
            <Bubble x={pw / 2} y={200} w={480} text={line} tail={[-90, 95]} ink={p.ink} paper={p.paper} on={ramp(t, 0.7 + i * 1.2, 0.35, back)} />
          </g>; })}
      </Cam>
      <Grain id="hc-grain" seed={Math.floor(t * 12)} op={0.1} />
    </Stage>
  );
};

const ComicTimeline: React.FC<SceneProps> = ({ palette, at = 0, title = 'How light got cheap', items = ['1820|Candles', '1850|Gas lamps', '1879|First bulb', '1962|First LED', '2014|LED in every home'] }) => {
  const t = useT(at), p = usePalette(HISTORY_COMIC, palette);
  // The pan ends by 4 s and rests on the last three cards, all whole (it used to be still travelling, cards cut at the edge).
  const step = 520, y = 600, n = items.length, travel = inOut(clamp((t - 0.6) / (Math.max(1, n - 1) * 0.85)));
  const camX = lerp(W / 2 - 200, 300 + Math.max(0, n - 2) * step, travel);
  return (
    <Stage bg={p.ground}>
      <Halftone id="ht-dots" color={p.ground2} size={16} />
      <rect width={W} height={H} fill="url(#ht-dots)" />
      <Cam cx={camX} cy={H / 2}>
        <path d={`M -400 ${y} L ${300 + n * step} ${y}`} stroke={p.ink} strokeWidth={14} strokeLinecap="round" />
        <path d={`M -400 ${y} L ${lerp(-400, 300 + n * step, travel + 0.08)} ${y}`} stroke={p.accent} strokeWidth={8} strokeLinecap="round" />
        {/* a cut-paper puppet (the style's own figure) walks the line with the camera and stops between the last two
            dates, so the timeline has someone living through it. It is drawn under the cards: passing a card it goes
            behind it, never over its words; it stops in the gap between nodes, clear of them */}
        {(() => { const walk = travel < 1 ? Math.sin(t * 9) : 0, px = lerp(300 - step * 0.8, 300 + (n - 1.6) * step, travel);
          return <Puppet x={px} y={y - 8} s={1.05} side="A" facing={-1} shadow={4} pose={{ legA: 18 * walk, legB: -18 * walk, arm: 10 + 20 * walk, fore: -15, arm2: travel >= 1 ? lerp(-10, 120, ramp(t, 4.3, 0.4, back)) : -10 - 20 * walk, fore2: -30, hop: 5 * Math.abs(walk) }} />; })()}
              {items.map((it, i) => { const [year, what = ''] = it.split('|'), x = 300 + i * step, up = i % 2 === 0;
          const on = ramp(t, 0.5 + i * 0.85 * (n / (n + 0.4)), 0.45, back), cy = up ? y - 230 : y + 230;
          // a date the camera has passed recedes as it reaches the left edge, so no card is ever left cut by the frame
          const sx = x - camX + W / 2, past = clamp((sx - 200 - 20) / 260 + 1) ;
          const ft = fitTitle(what.toUpperCase(), 44, 360, { family: GROT, weight: 700 }, 0.92), lh = ft.size * 1.08;
          return <g key={i} opacity={past}>
            <circle cx={x} cy={y} r={26} fill={p.paper} stroke={p.ink} strokeWidth={7} />
            <g opacity={clamp(on * 2)} transform={`translate(${x} ${cy}) rotate(${(i % 2 ? 3 : -3) * on}) scale(${on})`}>
              <line x1={0} y1={up ? 90 : -90} x2={0} y2={up ? 200 : -200} stroke={p.ink} strokeWidth={6} />
              <rect x={-200} y={-90} width={400} height={180} fill={p.paper} stroke={p.ink} strokeWidth={8} />
              <rect x={-200} y={-90} width={400} height={70} fill={i === n - 1 ? p.accent : '#ffe14d'} stroke={p.ink} strokeWidth={8} />
              <text x={0} y={-38} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontSize={48} fill={p.ink}>{year}</text>
              {ft.lines.map((l, k) => <text key={k} x={0} y={50 + ft.size * 0.36 + (k - (ft.lines.length - 1) / 2) * lh - ft.size * 0.36} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={ft.size} fill={p.ink}>{l}</text>)}
            </g>
          </g>; })}
</Cam>
      <g transform="translate(70 70)"><rect width={title.length * 36 + 70} height={96} fill={p.paper} stroke={p.ink} strokeWidth={8} /><text x={30} y={66} fontFamily={GROT} fontWeight={800} fontSize={54} fill={p.ink}>{title.toUpperCase()}</text></g>
      <Grain id="ht-grain" seed={Math.floor(t * 12)} op={0.1} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Manga Action
export const MANGA_ACTION: Look = { id: 'manga-action', title: 'Manga Action', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#f2efe6', ground2: '#d9d5ca', ink: '#131313', paper: '#f2efe6', accent: '#ef3d22', dim: '#8d8b86' }, feel: { ease: 'overshoot', maxSpeed: 0.3 } };

/** Focus lines: thin black wedges from the frame edge toward a clear centre; re-drawn on twos. */
const FocusLines: React.FC<{ cx: number; cy: number; r: number; seed: number; ink: string; n?: number }> = ({ cx, cy, r, seed, ink, n = 140 }) => (
  <g>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(i + seed * 7) * 0.04, w = 0.004 + rnd(i * 3 + seed) * 0.012, rr = r * (1 + rnd(i * 5 + seed) * 0.6), R = 2000;
    return <polygon key={i} points={`${cx + Math.cos(a - w) * R},${cy + Math.sin(a - w) * R} ${cx + Math.cos(a + w) * R},${cy + Math.sin(a + w) * R} ${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`} fill={ink} />; })}</g>
);

const Tone: React.FC<{ id: string; ink: string; size?: number; r?: number }> = ({ id, ink, size = 10, r = 0.3 }) => (
  <defs><pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx={size / 2} cy={size / 2} r={size * r} fill={ink} /></pattern></defs>
);

const SpeedLinesHit: React.FC<SceneProps> = ({ palette, at = 0, title = 'IT WORKED', sub = 'BOOM' }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), t2 = stepped(t, 12);
  const hit = ramp(t2, 0.4, 0.25, back), flash = clamp(1 - Math.abs(t2 - 0.4) * 6), shake = t2 > 0.4 && t2 < 0.9 ? (rnd(Math.floor(t2 * 12)) - 0.5) * 30 : 0;
  return (
    <Stage bg={p.ground}>
      <Tone id="ma-tone" ink={p.ink} size={12} r={0.22} />
      <g transform={`translate(${shake} ${shake * 0.6})`}>
        <rect width={W} height={H} fill="url(#ma-tone)" opacity={0.35} />
        <FocusLines cx={W / 2} cy={H / 2} r={lerp(900, 330, hit)} seed={Math.floor(t2 * 6)} ink={p.ink} />
        {[...sub].length <= 12
          ? <text x={W / 2 + 330} y={H / 2 - 210} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontStyle="italic" fontSize={fitTitle(sub, 220, 1120, { family: GROT, weight: 800, italic: true }, 0.3).size} fill={p.paper} stroke={p.ink} strokeWidth={14} paintOrder="stroke"
              transform={`rotate(-12 ${W / 2 + 330} ${H / 2 - 210}) scale(1)`} opacity={ramp(t2, 0.25, 0.15)}>{sub}</text>
          // a sentence is not a sound effect: it runs as a caption strip across the top
          : (() => { const fs = fitTitle(sub, 64, 1640, { family: GROT, weight: 800 }, 1); return <g opacity={ramp(t2, 0.25, 0.15)}>
              <rect x={100} y={70} width={W - 200} height={fs.lines.length * fs.size * 1.15 + 50} fill={p.paper} stroke={p.ink} strokeWidth={8} />
              {fs.lines.map((l, i) => <text key={i} x={W / 2} y={95 + fs.size + i * fs.size * 1.15} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontSize={fs.size} fill={p.ink}>{l}</text>)}
            </g>; })()}
        <g transform={`translate(${W / 2} ${H / 2 + 40}) rotate(-6) scale(${lerp(1.6, 1, hit)})`} opacity={clamp(hit * 2)}>
          {(() => { const ft = fitTitle(title, 180, 1680, { family: GROT, weight: 800 }); return ft.lines.map((l, i) => <text key={i} y={(i - (ft.lines.length - 1)) * ft.size * 1.05} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontSize={ft.size} fill={p.ink} stroke={p.paper} strokeWidth={22 * ft.size / 180} paintOrder="stroke">{l}</text>); })()}
          <rect x={-420} y={40} width={840} height={22} fill={p.accent} transform={`scale(${ramp(t2, 0.8, 0.3)} 1)`} />
        </g>
      </g>
      <rect width={W} height={H} fill="#fff" opacity={flash * 0.9} />
      <rect x={20} y={20} width={W - 40} height={H - 40} fill="none" stroke={p.ink} strokeWidth={12} />
    </Stage>
  );
};

const PanelPage: React.FC<SceneProps> = ({ palette, at = 0, title = 'THE CHIP WAKES UP', items = ['Night. The lab is empty.', 'One switch...', 'Then — a billion!'] }) => {
  const t = useT(at), p = usePalette(MANGA_ACTION, palette), t2 = stepped(t, 12);
  // four slanted panels, gutters 24 px; the last is the wide one the camera pushes into
  const P = [
    '40,40 1060,40 1000,470 40,470', '1084,40 1880,40 1880,470 1024,470',
    '40,494 760,494 700,1040 40,1040', '784,494 1880,494 1880,1040 724,1040'];
  const cen = [[540, 255], [1450, 255], [390, 767], [1300, 767]];
  const push = inOut(clamp((t - 3.6) / 1.2));
  return (
    <Stage bg={p.ground}>
      <Tone id="mp-tone" ink={p.ink} size={10} r={0.3} /><Tone id="mp-tone2" ink={p.ink} size={8} r={0.42} />
      <Cam cx={lerp(W / 2, 1300, push)} cy={lerp(H / 2, 767, push)} zoom={lerp(1, 1.7, push)}>
        {P.map((pts, i) => { const on = ramp(t2, 0.2 + i * 0.9, 0.2), [cx, cy] = cen[i];
          return <g key={i} opacity={on}>
            <defs><clipPath id={`mp-c${i}`}><polygon points={pts} /></clipPath></defs>
            <g clipPath={`url(#mp-c${i})`}>
              <rect width={W} height={H} fill={p.paper} />
              {i === 0 && <g><rect width={W} height={470} fill="url(#mp-tone2)" />{Array.from({ length: 9 }, (_, k) => <rect key={k} x={60 + k * 110} y={470 - 120 - rnd(k) * 220} width={90} height={400} fill={p.ink} />)}
                {Array.from({ length: 9 }, (_, k) => <rect key={`w${k}`} x={82 + k * 110} y={470 - 80 - rnd(k) * 220 + 30} width={18} height={18} fill={k === 4 ? p.paper : 'none'} />)}</g>}
              {i === 1 && <g><rect x={1024} y={40} width={900} height={440} fill="url(#mp-tone)" />
                <circle cx={cx} cy={cy + 30} r={110} fill={p.paper} stroke={p.ink} strokeWidth={10} /><circle cx={cx} cy={cy + 30} r={64} fill={p.accent} stroke={p.ink} strokeWidth={8} />
                <path d={`M ${cx + 120} ${cy - 140} q 80 60 30 150 l 40 10 q -40 30 -110 20`} fill={p.ink} transform={`translate(${-40 * ramp(t2, 1.6, 0.3)} ${50 * ramp(t2, 1.6, 0.3)})`} /></g>}
              {i === 2 && <g><FocusLines cx={cx} cy={cy + 40} r={150} seed={Math.floor(t2 * 6)} ink={p.ink} n={90} /><text x={cx} y={cy + 110} textAnchor="middle" fontFamily={GROT} fontWeight={800} fontSize={260} fill={p.ink}>!</text></g>}
              {i === 3 && <g><rect x={700} y={494} width={1200} height={560} fill="url(#mp-tone)" opacity={0.5} />
                <FocusLines cx={cx} cy={cy} r={260} seed={Math.floor(t2 * 6) + 3} ink={p.ink} n={120} />
                {(() => { const ft = fitTitle(title, 150, 940, { family: DISPLAY, weight: isIndic(title) ? 700 : 400 }), slam = 1 + 0.35 * (1 - easeOut(ramp(t2, 2.9, 0.25)));
                  // slammed lettering, as the sound effects: an ink outline, a paper outline, ink letters, landing big then settling
                  return <g transform={`translate(${cx} ${cy}) rotate(-4) scale(${slam}) translate(${-cx} ${-cy})`}>{ft.lines.map((l, k) => [[p.ink, ft.size * 0.3], [p.paper, ft.size * 0.17], [null, 0]].map(([c2, sw], j) => <text key={`${k}-${j}`} x={cx} y={cy + (k - (ft.lines.length - 1) / 2) * ft.size * 1.02} textAnchor="middle" dominantBaseline="central" fontFamily={DISPLAY} fontWeight={isIndic(title) ? 700 : 400} fontSize={ft.size} fill={c2 ? c2 as string : p.ink} stroke={(c2 as string) ?? 'none'} strokeWidth={sw as number} strokeLinejoin="round">{l}</text>))}</g>; })()}</g>}
            </g>
            <polygon points={pts} fill="none" stroke={p.ink} strokeWidth={9} />
            {items[i] && (() => {
              // a narration box as in the other manga scenes: serif lettering, ink border, offset ink shadow, typed on
              const size = 42, k = isIndic(items[i]) ? 0.82 : 0.58, max = i === 1 ? 560 : 640, lines = wrapWords(items[i], Math.floor((max - 50) / (size * k)));
              const w = Math.min(max, Math.max(...lines.map(glyphs)) * size * k + 54), h = lines.length * size * 1.25 + 34, wipe = clamp((t - 0.35 - i * 0.9) / 0.3);
              return <g transform={`translate(${Number(pts.split(' ')[0].split(',')[0]) + 34} ${Number(pts.split(' ')[0].split(',')[1]) + 30})`}>
                <rect x={10} y={10} width={w} height={h} fill={p.ink} /><rect width={w} height={h} fill={p.paper} stroke={p.ink} strokeWidth={6} />
                <g style={{ clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>{lines.map((l, j) => <text key={j} x={26} y={17 + size * (1 + j * 1.25) - size * 0.12} fontFamily={BOOK} fontWeight={700} fontSize={size} fill={p.ink}>{l}</text>)}</g></g>; })()}
          </g>; })}
      </Cam>
    </Stage>
  );
};

// ------------------------------------------------------------------ Pixel Diorama
export const PIXEL_DIORAMA: Look = { id: 'pixel-diorama', title: 'Pixel Quest', fonts: { display: MONO, text: MONO, mono: MONO },
  palette: { ground: '#1a1c2c', ground2: '#333c57', ink: '#f4f4f4', paper: '#f4f4f4', accent: '#ffcd75', dim: '#566c86' }, feel: { ease: 'stepped', maxSpeed: 0.3 } };

const PX = 8;
// 10x14 walker, two frames: . empty, k outline, s skin, h hair, c coat, b boots
const HERO = [
  ['...hhhh...', '..hhhhhh..', '..hsssss..', '..sskssk..', '..ssssss..', '...ssss...', '..cccccc..', '.cccccccc.', '.s.cccc.s.', '...cccc...', '...c..c...', '..cc..cc..', '..b....b..', '.bb....bb.'],
  ['...hhhh...', '..hhhhhh..', '..hsssss..', '..sskssk..', '..ssssss..', '...ssss...', '..cccccc..', '.cccccccc.', '.s.cccc.s.', '...cccc...', '...cc.c...', '...c..cc..', '...bb.b...', '...bb..bb.']];
const HERO_COL: Record<string, string> = { k: '#1a1c2c', s: '#f4c49b', h: '#5d275d', c: '#3b5dc9', b: '#29366f' };

const Sprite: React.FC<{ rows: string[]; x: number; y: number; px?: number; col: Record<string, string> }> = ({ rows, x, y, px = PX, col }) => (
  <g shapeRendering="crispEdges">{rows.flatMap((r, j) => r.split('').map((c, i) => c !== '.' && col[c] ? <rect key={`${i}-${j}`} x={x + i * px} y={y + j * px} width={px} height={px} fill={col[c]} /> : null))}</g>
);

/** A ridge layer as pixel columns: height from a sum of sines, scrolled by `off`. */
const Ridge: React.FC<{ base: number; amp: number; f: number; off: number; color: string; seed: number }> = ({ base, amp, f, off, color, seed }) => {
  const cols = Math.ceil(W / PX) + 1, o = Math.floor(off / PX);
  return <g shapeRendering="crispEdges">{Array.from({ length: cols }, (_, i) => { const u = (i + o) * f, h = Math.round((Math.sin(u + seed) * 0.6 + Math.sin(u * 2.3 + seed * 2) * 0.3 + Math.sin(u * 5.1) * 0.1) * amp / PX) * PX;
    return <rect key={i} x={i * PX - (off % PX)} y={base - h} width={PX} height={H - base + h} fill={color} />; })}</g>;
};

const PixelTree: React.FC<{ x: number; y: number; s?: number; dark: string; light: string }> = ({ x, y, s = 1, dark, light }) => {
  const P = PX * s;
  return <g shapeRendering="crispEdges">
    <rect x={x - P} y={y - P * 6} width={P * 2} height={P * 6} fill="#5d3a29" />
    {[[-3, -13, 6, 3], [-4, -10, 8, 3], [-5, -8, 10, 3], [-2, -15, 4, 2]].map(([a, b, w, h], i) => <rect key={i} x={x + a * P} y={y + b * P} width={w * P} height={h * P} fill={i === 3 ? light : dark} />)}
    <rect x={x - 3 * P} y={y - 12 * P} width={2 * P} height={P} fill={light} />
  </g>;
};

const DialogueBox: React.FC<{ name: string; text: string; t: number; at: number; p: Palette }> = ({ name, text, t, at, p }) => {
  const on = ramp(t, at, 0.25, (u) => stepped(clamp(u), 4));
  return <g opacity={on} shapeRendering="crispEdges">
    <rect x={160} y={H - 300} width={W - 320} height={220} fill={p.ground} opacity={0.92} />
    <rect x={160} y={H - 300} width={W - 320} height={220} fill="none" stroke={p.ink} strokeWidth={8} />
    <rect x={172} y={H - 288} width={W - 344} height={196} fill="none" stroke={p.dim} strokeWidth={4} />
    <rect x={200} y={H - 340} width={name.length * 30 + 60} height={64} fill={p.accent} /><text x={230} y={H - 294} fontFamily={CAPS} fontWeight={700} fontSize={40} letterSpacing={solid(name, 3)} fill={p.ground}>{name}</text>
    <text x={220} y={H - 190} fontFamily={QUEST_TEXT} fontSize={56} fill={p.ink}>{typed(text, t, at + 0.3, 30)}</text>
    {Math.floor(t * 3) % 2 === 0 && typed(text, t, at + 0.3, 30).length === text.length && <polygon points={`${W - 220},${H - 130} ${W - 196},${H - 130} ${W - 208},${H - 114}`} fill={p.accent} />}
  </g>;
};

const Shafts: React.FC<{ t: number; color: string }> = ({ t, color }) => <g style={{ mixBlendMode: 'screen' }}>
  {[0, 1, 2].map((i) => <polygon key={i} points={`${300 + i * 380 + Math.sin(t * 0.6 + i) * 20},0 ${480 + i * 380},0 ${880 + i * 420},${H} ${560 + i * 420},${H}`} fill={color} opacity={0.07 + 0.03 * Math.sin(t * 1.3 + i * 2)} />)}</g>;

const PixelWalk: React.FC<SceneProps> = ({ palette, at = 0, title = 'Chapter 1', sub = 'The road to the old mill', label = 'RAVI' }) => {
  const t = useT(at), p = usePalette(PIXEL_DIORAMA, palette), ts = stepped(t, 12), scroll = ts * 90, frame = Math.floor(ts * 6) % 2;
  const sky = ['#29366f', '#3b5dc9', '#41a6f6', '#73eff7'];
  return (
    <Stage bg={sky[0]}>
      <defs><filter id="pd-far"><feGaussianBlur stdDeviation={3} /></filter><filter id="pd-near"><feGaussianBlur stdDeviation={7} /></filter>
        <radialGradient id="pd-sun"><stop offset="0%" stopColor="#ffcd75" stopOpacity={0.9} /><stop offset="100%" stopColor="#ffcd75" stopOpacity={0} /></radialGradient></defs>
      <g shapeRendering="crispEdges">{sky.map((c, i) => <rect key={i} y={i * 130} width={W} height={H} fill={c} />)}</g>
      <circle cx={1450} cy={330} r={260} fill="url(#pd-sun)" />
      <g filter="url(#pd-far)"><Ridge base={600} amp={160} f={0.03} off={scroll * 0.2} color="#566c86" seed={1} /></g>
      <g filter="url(#pd-far)" opacity={0.95}><Ridge base={700} amp={90} f={0.05} off={scroll * 0.4} color="#257179" seed={3} /></g>
      <Ridge base={790} amp={30} f={0.08} off={scroll * 0.7} color="#38b764" seed={5} />
      {Array.from({ length: 6 }, (_, i) => { const x = ((i * 410 - scroll * 0.7) % (W + 400) + W + 400) % (W + 400) - 200; return <PixelTree key={i} x={Math.round(x / PX) * PX} y={800} dark="#257179" light="#38b764" />; })}
      <g shapeRendering="crispEdges"><rect y={800} width={W} height={H - 800} fill="#a7f070" /><rect y={808} width={W} height={H - 808} fill="#38b764" />
        {Array.from({ length: 40 }, (_, i) => <rect key={i} x={((i * 97 - scroll) % W + W) % W} y={830 + (i % 4) * 40} width={PX * 2} height={PX} fill="#257179" />)}</g>
      {/* the old mill the line speaks of: it rolls in on the mid-ground with the scroll and stands ahead of Ravi by the
          time he names it, sails turning in stepped frames */}
      {(() => { const mx = Math.round((1760 - scroll * 0.7) / PX) * PX, a = stepped(t, 6) * 40;
        return <g shapeRendering="crispEdges">
          <rect x={mx - 60} y={600} width={120} height={200} fill="#c2c3c7" /><rect x={mx - 60} y={600} width={24} height={200} fill="#94b0c2" />
          <rect x={mx - 20} y={720} width={40} height={80} fill="#5d275d" />
          {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={mx - 72 + k * 12} y={588 - k * 14} width={144 - k * 24} height={14} fill="#b13e53" />)}
          <g transform={`translate(${mx} ${560}) rotate(${a})`}>{[0, 90, 180, 270].map((r) => <g key={r} transform={`rotate(${r})`}><rect x={-6} y={-150} width={12} height={150} fill="#333c57" /><rect x={6} y={-140} width={40} height={110} fill="#f4f4f4" opacity={0.9} /></g>)}</g>
          <rect x={mx - 10} y={550} width={20} height={20} fill="#333c57" />
        </g>; })()}
      <Sprite rows={HERO[frame]} x={720} y={800 - 14 * PX * 1.5} px={PX * 1.5} col={HERO_COL} />
      <Shafts t={t} color="#ffcd75" />
      {/* near foreground leaves, out of focus */}
      <g filter="url(#pd-near)">{[0, 1].map((i) => { const x = ((i * 1100 + 300 - scroll * 1.6) % (W + 800) + W + 800) % (W + 800) - 400; return <PixelTree key={i} x={x} y={H + 160} s={3} dark="#1a1c2c" light="#333c57" />; })}</g>
      <g opacity={ramp(t, 0.3, 0.3) * (1 - ramp(t, 2.4, 0.3))} shapeRendering="crispEdges">
        <text x={W / 2} y={260} textAnchor="middle" fontFamily={CAPS} fontWeight={700} fontSize={104} fill={p.ground} opacity={0.6} transform="translate(6 6)">{title.toUpperCase()}</text>
        <text x={W / 2} y={260} textAnchor="middle" fontFamily={CAPS} fontWeight={700} fontSize={104} fill={p.ink}>{title.toUpperCase()}</text>
      </g>
      <DialogueBox name={label} text={sub} t={t} at={2.6} p={p} />
      <Vignette id="pd-vig" op={0.45} />
    </Stage>
  );
};

const QuestMap: React.FC<SceneProps> = ({ palette, at = 0, label = 'GUIDE', sub = 'Next stop: the river crossing!', items = ['Village', 'Bridge', 'Mill'] }) => {
  const t = useT(at), p = usePalette(PIXEL_DIORAMA, palette), ts = stepped(t, 12), T = 64, cols = 30, rows = 17;
  const tile = (i: number, j: number) => { const x = i / cols, y = j / rows, river = Math.abs(x - 0.55 - Math.sin(y * 5) * 0.08) < 0.035 + rnd(i * 31 + j) * 0.01;
    const sea = y + Math.sin(x * 7) * 0.05 > 0.86 || x < 0.06 + Math.sin(y * 9) * 0.03; return sea ? 0 : river ? 1 : (rnd(i * 17 + j * 3) > 0.9 ? 3 : 2); };
  const C = ['#3b5dc9', '#41a6f6', '#38b764', '#257179'];
  const path: [number, number][] = [[4, 5], [9, 5], [12, 8], [16, 8], [19, 6], [23, 6], [25, 10]];
  const stops = [0, 3, 6], seg = path.length - 1, prog = clamp((ts - 0.6) / 3.2) * seg;
  const pi = Math.min(seg - 1, Math.floor(prog)), pf = prog - pi, hx = lerp(path[pi][0], path[pi + 1][0], pf), hy = lerp(path[pi][1], path[pi + 1][1], pf);
  const Map = <g shapeRendering="crispEdges">{Array.from({ length: cols * rows }, (_, n) => { const i = n % cols, j = Math.floor(n / cols), k = tile(i, j);
    return <rect key={n} x={i * T} y={j * T + 4} width={T} height={T} fill={k === 1 && Math.floor(ts * 4 + i) % 3 === 0 ? '#73eff7' : C[k]} />; })}
    {Array.from({ length: 30 }, (_, n) => { const i = Math.floor(rnd(n + 50) * cols), j = Math.floor(rnd(n + 90) * rows); return tile(i, j) >= 2 ? <PixelTree key={n} x={i * T + 32} y={j * T + 60} s={0.6} dark="#257179" light="#a7f070" /> : null; })}
  </g>;
  return (
    <Stage bg="#1a1c2c">
      <defs><filter id="qm-blur"><feGaussianBlur stdDeviation={6} /></filter>
        <linearGradient id="qm-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset="0.28" stopColor="#fff" /><stop offset="0.72" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <mask id="qm-mask"><rect width={W} height={H} fill="url(#qm-band)" /></mask></defs>
      {/* follow the hero in close, then pull back to the whole map as the guide speaks, so every stop is named in frame */}
      <Cam cx={lerp(lerp(800, hx * T + 32, 0.6), W / 2, ramp(t, 3.0, 1.2, inOut))} cy={lerp(lerp(540, hy * T, 0.4), H / 2, ramp(t, 3.0, 1.2, inOut))} zoom={lerp(1.15, 1, ramp(t, 3.0, 1.2, inOut))}>
        <g filter="url(#qm-blur)">{Map}</g>
        <g mask="url(#qm-mask)">{Map}
          <g shapeRendering="crispEdges">{path.slice(0, -1).flatMap(([x1, y1], s) => { const [x2, y2] = path[s + 1], n = Math.round(Math.hypot(x2 - x1, y2 - y1) * 2);
            return Array.from({ length: n }, (_, k) => { const u = k / n, on = s + u <= prog; return on ? <rect key={`${s}-${k}`} x={lerp(x1, x2, u) * T + 26} y={lerp(y1, y2, u) * T + 26} width={14} height={14} fill={p.accent} /> : null; }); })}</g>
          {stops.map((s, i) => { const [x, y] = path[s], on = prog >= s - 0.05; return <g key={i} shapeRendering="crispEdges">
            <rect x={x * T + 8} y={y * T - 40} width={8} height={72} fill={p.ink} /><rect x={x * T + 16} y={y * T - 40} width={36} height={24} fill={on ? '#b13e53' : p.dim} />
            <rect x={x * T - 20} y={y * T + 44} width={items[i] ? items[i].length * 22 + 24 : 0} height={40} fill={p.ground} opacity={0.85} />
            <text x={x * T - 8} y={y * T + 74} fontFamily={CAPS} fontWeight={700} fontSize={44} fill={p.ink}>{items[i]}</text></g>; })}
          <Sprite rows={HERO[Math.floor(ts * 6) % 2]} x={Math.round(hx * T)} y={Math.round(hy * T) - 40} px={6} col={HERO_COL} />
        </g>
      </Cam>
      <DialogueBox name={label} text={sub} t={t} at={3.0} p={p} />
      <Vignette id="qm-vig" op={0.5} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Low-poly World
export const LOWPOLY_WORLD: Look = { id: 'lowpoly-world', title: 'Tiny World', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#bfe3f2', ground2: '#e9f6fb', ink: '#24343f', paper: '#ffffff', accent: '#ff7a59', dim: '#7aa3b8' }, feel: { ease: 'in-out', maxSpeed: 0.15 } };

type V3 = [number, number, number];
type Face = { pts: V3[]; col: string };
const LIGHT: V3 = (() => { const v: V3 = [-0.45, 0.8, 0.4], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; })();
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lit = (f: Face) => { const n = cross(sub3(f.pts[1], f.pts[0]), sub3(f.pts[2], f.pts[0])), l = Math.hypot(...n) || 1, d = Math.abs((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l); return shade(f.col, 0.62 + 0.45 * d); };

/** Project faces with a yaw/pitch camera, painter-sorted far to near, flat shaded. */
const Mesh: React.FC<{ faces: Face[]; yaw: number; pitch: number; s: number; cx: number; cy: number }> = ({ faces, yaw, pitch, s, cx, cy }) => {
  const cy_ = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const pr = (v: V3) => { const x1 = v[0] * cy_ - v[2] * sy, z1 = v[0] * sy + v[2] * cy_; return { x: cx + x1 * s, y: cy - (v[1] * cp - z1 * sp) * s, d: z1 * cp + v[1] * sp }; };
  const out = faces.map((f) => { const q = f.pts.map(pr); return { q, d: q.reduce((a, b) => a + b.d, 0) / q.length, c: lit(f) }; }).sort((a, b) => a.d - b.d);
  return <g strokeLinejoin="round">{out.map((o, i) => <polygon key={i} points={o.q.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ')} fill={o.c} stroke={o.c} strokeWidth={1} />)}</g>;
};
const projectPoint = (v: V3, yaw: number, pitch: number, s: number, cx: number, cy: number) => { const x1 = v[0] * Math.cos(yaw) - v[2] * Math.sin(yaw), z1 = v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw); return [cx + x1 * s, cy - (v[1] * Math.cos(pitch) - z1 * Math.sin(pitch)) * s]; };

const islandH = (x: number, z: number) => { const r = Math.hypot(x, z * 1.1), b = 1 - (r / 0.95) ** 2; if (b <= 0) return -0.06;
  return 0.03 + b * 0.3 + b * b * 0.22 * (Math.sin(x * 4.1 + 1.3) * Math.cos(z * 3.7 - 0.7) * 0.5 + 0.5) + Math.sin(x * 9 + z * 7) * 0.02 * b; };
const hCol = (h: number) => h < 0.05 ? '#ecd9a0' : h < 0.2 ? '#8cc56b' : h < 0.36 ? '#5fa35a' : '#a59c90';

const terrain = (N = 18, hf = islandH, ext = 1.05): Face[] => {
  const f: Face[] = [], g = (i: number) => -ext + (2 * ext * i) / N, P = (i: number, j: number): V3 => [g(i), hf(g(i), g(j)), g(j)];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
    if (Math.max(a[1], b[1], c[1], d[1]) <= 0) continue;
    const t1: V3[] = (i + j) % 2 ? [a, b, c] : [a, b, d], t2: V3[] = (i + j) % 2 ? [a, c, d] : [b, c, d];
    for (const tri of [t1, t2]) { const m = (tri[0][1] + tri[1][1] + tri[2][1]) / 3; f.push({ pts: tri.map((v) => [v[0], Math.max(v[1], -0.02), v[2]] as V3), col: hCol(m) }); } }
  return f;
};
const water = (r = 1.45, n = 28, y = 0): Face[] => [{ pts: Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r] as V3), col: '#5cb8e0' }];
const cone = (x: number, z: number, y: number, h: number, r: number, col: string, n = 6): Face[] => Array.from({ length: n }, (_, i) => { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
  return { pts: [[x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x, y + h, z]] as V3[], col }; });
const house = (x: number, z: number, y: number, w: number, d: number, h: number, wall: string, roof: string): Face[] => {
  const v = (a: number, b: number, c: number): V3 => [x + a, y + b, z + c], W2 = w / 2, D2 = d / 2;
  return [
    { pts: [v(-W2, 0, -D2), v(W2, 0, -D2), v(W2, h, -D2), v(-W2, h, -D2)], col: wall }, { pts: [v(-W2, 0, D2), v(W2, 0, D2), v(W2, h, D2), v(-W2, h, D2)], col: wall },
    { pts: [v(-W2, 0, -D2), v(-W2, 0, D2), v(-W2, h, D2), v(-W2, h, -D2)], col: wall }, { pts: [v(W2, 0, -D2), v(W2, 0, D2), v(W2, h, D2), v(W2, h, -D2)], col: wall },
    { pts: [v(-W2, h, -D2), v(W2, h, -D2), v(W2, h + h * 0.7, 0), v(-W2, h + h * 0.7, 0)], col: roof }, { pts: [v(-W2, h, D2), v(W2, h, D2), v(W2, h + h * 0.7, 0), v(-W2, h + h * 0.7, 0)], col: roof },
    { pts: [v(-W2, h, -D2), v(-W2, h, D2), v(-W2, h + h * 0.7, 0)], col: wall }, { pts: [v(W2, h, -D2), v(W2, h, D2), v(W2, h + h * 0.7, 0)], col: wall }];
};
const TREES: [number, number][] = [[-0.5, -0.3], [-0.3, -0.55], [0.45, 0.35], [0.55, -0.1], [-0.6, 0.15], [0.2, -0.55], [0.05, 0.6], [-0.2, 0.45]];

const Pin: React.FC<{ x: number; y: number; text: string; on: number; p: Palette; lift?: number }> = ({ x, y, text, on, p, lift = 0 }) => (
  <g opacity={clamp(on * 2)} transform={`translate(${x} ${y - 20 * on})`}>
    <line x1={0} y1={0} x2={0} y2={-110 - lift} stroke={p.ink} strokeWidth={4} />
    <circle cx={0} cy={0} r={9} fill={p.accent} />
    <g transform={`translate(0 ${-lift})`}>
      <rect x={-text.length * 13 - 26} y={-176} width={text.length * 26 + 52} height={68} rx={34} fill={p.paper} stroke={p.ink} strokeOpacity={0.12} strokeWidth={2} />
      <text x={0} y={-130} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={38} fill={p.ink}>{text}</text>
    </g>
  </g>
);
/** Lifts for a row of pins so no label covers another: each overlap with an earlier label raises this one, smoothly, as the view turns. */
const pinLifts = (pins: { x: number; y: number; text: string }[]) => {
  const placed: { x: number; y: number; w: number }[] = [];
  return pins.map((q) => {
    const w = q.text.length * 26 + 52;
    let lift = 0;
    for (let pass = 0; pass < 3; pass++) for (const o of placed) {
      const ox = clamp(((w + o.w) / 2 + 16 - Math.abs(q.x - o.x)) / 60), oy = clamp((84 - Math.abs(q.y - lift - o.y)) / 40);
      if (ox > 0 && oy > 0) lift += 92 * ox * oy;
    }
    placed.push({ x: q.x, y: q.y - lift, w });
    return lift;
  });
};

const IslandOrbit: React.FC<SceneProps> = ({ palette, at = 0, title = 'One small island', items = ['Harbour', 'Hill', 'Forest'] }) => {
  const t = useT(at), p = usePalette(LOWPOLY_WORLD, palette), yaw = 0.5 + t * 0.18, pitch = 0.6, s = 470, cx = W / 2, cy = 600 + Math.sin(t * 1.2) * 6;
  const faces = React.useMemo(() => [...water(), ...terrain(), ...TREES.flatMap(([x, z]) => cone(x, z, islandH(x, z) - 0.01, 0.2, 0.07, '#3f8f4e'))], []);
  const spots: V3[] = [[0.62, 0.05, 0.55], [0.05, islandH(0.05, 0.0) + 0.02, 0.0], [-0.42, islandH(-0.42, -0.4), -0.4]];
  return (
    <Stage bg={p.ground}>
      <defs><linearGradient id="lp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.ground2} /><stop offset="1" stopColor={p.ground} /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#lp-sky)" />
      <Mesh faces={faces} yaw={yaw} pitch={pitch} s={s} cx={cx} cy={cy} />
      {(() => { const pts = items.map((it, i) => { const [x, y] = projectPoint(spots[i % spots.length], yaw, pitch, s, cx, cy); return { x, y, text: it }; }), lifts = pinLifts(pts);
        return pts.map((q, i) => <Pin key={i} x={q.x} y={q.y} text={q.text} lift={lifts[i]} on={ramp(t, 1.4 + i * 0.6, 0.4, back)} p={p} />); })()}
      {fitTitle(title, 68, 820, { family: GROT, weight: 700 }, 0.7).lines.map((l, i, ls) => <text key={`tt${i}`} x={110} y={150 + i * 76} fontFamily={GROT} fontWeight={700} fontSize={fitTitle(title, 68, 820, { family: GROT, weight: 700 }, 0.7).size} fill={p.ink} opacity={ramp(t, 0.2, 0.5)}>{l}</text>)}
    </Stage>
  );
};

const TinyBuild: React.FC<SceneProps> = ({ palette, at = 0, title = 'A village grows', label = 'homes', values = [9] }) => {
  const t = useT(at), p = usePalette(LOWPOLY_WORLD, palette), yaw = 0.7 + t * 0.12, pitch = 0.62, s = 520, cx = W / 2, cy = 620;
  const n = Math.max(1, Math.min(16, Math.round(values[0] ?? 9)));
  const flat = (x: number, z: number) => (Math.abs(x) < 0.8 && Math.abs(z) < 0.8 ? 0.08 + Math.sin(x * 6) * Math.cos(z * 5) * 0.01 : -0.06);
  const lots = Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = 0.18 + 0.5 * Math.sqrt(i / n); return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  const roofs = ['#e0664a', '#3f7fbf', '#e8b04a', '#7a5ab0'];
  const drop = lots.map((_, i) => ramp(t, 0.6 + i * (3.2 / n), 0.45, back));
  const faces: Face[] = [...water(1.4), ...terrain(10, flat, 0.85).map((f) => ({ ...f, col: f.col === '#ecd9a0' ? '#ecd9a0' : '#9ccc72' })),
    ...lots.flatMap(([x, z], i) => drop[i] <= 0.01 ? [] : house(x, z, flat(x, z) + (1 - drop[i]) * 0.6, 0.16, 0.12, 0.09, '#f5efe2', roofs[i % roofs.length]))];
  const built = drop.filter((d) => d > 0.6).length;
  return (
    <Stage bg={p.ground}>
      <defs><linearGradient id="tb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.ground2} /><stop offset="1" stopColor={p.ground} /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#tb-sky)" />
      <Mesh faces={faces} yaw={yaw} pitch={pitch} s={s} cx={cx} cy={cy} />
      <text x={110} y={150} fontFamily={GROT} fontWeight={700} fontSize={68} fill={p.ink}>{title}</text>
      <g transform="translate(110 250)"><text fontFamily={GROT} fontWeight={700} fontSize={120} fill={p.accent}>{built}</text>
        <text x={built > 9 ? 160 : 90} y={0} fontFamily={INTER} fontWeight={600} fontSize={/[\u0C00-\u0C7F\u0900-\u097F]/.test(label ?? "") ? 58 : 44} fill={p.ink}>{label}</text></g>
    </Stage>
  );
};

void easeOut; void SERIF; void HAND; void Grain;

export const WORLD_LOOKS = [SCALE_ZOOM, HISTORY_COMIC, MANGA_ACTION, PIXEL_DIORAMA, LOWPOLY_WORLD];
export const WORLD_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'scale-zoom/size-ladder': ScaleLadder,
  'scale-zoom/size-compare': SizeCompare,
  'history-comic/panel-strip': withArt(PanelStrip),
  'history-comic/comic-timeline': withArt(ComicTimeline),
  'manga-action/speed-lines-hit': SpeedLinesHit,
  'manga-action/panel-page': PanelPage,
  'pixel-diorama/pixel-walk': PixelWalk,
  'pixel-diorama/quest-map': QuestMap,
  'lowpoly-world/island-orbit': IslandOrbit,
  'lowpoly-world/tiny-build': TinyBuild,
};
