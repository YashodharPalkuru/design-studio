// Inside and evidence family: how a thing works inside, what heat or a laser shows, and the record of the past.
//   (Blueprint Cutaway lives in cutaway.tsx)
//   Heat Vision        a scene in false colour, hot spots bloom and are read out; cold vs hot side by side
//   Laser Scan         a point cloud sweeps in, coloured by height; a measured distance between two points
//   Archive Table      photos slide onto a lit table, a loupe reads a detail; an old document marked in red pencil
//   Dark Report        a slow push on a grainy photo with a quote; a date stamp chapter
import React from 'react';
import { Img } from 'remotion';
import { measureText } from '@remotion/layout-utils';
import { W, H, Stage, Cam, Grain, Vignette, HeroImage, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';
import { isIndic } from './type.ts';

const GROT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif', HAND = '"Caveat", "Noto Sans Telugu", "Noto Sans Devanagari", cursive';  // Indic fallbacks: a Telugu or Hindi title shapes in Noto, not the system monospace

// ------------------------------------------------------------------ Heat Vision
export const HEAT_VISION: Look = { id: 'heat-vision', title: 'Heat Vision', fonts: { display: MONO, text: INTER, mono: MONO },
  palette: { ground: '#06030f', ground2: '#1c0b3a', ink: '#ffffff', paper: '#ffffff', accent: '#ffffff', dim: '#4a3a6b' }, feel: { ease: 'out', maxSpeed: 0.2 } };

/** Iron palette: cold purple -> red -> orange -> yellow -> white. */
const IRON = ['#0b0423', '#3a0b5c', '#8a1663', '#d33b2c', '#f2801f', '#fcc934', '#fff6d0'];
const iron = (v: number) => { const x = clamp(v) * (IRON.length - 1), i = Math.min(IRON.length - 2, Math.floor(x)); return { a: IRON[i], b: IRON[i + 1], f: x - i }; };
const ironHex = (v: number) => { const { a, b, f } = iron(v); const h = (s: string, k: number) => parseInt(s.slice(k, k + 2), 16); const c = (k: number) => Math.round(lerp(h(a, k), h(b, k), f)).toString(16).padStart(2, '0'); return `#${c(1)}${c(3)}${c(5)}`; };

/** The camera itself: sensor noise refreshed at 12 fps, the coarse pixel grid of a thermal sensor, corner brackets,
 *  a centre cross and the camera's own readout. Lay it over a heat scene. */
const ThermalCam: React.FC<{ id: string; t: number; ink: string; max: number; centre?: boolean }> = ({ id, t, ink, max, centre = true }) => {
  const f = Math.floor(t * 12);
  return (
    <g pointerEvents="none">
      <defs><filter id={`${id}-n`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={f % 37} /><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 1.6 -0.55" /></filter>
        <radialGradient id={`${id}-vg`} cx="50%" cy="50%" r="72%"><stop offset="55%" stopColor="#06030f" stopOpacity={0} /><stop offset="100%" stopColor="#06030f" stopOpacity={0.55} /></radialGradient>
        <pattern id={`${id}-px`} width={7.5} height={7.5} patternUnits="userSpaceOnUse"><path d="M 7.5 0 L 0 0 0 7.5" fill="none" stroke="#000" strokeWidth={1.2} opacity={0.22} /></pattern></defs>
      <rect width={W} height={H} filter={`url(#${id}-n)`} opacity={0.16} style={{ mixBlendMode: 'screen' }} />
      <rect width={W} height={H} fill={`url(#${id}-px)`} />
      {/* the germanium lens falls off at its edges: a soft cold vignette, as every thermal core shows */}
      <rect width={W} height={H} fill={`url(#${id}-vg)`} />
      <g stroke={ink} strokeWidth={5} fill="none" opacity={0.85}>
        {[[60, 60, 1, 1], [W - 60, 60, -1, 1], [60, H - 60, 1, -1], [W - 60, H - 60, -1, -1]].map(([x, y, sx, sy], i) => <path key={i} d={`M ${x} ${y + sy * 70} L ${x} ${y} L ${x + sx * 70} ${y}`} />)}
        {centre && <path d={`M ${W / 2 - 34} ${H / 2} h 22 M ${W / 2 + 12} ${H / 2} h 22 M ${W / 2} ${H / 2 - 34} v 22 M ${W / 2} ${H / 2 + 12} v 22`} strokeWidth={3} />}
      </g>
      <g fontFamily={MONO} fontSize={40} fill={ink} stroke="#000" strokeWidth={6} paintOrder="stroke" opacity={0.9}>
        {centre && <text x={W - 100} y={H - 90} textAnchor="end">{`ε 0.95  ·  25 Hz  ·  MAX ${max.toFixed(1)}°`}</text>}
        <circle cx={W - 360} cy={114} r={12} fill="#ff3b30" opacity={f % 12 < 8 ? 1 : 0.2} /><text x={W - 336} y={128}>{'REC'}</text>
        <text x={W - 100} y={128} textAnchor="end">{`00:${String(Math.floor(t)).padStart(2, '0')}`}</text>
      </g>
    </g>
  );
};
/** A spot meter's reading, as a thermal camera prints it: a crosshair on the point, a solid tag beside it with a strip of
 *  the iron colour at that temperature, the part's name in spaced caps and the figure large with a small unit.
 *  `side` -1 puts the tag left of the point (it flips by itself near the right edge). `shown` counts the figure up. */
const SpotTag: React.FC<{ x: number; y: number; label: string; temp: number; shown?: number; ink: string; side?: 1 | -1; cross?: boolean }> = ({ x, y, label, temp, shown = temp, ink, side = 1, cross = true }) => {
  const f = fitTitle(label.toUpperCase(), 40, 460, { family: MONO, weight: 700, spacing: 3 }, 1);
  const num = `${Math.round(shown)}`, nw = measureText({ text: num, fontFamily: MONO, fontSize: 64, fontWeight: '700' }).width;
  const lw = measureText({ text: f.lines[0], fontFamily: MONO, fontSize: f.size, fontWeight: '700', letterSpacing: '3px' }).width;
  const w = Math.max(lw, nw + 64) + 56, h = 132, sd = side === 1 ? (x + 52 + w > W - 230 ? -1 : 1) : (x - 52 - w < 90 ? 1 : -1), tx = sd === 1 ? x + 52 : x - 52 - w, ty = y - h - 8;
  return <g>
    {cross && <g stroke={ink} fill="none"><circle cx={x} cy={y} r={26} strokeWidth={4} stroke="#000" opacity={0.5} /><circle cx={x} cy={y} r={26} strokeWidth={3} />
      <path d={`M ${x - 44} ${y} h 26 M ${x + 18} ${y} h 26 M ${x} ${y - 44} v 26 M ${x} ${y + 18} v 26`} strokeWidth={3} /></g>}
    <path d={`M ${x + sd * 20} ${y - 20} L ${sd === 1 ? tx : tx + w} ${ty + h}`} stroke={ink} strokeWidth={2} opacity={0.8} />
    <rect x={tx} y={ty} width={w} height={h} fill="#05020b" opacity={0.86} />
    <rect x={tx} y={ty} width={12} height={h} fill={ironHex(clamp((temp - 20) / 80))} />
    <text x={tx + 32} y={ty + 44} fontFamily={MONO} fontWeight={700} fontSize={f.size} letterSpacing={3} fill={ink} opacity={0.82}>{f.lines[0]}</text>
    <text x={tx + 30} y={ty + 114} fontFamily={MONO} fontWeight={700} fontSize={64} fill={ink}>{num}<tspan fontSize={34} dx={6} dy={-24}>°C</tspan></text>
  </g>;
};
/** The scene's photo as a thermal camera really sees it: brightness is not heat, so the whole picture sits in the cold
 *  third of the iron palette (bare metal and glass read cold, as they do on a real camera) and only the heat drawn over
 *  it climbs to orange and white. A soft emissivity edge keeps the object's outline readable. */
const ThermalBase: React.FC<{ href: string; x: number; y: number; w: number; h: number; id: string; fit?: 'meet' | 'slice' }> = ({ href, x, y, w, h, id, fit = 'slice' }) => (
  <g><defs><filter id={id} colorInterpolationFilters="sRGB">
    <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" result="l" />
    <feComponentTransfer in="l" result="c"><feFuncR type="table" tableValues="0.04 0.16 0.36 0.54 0.62" /><feFuncG type="table" tableValues="0.02 0.03 0.05 0.09 0.14" /><feFuncB type="table" tableValues="0.14 0.30 0.40 0.39 0.36" /></feComponentTransfer>
    <feConvolveMatrix in="l" order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha result="e" />
    <feColorMatrix in="e" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.25  0 0 0 0 0.75  0.5 0.3 0.1 0 0" result="eg" />
    <feMerge><feMergeNode in="c" /><feMergeNode in="eg" /></feMerge></filter></defs>
    <image href={href} x={x} y={y} width={w} height={h} preserveAspectRatio={`xMidYMid ${fit}`} filter={`url(#${id})`} /></g>
);
/** A hand-held camera: a slow drift and a little shake. */
const handheld = (t: number) => `translate(${(Math.sin(t * 0.9) * 10 + Math.sin(t * 5.3) * 1.6).toFixed(2)} ${(Math.cos(t * 0.7) * 7 + Math.sin(t * 6.1) * 1.4).toFixed(2)}) rotate(${(Math.sin(t * 0.5) * 0.25).toFixed(3)} ${W / 2} ${H / 2})`;

/** values: one temperature per item. With a `hero` picture (it fills the frame through the thermal palette), values
 *  after the temperatures place each item's hot spot as x, y fractions of the frame: [t1, t2, t3, x1, y1, x2, y2, x3, y3]. */
const HeatReveal: React.FC<SceneProps> = ({ palette, at = 0, title = 'LAPTOP UNDER LOAD', items = ['CPU', 'BATTERY', 'CHARGER'], values = [92, 41, 58], hero }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  const warm = ramp(t, 0.3, 2.4, inOut), n = items.length;
  const drawn: [number, number, number][] = [[880, 470, 0.95], [1180, 620, 0.55], [520, 760, 0.7]];
  const spots: [number, number, number][] = drawn.map((d, i) => {
    const fx = values[n + i * 2], fy = values[n + i * 2 + 1];
    return hero && fx != null && fy != null ? [fx * W, fy * H, clamp((values[i] ?? 50) / 100)] : d;
  });
  const band = 14;
  // once the readings are up, the camera leans in on the hottest spot, and a marker on the scale climbs to its temperature
  const vals = items.map((_, i) => values[i] ?? 0), hot = vals.indexOf(Math.max(...vals)), [hx, hy] = spots[hot] ?? spots[0];
  const push = ramp(t, 1.6 + n * 0.4 + 0.3, 2.2, inOut), lean = `translate(${hx} ${hy}) scale(${1 + 0.08 * push}) translate(${-hx} ${-hy})`;
  const cur = lerp(20, Math.max(20, Math.min(100, vals[hot])), warm), my = 200 + (1 - (cur - 20) / 80) * 680;
  return (
    <Stage bg={ironHex(0.08)}>
      <defs>{spots.map(([, , v], i) => <radialGradient key={i} id={`hv-${i}`}>{Array.from({ length: band }, (_, k) => <stop key={k} offset={`${(k / (band - 1)) * 100}%`} stopColor={ironHex(v * warm * (1 - k / (band - 1)) + 0.1)} stopOpacity={1 - k / (band - 1)} />)}</radialGradient>)}
        <filter id="hv-blur"><feGaussianBlur stdDeviation={3} /></filter></defs>
      <g transform={lean}>
      <g transform={handheld(t)}>
      {hero && <ThermalBase href={hero} x={-30} y={-20} w={W + 60} h={H + 40} id="hv-hero" />}
      <g filter="url(#hv-blur)" opacity={hero ? 0.95 : 1} style={hero ? { mixBlendMode: 'screen' } : undefined}>
        {!hero && <><rect x={360} y={330} width={1080} height={540} rx={26} fill={ironHex(0.22)} />
          <rect x={420} y={380} width={960} height={420} rx={12} fill={ironHex(0.18)} />
          <rect x={440} y={790} width={140} height={60} rx={10} fill={ironHex(0.3)} /></>}
        {spots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={260 * lerp(0.4, 1, warm) * (1 + 0.04 * Math.sin(t * 2.6 + i * 2))} fill={`url(#hv-${i})`} />)}
      </g>
      </g>
      {items.map((it, i) => { const [x, y] = spots[i] ?? spots[0], on = ramp(t, 1.6 + i * 0.4, 0.3);
        return <g key={i} opacity={on}><SpotTag x={x} y={y} label={it} temp={values[i] ?? 0} shown={(values[i] ?? 0) * clamp(warm + 0.2)} ink={p.ink} side={i === 2 ? -1 : 1} /></g>; })}
      </g>
      <g transform="translate(1780 200)">{Array.from({ length: 40 }, (_, k) => <rect key={k} x={0} y={k * 17} width={50} height={18} fill={ironHex(1 - k / 39)} />)}
        <text x={-14} y={18} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.ink}>100°</text><text x={-14} y={690} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.ink}>20°</text></g>
      <path d={`M 1836 ${my} l 26 -16 v 32 Z`} fill={p.ink} opacity={ramp(t, 0.3, 0.4)} />
      <text x={110} y={130} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink}>{title}</text>
      <ThermalCam id="hv-cam" t={t} ink={p.ink} max={20 + 72 * warm} />
    </Stage>
  );
};

/** The ordinary picture, then the heat behind it: a scan line with a thin white edge crosses left to right and leaves the
 *  thermal view behind it; the scale slides in and the hottest reading lands. `hero`: the photo (without one, a drawn
 *  machine stands in). values = [temperature, x, y] (x, y as fractions of the frame); items[0] names the hot spot. */
const ScanToHeat: React.FC<SceneProps> = ({ palette, at = 0, title = 'WHAT THE EYE MISSES', items = ['CPU'], values = [92, 0.58, 0.55], hero }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  const temp = values[0] ?? 80, hx = (values[1] ?? 0.5) * W, hy = (values[2] ?? 0.5) * H, v = clamp(temp / 100);
  const sx = lerp(-40, W + 40, ramp(t, 1.5, 2.0, inOut)), warm = ramp(t, 1.6, 2.4, inOut), band = 14;
  const push = `translate(${W / 2} ${H / 2}) scale(${1 + 0.03 * ramp(t, 0, 5.5)}) translate(${-W / 2} ${-H / 2})`;
  const drawn = (fill: (k: number) => string) => <><rect x={360} y={330} width={1080} height={540} rx={26} fill={fill(0.22)} />
    <rect x={420} y={380} width={960} height={420} rx={12} fill={fill(0.18)} /><rect x={440} y={790} width={140} height={60} rx={10} fill={fill(0.3)} /></>;
  const plain = (k: number) => `rgb(${Math.round(60 + k * 300)},${Math.round(60 + k * 300)},${Math.round(66 + k * 300)})`;
  const on = ramp(t, 3.5, 0.4), lean = ramp(t, 3.9, 1.6, inOut);
  return (
    <Stage bg={hero ? '#111' : '#202024'}>
      <defs><radialGradient id="sh-spot">{Array.from({ length: band }, (_, k) => <stop key={k} offset={`${(k / (band - 1)) * 100}%`} stopColor={ironHex(v * warm * (1 - k / (band - 1)) + 0.1)} stopOpacity={1 - k / (band - 1)} />)}</radialGradient>
        <filter id="sh-blur"><feGaussianBlur stdDeviation={3} /></filter>
        <clipPath id="sh-behind"><rect x={0} y={0} width={Math.max(0, sx)} height={H} /></clipPath>
        <clipPath id="sh-ahead"><rect x={Math.max(0, sx)} y={0} width={W} height={H} /></clipPath></defs>
      <g transform={`translate(${hx} ${hy}) scale(${1 + 0.06 * lean}) translate(${-hx} ${-hy})`}><g transform={push}><g transform={handheld(t)}>
        {/* ahead of the scan: the world as the eye sees it */}
        <g clipPath="url(#sh-ahead)">{hero ? <HeroImage href={hero} x={-30} y={-20} w={W + 60} h={H + 40} fit="slice" treat="none" id="sh-plain" /> : drawn(plain)}</g>
        {/* behind it: the same world in heat */}
        <g clipPath="url(#sh-behind)">
          <rect width={W} height={H} fill={ironHex(0.08)} />
          {hero ? <ThermalBase href={hero} x={-30} y={-20} w={W + 60} h={H + 40} id="sh-heat" /> : drawn(ironHex)}
          <g filter="url(#sh-blur)" opacity={hero ? 0.95 : 1} style={hero ? { mixBlendMode: 'screen' } : undefined}>
            <circle cx={hx} cy={hy} r={280 * lerp(0.4, 1, warm) * (1 + 0.04 * Math.sin(t * 2.6))} fill="url(#sh-spot)" /></g>
        </g>
      </g></g></g>
      {/* the scan front: a thin white edge with a soft glow, only while it crosses */}
      {sx > 0 && sx < W && <g><rect x={sx - 60} y={0} width={60} height={H} fill="#fff" opacity={0.12} /><rect x={sx - 3} y={0} width={6} height={H} fill="#fff" opacity={0.95} /></g>}
      <g opacity={on} transform={`translate(${lerp(90, 0, on)} 0)`}>
        <g transform="translate(1780 200)">{Array.from({ length: 40 }, (_, k) => <rect key={k} x={0} y={k * 17} width={50} height={18} fill={ironHex(1 - k / 39)} />)}
          <text x={-14} y={18} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">100°</text>
          <text x={-14} y={690} textAnchor="end" fontFamily={MONO} fontSize={40} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">20°</text></g>
      </g>
      {(() => { const r = ramp(t, 3.7, 0.35); return <g opacity={r}><SpotTag x={hx} y={hy} label={items[0] ?? ''} temp={temp} shown={temp * clamp(ramp(t, 3.7, 0.8))} ink={p.ink} /></g>; })()}
      {(() => { const ft = fitTitle(title, 44, 1500, { family: MONO, weight: 700 }, 0.6); return <text x={110} y={130} fontFamily={MONO} fontWeight={700} fontSize={ft.size} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">{ft.lines[0]}</text>; })()}
      <ThermalCam id="sh-cam" t={t} ink={p.ink} max={20 + (temp - 20) * warm} centre={false} />
    </Stage>
  );
};

/** A `hero` picture (or `images` [left, right]) stands in each card through the thermal palette, its heat laid over it. */
const HeatCompare: React.FC<SceneProps> = ({ palette, at = 0, items = ['IDLE', 'GAMING'], values = [38, 86], title = 'SAME PHONE, TWO LOADS', hero, images = [] }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  return (
    <Stage bg={ironHex(0.05)}>
      <defs><filter id="hc-b"><feGaussianBlur stdDeviation={18} /></filter>
        {/* the object's own outline: heat glows from the thing, not the air beside it */}
        <filter id="hc-mf" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" /><feComponentTransfer><feFuncR type="table" tableValues="0 1 1 1" /><feFuncG type="table" tableValues="0 1 1 1" /><feFuncB type="table" tableValues="0 1 1 1" /></feComponentTransfer><feGaussianBlur stdDeviation={3} /></filter></defs>
      {/* the eye is led: the frame leans toward the first panel as it warms, drifts across to the second as it climbs past it,
          then settles back to centre, a touch wider, when the difference lands between them */}
      <g transform={(() => { const across = ramp(t, 0.9, 1.6, inOut), back2 = ramp(t, 2.5, 0.8, inOut), fx = lerp(lerp(-50, 50, across), 0, back2), z = lerp(1.06, 1.0, back2);
        return `translate(${960 - fx * z} 540) scale(${z}) translate(-960 -540)`; })()}>
      <g transform={handheld(t)}>
      {[0, 1].map((k) => { const v = (values[k] ?? 50) / 100, warm = ramp(t, 0.4 + k * 0.5, 1.6, inOut), x = k ? 1270 : 650;
        const pic = images[k] ?? hero;
        return <g key={k}>
          {/* bigger panels, and the heat stays inside its own panel instead of bleeding across the gap */}
          <clipPath id={`hc-clip${k}`}><rect x={x - 260} y={230} width={520} height={740} rx={pic ? 0 : 50} /></clipPath>
          {pic && <mask id={`hc-m${k}`} maskUnits="userSpaceOnUse" x={x - 260} y={230} width={520} height={740}><image href={pic} x={x - 260} y={230} width={520} height={740} preserveAspectRatio="xMidYMid meet" filter="url(#hc-mf)" /></mask>}
          {pic ? <ThermalBase href={pic} x={x - 260} y={230} w={520} h={740} fit="meet" id={`hc-pic${k}`} />
            : <rect x={x - 240} y={230} width={480} height={740} rx={50} fill={ironHex(0.2 + 0.15 * v * warm)} />}
          <g opacity={pic ? 0.92 : 1} style={pic ? { mixBlendMode: 'screen' } : undefined} clipPath={`url(#hc-clip${k})`} mask={pic ? `url(#hc-m${k})` : undefined}>
            {/* masked to the object, the heat can spread the way it does through a phone's frame: wide and soft from the chip */}
            {pic && <ellipse cx={x} cy={470} rx={200} ry={300} fill={ironHex(v * warm * 0.75)} filter="url(#hc-b)" />}
            <ellipse cx={x} cy={430} rx={150} ry={170} fill={ironHex(v * warm)} filter="url(#hc-b)" />
            <ellipse cx={x} cy={430} rx={70} ry={80} fill={ironHex(Math.min(1, v * warm + 0.08))} filter="url(#hc-b)" />
            {/* heat rises off the hot spot: soft plumes drift up and spread, more and brighter the hotter the panel */}
            {Array.from({ length: 6 }, (_, i) => { const ph = (t * 0.75 + i / 6 + k * 0.37) % 1, s2 = v * warm;
              return <ellipse key={i} cx={x + Math.sin(ph * 5 + i * 2.1) * 34} cy={420 - ph * 230} rx={40 + ph * 70} ry={30 + ph * 50} fill={ironHex(Math.min(1, s2 * (1 - 0.5 * ph)))} opacity={0.42 * s2 * Math.sin(Math.PI * ph)} filter="url(#hc-b)" />; })}</g>
          <text x={x} y={206} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={46} fill={p.ink}>{items[k]}</text>
          <text x={x} y={1020} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={56} fill={p.ink} opacity={ramp(t, 1.4 + k * 0.5, 0.3)}>{`${Math.round((values[k] ?? 0) * warm)}°C`}</text>
        </g>; })}
      {/* the difference is the point of the shot: once both have warmed, it lands between them */}
      {(() => { const d = Math.round((values[1] ?? 0) - (values[0] ?? 0)), u = ramp(t, 2.7, 0.4, back); return u > 0 && d !== 0 && <g opacity={clamp(u)} transform={`translate(960 1020) scale(${lerp(0.7, 1, clamp(u))})`}>
        <text textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={64} fill={ironHex(0.92)} stroke={ironHex(0.05)} strokeWidth={8} paintOrder="stroke">{`${d > 0 ? '+' : '−'}${Math.abs(d)}°C`}</text></g>; })()}
      {/* once the difference has landed the operator keeps checking it: a spot meter hops between the two hot spots,
          reading each live (a tenth of a degree of sensor noise), so the held frame is still a measurement in progress */}
      {t > 3.3 && (() => { const hop = (t - 3.3) / 1.3, k = Math.floor(hop) % 2, u = inOut(clamp((hop % 1) / 0.35)), from = k ? 650 : 1270, to = k ? 1270 : 650;
        const mx = lerp(from, to, u), my = 430 + Math.sin(t * 1.7) * 6, val = (values[k] ?? 0) + Math.round(Math.sin(t * 9 + k) * 3) / 10, on = u >= 1, op = ramp(t, 3.3, 0.3);
        return <g opacity={op} fontFamily={MONO} fontWeight={700}>
          <g stroke={p.ink} strokeWidth={3} fill="none"><circle cx={mx} cy={my} r={on ? 34 : 44} />
            {[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy], i) => <line key={i} x1={mx + dx * 48} y1={my + dy * 48} x2={mx + dx * 70} y2={my + dy * 70} />)}</g>
          {on && <text x={mx + 64} y={my - 52} fontSize={40} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">{`${val.toFixed(1)}°`}</text>}
        </g>; })()}
      </g>
      </g>
      {(() => { const ft = fitTitle(title, 44, 1500, { family: MONO, weight: 700 }, 0.6); return <text x={110} y={130} fontFamily={MONO} fontWeight={700} fontSize={ft.size} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">{ft.lines[0]}</text>; })()}
      <ThermalCam id="hc-cam" centre={false} t={t} ink={p.ink} max={Math.max(...values.map((v) => v ?? 0)) * ramp(t, 0.9, 1.6, inOut)} />
    </Stage>
  );
};

/** The thermal scale, a strip of the iron palette with its two ends written. */
const IronScale: React.FC<{ x: number; y: number; h?: number; lo?: number; hi?: number; ink: string }> = ({ x, y, h = 680, lo = 20, hi = 100, ink }) => (
  <g transform={`translate(${x} ${y})`}>{Array.from({ length: 40 }, (_, k) => <rect key={k} x={0} y={(k * h) / 40} width={50} height={h / 40 + 1} fill={ironHex(1 - k / 39)} />)}
    <g fontFamily={MONO} fontSize={40} fill={ink} stroke="#000" strokeWidth={6} paintOrder="stroke"><text x={-14} y={18} textAnchor="end">{`${hi}°`}</text><text x={-14} y={h + 10} textAnchor="end">{`${lo}°`}</text></g>
    <rect x={-1} y={-1} width={52} height={h + 2} fill="none" stroke="#000" strokeWidth={2} opacity={0.6} /></g>
);

/** travelling-split: a vertical split drops in at the frame centre; the camera trucks sideways at an even tenth of the
 *  frame a second so the world slides from plain sight (right) into heat (left) across the line; at 3 s the hidden part
 *  crosses and gets its leader label; the truck eases out and holds with it on the heat side.
 *  items[0] names the hidden part, values[0] is its temperature. */
const TravellingSplit: React.FC<SceneProps> = ({ palette, at = 0, title = 'BEHIND THE WALL', items = ['HOT WATER PIPE'], values = [61] }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette), temp = values[0] ?? 61;
  const drop = ramp(t, 0, 0.5, back), sx = W / 2;
  // an even truck at 0.1 W a second from 0.5 s, easing out over the last 1.5 s
  const off = t < 0.5 ? 0 : t < 5 ? 0.1 * W * (t - 0.5) : 0.45 * W + 0.1 * W * 0.75 * (1 - (1 - clamp((t - 5) / 1.5)) ** 2);
  const pipeX = sx + 0.1 * W * 2.5; // world x of the hidden part: it reaches the line at 3 s
  // one room seen twice: a lived-in wall in daylight on the right; on the left the same wall as the camera reads it,
  // warmer near the ceiling, the radiator and the mug hot, the window glass and the draught under it cold, and the pipe
  // that only heat shows
  const wall = (heat: boolean) => {
    const c = (v: number, plain: string) => (heat ? ironHex(v) : plain), k = heat ? 'h' : 'v';
    const books = [[0, 150, '#7a3b2e'], [34, 170, '#2f4a5e'], [64, 140, '#c9a24a'], [96, 165, '#4e6b4a'], [130, 150, '#8a8478'], [160, 120, '#a8553e']] as const;
    return <g transform={`translate(${-off} 0)`}>
      <defs>
        <linearGradient id={`ts-w${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c(0.22, '#d9d1c3')} /><stop offset="1" stopColor={c(0.12, '#c2b9a8')} /></linearGradient>
        <radialGradient id={`ts-day${k}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff6e0" stopOpacity={0.55} /><stop offset="1" stopColor="#fff6e0" stopOpacity={0} /></radialGradient>
        <linearGradient id={`ts-sky${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9ec3e0" /><stop offset="1" stopColor="#e4eef2" /></linearGradient>
        <filter id={`ts-pl${k}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves={2} seed={3} /><feColorMatrix type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.5 0" /></filter>
      </defs>
      <rect x={-200} y={0} width={W * 2.4} height={H} fill={`url(#ts-w${k})`} />
      {!heat && <rect x={-200} y={0} width={W * 2.4} height={840} filter={`url(#ts-plv)`} opacity={0.18} />}
      {!heat && <ellipse cx={2680} cy={420} rx={900} ry={520} fill="url(#ts-dayv)" />}
      {/* cornice and picture rail */}
      <rect x={-200} y={0} width={W * 2.4} height={34} fill={c(0.26, '#ebe5da')} /><rect x={-200} y={34} width={W * 2.4} height={8} fill={c(0.24, '#b9b0a0')} />
      <rect x={-200} y={232} width={W * 2.4} height={10} fill={c(0.18, '#bfb6a5')} />
      {/* floor: boards with joints, skirting with a shadow line */}
      <rect x={-200} y={860} width={W * 2.4} height={220} fill={c(0.12, '#8a6f52')} />
      {Array.from({ length: 5 }, (_, r) => <g key={r}><rect x={-200} y={866 + r * 44} width={W * 2.4} height={3} fill={c(0.1, '#5e4a36')} />
        {Array.from({ length: 22 }, (_, j) => <rect key={j} x={-200 + j * 210 + (r % 2) * 105} y={866 + r * 44} width={3} height={44} fill={c(0.1, '#6a543e')} />)}</g>)}
      {!heat && <path d="M 2420 1080 L 2560 864 L 2860 864 L 3100 1080 Z" fill="#fff4d8" opacity={0.22} />}
      <rect x={-200} y={812} width={W * 2.4} height={48} fill={c(0.15, '#efe9df')} /><rect x={-200} y={812} width={W * 2.4} height={5} fill={c(0.16, '#fffaf2')} /><rect x={-200} y={858} width={W * 2.4} height={6} fill={c(0.1, '#6d6455')} />
      {/* a framed print, a socket with a charger, a switch */}
      <rect x={392} y={312} width={300} height={220} fill="#000" opacity={0.12} />
      <rect x={380} y={300} width={300} height={220} fill={c(0.22, '#f4efe6')} stroke={c(0.24, '#5b4d3c')} strokeWidth={14} />
      {!heat && <path d="M 400 500 L 500 400 L 560 450 L 660 360 L 660 500 Z" fill="#9db1a8" />}
      <rect x={1060} y={700} width={70} height={100} rx={8} fill={c(0.42, '#f6f3ee')} stroke={c(0.4, '#b9b2a6')} strokeWidth={3} />
      {!heat && <><rect x={1080} y={722} width={8} height={18} fill="#3a3632" /><rect x={1102} y={722} width={8} height={18} fill="#3a3632" /><path d="M 1095 760 C 1095 800 1060 812 1040 840" stroke="#2c2a28" strokeWidth={8} fill="none" /></>}
      <rect x={1230} y={500} width={60} height={92} rx={6} fill={c(0.2, '#f8f5ef')} stroke={c(0.2, '#c3bcb0')} strokeWidth={3} /><rect x={1250} y={526} width={20} height={36} rx={3} fill={c(0.2, '#e9e4da')} />
      {heat && <circle cx={1095} cy={750} r={70} fill={ironHex(0.45)} filter="url(#ts-b)" opacity={0.8} />}
      {heat && <g filter="url(#ts-b)"><rect x={pipeX - 70} y={-40} width={140} height={H + 80} fill={ironHex(0.5)} opacity={0.8} />
        <rect x={pipeX - 32} y={-40} width={64} height={H + 80} fill={ironHex(0.82)} /><rect x={pipeX - 12} y={-40} width={24} height={H + 80} fill={ironHex(0.95)} /></g>}
      {/* a shelf of books and a mug of tea */}
      <rect x={1560} y={470} width={300} height={18} fill={c(0.18, '#8a6a4a')} /><rect x={1590} y={488} width={14} height={30} fill={c(0.16, '#5c4632')} /><rect x={1816} y={488} width={14} height={30} fill={c(0.16, '#5c4632')} />
      {books.map(([x, h, col], i) => <rect key={i} x={1580 + x} y={470 - h} width={30} height={h} fill={c(0.18 + i * 0.008, col)} stroke={c(0.16, '#00000033')} strokeWidth={2} />)}
      <rect x={1776} y={410} width={52} height={60} rx={6} fill={c(0.66, '#e8e2d6')} /><path d="M 1828 422 C 1852 422 1852 456 1828 456" stroke={c(0.6, '#e8e2d6')} strokeWidth={8} fill="none" />
      {heat ? <ellipse cx={1802} cy={380} rx={40} ry={70} fill={ironHex(0.55)} filter="url(#ts-b)" opacity={0.6} /> : <path d={`M 1795 402 C 1785 380 ${1805 + 6 * Math.sin(t * 2)} 370 1795 346`} stroke="#ffffff" strokeWidth={4} fill="none" opacity={0.5} />}
      {/* the radiator on its valves */}
      <rect x={1888} y={598} width={430} height={10} rx={4} fill={c(0.8, '#e2ddd5')} />
      <g>{Array.from({ length: 9 }, (_, k2) => <rect key={k2} x={1900 + k2 * 46} y={600} width={34} height={230} rx={10} fill={c(0.88 - (k2 % 2) * 0.05, '#eeeae4')} stroke={c(0.7, '#c9c2b7')} strokeWidth={3} />)}</g>
      <rect x={1878} y={790} width={22} height={40} fill={c(0.7, '#b7b0a3')} /><rect x={1880} y={830} width={14} height={34} fill={c(0.7, '#9c9588')} /><rect x={2318} y={780} width={26} height={50} rx={6} fill={c(0.6, '#d0c9bc')} /><rect x={2324} y={830} width={14} height={34} fill={c(0.6, '#9c9588')} />
      {heat && <ellipse cx={2100} cy={520} rx={320} ry={160} fill={ironHex(0.6)} filter="url(#ts-b)" opacity={0.7} />}
      {/* a pot plant on the floor */}
      <path d="M 2392 880 L 2404 800 L 2476 800 L 2488 880 Z" fill={c(0.13, '#b46a48')} />
      {[[-60, -150], [-20, -190], [20, -170], [55, -130], [-80, -90], [75, -80]].map(([dx, dy], i) => <path key={i} d={`M 2440 800 Q ${2440 + dx * 0.3} ${800 + dy * 0.6} ${2440 + dx} ${800 + dy} Q ${2440 + dx * 0.7} ${800 + dy * 0.4} 2440 800`} fill={c(0.1 + (i % 2) * 0.02, i % 2 ? '#4f7a46' : '#3e6a3a')} />)}
      {/* the window: sky, a tree outside, sash bars, a sill, a curtain; in heat the glass reads cold and a draught falls below */}
      <rect x={2500} y={240} width={360} height={440} fill={heat ? ironHex(0.04) : `url(#ts-skyv)`} />
      {!heat && <><circle cx={2780} cy={520} r={90} fill="#7f9c78" opacity={0.7} /><circle cx={2700} cy={570} r={70} fill="#8fae86" opacity={0.6} /><rect x={2770} y={560} width={14} height={120} fill="#6e5a46" opacity={0.6} /></>}
      <path d="M 2680 240 L 2680 680 M 2500 460 L 2860 460" stroke={c(0.1, '#f7f3ec')} strokeWidth={14} />
      <rect x={2500} y={240} width={360} height={440} fill="none" stroke={c(0.1, '#f7f3ec')} strokeWidth={20} />
      {!heat && <path d="M 2520 260 L 2600 260 L 2520 380 Z" fill="#ffffff" opacity={0.35} />}
      <rect x={2470} y={680} width={420} height={22} fill={c(0.08, '#f2ede4')} />
      <path d="M 2880 220 Q 2930 450 2900 820 L 2970 820 Q 2990 450 2960 220 Z" fill={c(0.14, '#b9584a')} />
      {heat && <ellipse cx={2680} cy={760} rx={200} ry={110} fill={ironHex(0.02)} filter="url(#ts-b)" opacity={0.75} />}
    </g>;
  };
  const [px, py] = [pipeX - off, 420], lab = ramp(t, 3, 0.35, back);
  return (
    <Stage bg={p.ground}>
      <defs><filter id="ts-b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={22} /></filter>
        <clipPath id="ts-l"><rect x={0} y={0} width={sx} height={H} /></clipPath><clipPath id="ts-r"><rect x={sx} y={0} width={W - sx} height={H} /></clipPath></defs>
      <g transform={handheld(t * 0.6)}>
        <g clipPath="url(#ts-r)">{wall(false)}</g>
        <g clipPath="url(#ts-l)">{wall(true)}</g>
      </g>
      {/* the split: a hard white line dropping in from the top, a hairline glow either side */}
      <line x1={sx} x2={sx} y1={0} y2={H * drop} stroke={p.ink} strokeWidth={4} />
      <line x1={sx} x2={sx} y1={0} y2={H * drop} stroke={p.ink} strokeWidth={18} opacity={0.15} />
      <g fontFamily={MONO} fontSize={40} letterSpacing={3} opacity={ramp(t, 0.4, 0.4)} stroke="#000" strokeWidth={6} paintOrder="stroke">
        <text x={sx - 24} y={H - 150} textAnchor="end" fill={p.ink}>THERMAL</text>
        <text x={sx + 24} y={H - 150} fill="#1d1a16" stroke="none">VISIBLE</text>
      </g>
      {/* the hidden part, labelled once it is on the heat side */}
      {t >= 3 && px <= sx + 2 && <g opacity={clamp(lab)}>
        <SpotTag x={px} y={py} label={items[0] ?? ''} temp={temp} shown={temp * clamp(lab)} ink={p.ink} />
      </g>}
      <IronScale x={1790} y={240} h={560} ink={p.ink} />
      {(() => { const f = fitTitle(title, 44, sx - 260, { family: MONO, weight: 700 }, 0.8); return f.lines.map((l, i) => <text key={i} x={200} y={150 + i * f.size} fontFamily={MONO} fontWeight={700} fontSize={f.size} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">{l}</text>); })()}
      <ThermalCam id="ts-cam" t={t} ink={p.ink} max={temp} centre={false} />
    </Stage>
  );
};

/** isotherm-alarm: the frame held with the threshold written beside the scale; a 0.4 s silence; at 1.9 s everything
 *  above the threshold turns isotherm green at once; a box meter lands on each green area, one per count; hold on the
 *  worst one's maximum. values = [threshold, temperature per breaker...] (up to 12); items = optional labels. */
const IsothermAlarm: React.FC<SceneProps> = ({ palette, at = 0, title = 'BREAKER PANEL', items = [], values = [60, 34, 41, 78, 36, 38, 66, 33, 40, 35, 94, 37, 39], sub = 'three circuits over the limit' }) => {
  const t = useT(at), p = usePalette(HEAT_VISION, palette);
  const thr = values[0] ?? 60, temps = values.slice(1, 13), n = Math.max(1, temps.length), cols = Math.min(4, n), rows = Math.ceil(n / cols);
  const cw = 250, ch = Math.min(190, 600 / rows - 26), gap = 26, x0 = 440, y0 = 230 + (640 - rows * (ch + gap)) / 2;
  const norm = (v: number) => clamp((v - 20) / 80), GREEN = '#3dff7e', alarm = t >= 1.9 ? 1 : 0, flash = t >= 1.9 ? Math.exp(-(t - 1.9) * 6) : 0;
  const over = temps.map((v, i) => ({ v, i })).filter((o) => o.v > thr), worst = over.reduce((a, b) => (b.v > a.v ? b : a), over[0] ?? { v: 0, i: -1 });
  const per = over.length ? 2 / over.length : 0, meterAt = (k: number) => 2 + k * per;
  const cell = (i: number) => [x0 + (i % cols) * (cw + gap), y0 + Math.floor(i / cols) * (ch + gap)];
  const label = (i: number) => items[i] ?? `C${i + 1}`;
  const ty = 240 + (1 - norm(thr)) * 680;
  return (
    <Stage bg={ironHex(0.08)}>
      <defs><filter id="ia-b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={16} /></filter>
        <filter id="ia-e" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={4} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={26} /><feGaussianBlur stdDeviation={1.5} /></filter></defs>
      <g transform={handheld(t * 0.5)}>
        {/* the panel and its breakers, seen in heat: each breaker's warmth pooled at its terminal */}
        <rect x={x0 - 60} y={y0 - 60} width={cols * (cw + gap) - gap + 120} height={rows * (ch + gap) - gap + 120} rx={14} fill={ironHex(0.14)} />
        {temps.map((v, i) => { const [x, y] = cell(i), hot = v > thr;
          return <g key={i}>
            <rect x={x} y={y} width={cw} height={ch} rx={8} fill={ironHex(norm(v) * 0.45 + 0.12)} />
            <ellipse cx={x + cw / 2} cy={y + ch * 0.38} rx={cw * 0.32} ry={ch * 0.3} fill={ironHex(norm(v))} filter="url(#ia-b)" />
            <rect x={x + cw * 0.4} y={y + ch * 0.55} width={cw * 0.2} height={ch * 0.3} rx={4} fill={ironHex(norm(v) * 0.6 + 0.1)} />
            {/* isotherm: the pixels over the limit, not a badge: the hot pool's own shape, soft-edged, in flat green */}
            {hot && alarm > 0 && <ellipse cx={x + cw / 2} cy={y + ch * 0.38} rx={cw * 0.3 * lerp(0.75, 1, norm(v))} ry={ch * 0.27 * lerp(0.75, 1, norm(v))} fill={GREEN} opacity={0.92} filter="url(#ia-e)" />}
          </g>; })}
        {flash > 0.02 && <rect width={W} height={H} fill={GREEN} opacity={0.18 * flash} />}
        {/* box meters, one per green area, landing in turn */}
        {over.map((o, k) => { const [x, y] = cell(o.i), u = ramp(t, meterAt(k), 0.25, back), isW = o.i === worst.i && t >= 4;
          return t >= meterAt(k) && <g key={k} opacity={clamp(u)}>
            <rect x={x - 8} y={y - 8} width={cw + 16} height={ch + 16} fill="none" stroke={p.ink} strokeWidth={isW ? 7 : 4} strokeDasharray={isW ? undefined : '28 10'} />
            <rect x={x} y={y + ch - 50} width={cw} height={50} fill="#000" opacity={0.7} />
            <text x={x + 12} y={y + ch - 12} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ink}>{`${label(o.i).slice(0, 4)} ${o.v.toFixed(0)}°`}</text>
          </g>; })}
      </g>
      {/* the scale, the threshold written beside it, and the green band above it once the alarm is on */}
      <IronScale x={1790} y={240} ink={p.ink} />
      {alarm > 0 && <rect x={1790} y={240} width={50} height={ty - 240} fill={GREEN} opacity={0.9} />}
      <path d={`M 1780 ${ty} l -26 -16 v 32 Z`} fill={p.ink} opacity={ramp(t, 0.3, 0.4)} />
      <text x={1740} y={ty + 14} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke" opacity={ramp(t, 0.4, 0.5)}>{`LIMIT ${thr}°`}</text>
      <text x={110} y={150} fontFamily={MONO} fontWeight={700} fontSize={44} fill={p.ink}>{title}</text>
      <g fontFamily={MONO} fontWeight={700} fill={p.ink} stroke="#000" strokeWidth={6} paintOrder="stroke">
        <text x={170} y={H - 150} fontSize={44} opacity={ramp(t, 2.1, 0.3)}>{`${over.filter((_, k) => t >= meterAt(k)).length} OVER ${thr}°`}</text>
        {worst.i >= 0 && <text x={170} y={H - 90} fontSize={56} opacity={ramp(t, 4, 0.3)}>{`MAX ${worst.v.toFixed(1)}°`}</text>}
      </g>
      {sub && (() => { const f = fitTitle(sub, 40, 1100, { family: INTER }, 1); return <text x={720} y={H - 98} fontFamily={INTER} fontSize={f.size} fill={p.ink} opacity={0.85 * ramp(t, 4.3, 0.4)} stroke="#000" strokeWidth={5} paintOrder="stroke">{f.lines[0]}</text>; })()}
      <ThermalCam id="ia-cam" t={t} ink={p.ink} max={Math.max(...temps)} centre={false} />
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

const ScanMeasure: React.FC<SceneProps> = ({ palette, at = 0, values = [42.6], title = 'RIDGE TO ROOF' }) => {
  const t = useT(at), p = usePalette(LASER_SCAN, palette);
  // the cloud turns slowly the whole scene, so the measure is read on a model that is alive
  const orbit = ramp(t, 0, 5, inOut), rot = lerp(-0.02, 0.22, orbit), N = 60, pts: React.ReactNode[] = [];
  const P = (x: number, z: number) => { const h = terrain(x, z), X = (x - 0.5) * 1500, Z = (z - 0.5) * 1100; const xr = X * Math.cos(rot) - Z * Math.sin(rot), zr = X * Math.sin(rot) + Z * Math.cos(rot); return [W / 2 + xr, H * 0.62 + zr * 0.42 - h * 420, h] as const; };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const [sx, sy, h] = P(i / (N - 1), k / (N - 1)); pts.push(<rect key={`${i}-${k}`} x={sx} y={sy} width={4} height={4} fill={heightCol(h)} opacity={0.75} />); }
  const [ax, ay] = P(0.3, 0.6), [bx, by] = P(0.68, 0.38), u = ramp(t, 0.8, 1.2, inOut);
  return (
    <Stage bg={p.ground}>
      <Cam zoom={lerp(1, 1.25, ramp(t, 0, 2, inOut)) + 0.06 * orbit} cx={(ax + bx) / 2} cy={(ay + by) / 2 + 60}>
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
  const loupe = ramp(t, 2.4, 0.6, inOut), lean = ramp(t, 0, 5, inOut);
  // the loupe reads the table: it settles on the middle print, then is carried to the third and back to the first,
  // and whichever print it is over lifts a little off the table to meet it
  const hop1 = ramp(t, 4.3, 0.6, inOut), hop2 = ramp(t, 5.7, 0.7, inOut), stops = [[1060, 520], [1400, 400], [640, 450]];
  const lx = lerp(lerp(stops[0][0], stops[1][0], hop1), stops[2][0], hop2), ly = lerp(lerp(stops[0][1], stops[1][1], hop1), stops[2][1], hop2) - 40 * (Math.sin(Math.PI * hop1) + Math.sin(Math.PI * hop2));
  const under = (i: number) => loupe * (i === 1 ? 1 - hop1 : i === 2 ? hop1 * (1 - hop2) : hop2);
  // the camera leans in toward the loupe the whole time; the loupe itself hovers in the hand
  return (
    <Stage bg={p.ground}>
      <defs><radialGradient id="at-lamp" cx="45%" cy="40%" r="70%"><stop offset="0%" stopColor="#fff3d6" stopOpacity={0.55} /><stop offset="60%" stopColor="#fff3d6" stopOpacity={0.08} /><stop offset="100%" stopColor="#000" stopOpacity={0.5} /></radialGradient></defs>
      <rect width={W} height={H} fill={p.ground2} />
      <Cam zoom={lerp(1, 1.12, lean)} cx={lerp(W / 2, 1060, lean)} cy={lerp(H / 2, 540, lean)}>
      {cards.map(([x, y, r], i) => { const s = ramp(t, 0.2 + i * 0.45, 0.6, easeOut);
        return <g key={i} transform={`translate(${lerp(i % 2 ? 1400 : -900, 0, s)} ${lerp(-200, 0, s)})`}>
          <g transform={`translate(${x} ${y}) scale(${1 + 0.035 * under(i)}) translate(${-x} ${-y})`}><PhotoCard src={images[i]} x={x} y={y} w={460} h={560} rot={r + (1 - s) * 12} seed={i * 9} p={p} /></g>
          <text x={x} y={y + 245} textAnchor="middle" fontFamily={HAND} fontWeight={600} fontSize={46} fill={p.ink} transform={`rotate(${r} ${x} ${y})`} opacity={ramp(t, 0.6 + i * 0.45, 0.3)}>{items[i]}</text>
        </g>; })}
      {loupe > 0 && <g opacity={loupe} transform={`translate(${lerp(1300, lx, loupe) + 10 * Math.sin(t * 1.7)} ${lerp(800, ly, loupe) + 7 * Math.cos(t * 1.3)})`}>
        <circle r={170} fill="#fff" opacity={0.12} /><circle r={170} fill="none" stroke="#1a1410" strokeWidth={18} /><line x1={120} y1={120} x2={250} y2={250} stroke="#1a1410" strokeWidth={30} strokeLinecap="round" /></g>}
      </Cam>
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
        {(() => { const fl = fitTitle(label, 64, 480, { family: HAND, weight: 600 }, 0.75); return <g opacity={ramp(t, 2.4, 0.4)} transform="rotate(-6 1360 500)">{fl.lines.map((l, i) => <text key={i} x={1360} y={500 + i * fl.size * 1.1} fontFamily={HAND} fontWeight={600} fontSize={fl.size} fill={p.accent}>{l}</text>)}</g>; })()}
      </Cam>
      <Vignette id="dm-v" op={0.7} />
      <Grain id="dm-g" seed={Math.floor(t * 8)} op={0.1} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Dark Report
export const DARK_REPORT: Look = { id: 'dark-report', title: 'Radar Discovery', fonts: { display: SERIF, text: INTER, mono: MONO },
  palette: { ground: '#0a0a0b', ground2: '#18181b', ink: '#ece8e1', paper: '#f5f1ea', accent: '#b8322a', dim: '#6b6760' }, feel: { ease: 'in-out', maxSpeed: 0.05 } };

/** Air in the room: light shafts falling from the top left, dust drifting through them, optional rain. */
const Atmos: React.FC<{ id: string; t: number; shafts?: number; dust?: number; rain?: number; x0?: number }> = ({ id, t, shafts = 3, dust = 50, rain = 0, x0 = W * 0.18 }) => (
  <g style={{ mixBlendMode: 'screen' }} pointerEvents="none">
    <defs><linearGradient id={`${id}-sh`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.16} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
      <filter id={`${id}-bl`}><feGaussianBlur stdDeviation={18} /></filter></defs>
    <g filter={`url(#${id}-bl)`}>{Array.from({ length: shafts }, (_, i) => { const a = x0 + i * 210 + Math.sin(t * 0.3 + i) * 30, w = 90 + i * 40;
      return <polygon key={i} points={`${a},-40 ${a + w},-40 ${a + w + 620},${H + 40} ${a + 380},${H + 40}`} fill={`url(#${id}-sh)`} opacity={0.75 + 0.25 * Math.sin(t * 0.7 + i * 2)} />; })}</g>
    {Array.from({ length: dust }, (_, i) => { const x = (rnd(i) * W + t * (8 + rnd(i + 5) * 14)) % W, y = (rnd(i + 40) * H - t * (4 + rnd(i + 9) * 8) + H) % H;
      return <circle key={i} cx={x} cy={y} r={1.2 + rnd(i + 3) * 2.4} fill="#fff" opacity={0.12 + 0.3 * rnd(i + 11) * (0.6 + 0.4 * Math.sin(t * 2 + i))} />; })}
    {rain > 0 && <path d={Array.from({ length: rain }, (_, i) => { const x = rnd(i + 200) * (W + 200) - 100, y = ((rnd(i + 300) * H + t * 1400) % (H + 120)) - 60; return `M${x.toFixed(0)} ${y.toFixed(0)}l-12 46`; }).join('')} stroke="#cfd3d8" strokeWidth={2} opacity={0.28} />}
  </g>
);

/** Noir grade: cool teal in the shadows, one warm practical glow (a lamp, a street light) where the eye should go. */
const Grade: React.FC<{ id: string; wx: number; wy: number; warm?: number }> = ({ id, wx, wy, warm = 0.55 }) => (
  <g pointerEvents="none">
    <defs><radialGradient id={`${id}-w`} cx={wx / W} cy={wy / H} r="0.42"><stop offset="0" stopColor="#ffa654" stopOpacity={1} /><stop offset="1" stopColor="#ffa654" stopOpacity={0} /></radialGradient></defs>
    <rect width={W} height={H} fill="#1d4656" opacity={0.6} style={{ mixBlendMode: 'soft-light' }} />
    <rect width={W} height={H} fill={`url(#${id}-w)`} opacity={warm} style={{ mixBlendMode: 'soft-light' }} />
  </g>
);

const SlowPushQuote: React.FC<SceneProps> = ({ palette, at = 0, images = [], title = '“We did not know what we had built.”', sub = 'an engineer, years later' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  // the picture fills the frame's left edge at every moment: the push centres on the frame (it used to centre at 36%, which slid
  // the picture 270 px right and left a black band); it starts at 1.03 so the drift never shows an edge
  const z = lerp(1.03, 1.12, inOut(t / 7)), PW = W * 0.76;
  return (
    <Stage bg={p.ground}>
      <Cam zoom={z} cx={W / 2 + Math.sin(t * 0.45) * 18} cy={H / 2 + Math.cos(t * 0.35) * 10}>
        {images[0] ? <foreignObject x={0} y={0} width={PW} height={H}><Img src={images[0]} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.2) brightness(0.8)' }} /></foreignObject>
          : <g><rect x={0} y={0} width={PW} height={H} fill="#1c1c1e" />
            <rect x={140} y={260} width={760} height={560} fill="#2a2a2c" /><rect x={180} y={300} width={300} height={480} fill="#111" />
            <circle cx={720} cy={420} r={110} fill="#3a3a3d" /><path d="M 560 820 Q 720 560 880 820 Z" fill="#3a3a3d" /></g>}
        <defs><linearGradient id="dd-fade" x1="0" x2="1"><stop offset="0.45" stopColor={p.ground} stopOpacity={0} /><stop offset="1" stopColor={p.ground} stopOpacity={1} /></linearGradient></defs>
        <rect x={0} y={0} width={PW} height={H} fill="url(#dd-fade)" />
      </Cam>
      {/* a long quote and attribution set smaller, so both end inside the column instead of being cut mid-word */}
      <foreignObject x={W * 0.56} y={H * 0.22} width={W * 0.38} height={H * 0.66}>
        <div style={{ fontFamily: SERIF, fontSize: Math.round(Math.min(76, Math.sqrt((W * 0.38 * H * 0.45) / (Math.max(1, title.length) * 0.62)))), lineHeight: 1.12, color: p.ink, opacity: ramp(t, 0.8, 1.2) }}>{title}</div>
        <div style={{ fontFamily: INTER, fontSize: 40, marginTop: 36, color: p.ink, letterSpacing: isIndic(sub) || sub.length > 34 ? 0 : 2, opacity: 0.72 * ramp(t, 2.0, 1) }}>{sub}</div>
      </foreignObject>
      <Atmos id="dd-a" t={t} />
      <Grade id="dd-c" wx={W * 0.2} wy={H * 0.18} />
      <Grain id="dd-g" seed={Math.floor(t * 12)} op={0.2} />
      <Vignette id="dd-v" op={0.8} />
    </Stage>
  );
};

const DateStamp: React.FC<SceneProps> = ({ palette, at = 0, title = '1947', sub = 'MURRAY HILL, NEW JERSEY', label = 'Chapter two', images = [] }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  // the year rolls up over its last three decades, not from 1900: a long roll flashes years that never happened here
  const yr = Number(title) || 1947, n = Math.round(lerp(yr - 30, yr, ramp(t, 0.3, 1.4, inOut)));
  return (
    <Stage bg={p.ground}>
      {images[0] && <Cam zoom={lerp(1.0, 1.08, inOut(t / 6))} cx={W / 2}>
        <foreignObject x={0} y={0} width={W} height={H}><Img src={images[0]} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.15) brightness(0.64)' }} /></foreignObject>
        <defs><radialGradient id="ds-dim" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stopColor={p.ground} stopOpacity={0.66} /><stop offset="1" stopColor={p.ground} stopOpacity={0.3} /></radialGradient></defs>
        <rect width={W} height={H} fill="url(#ds-dim)" />
        {/* night, not grey: the photo's tones carried in a cold blue-teal, the way noir prints its shadows */}
        <rect width={W} height={H} fill="#2f6b7a" opacity={0.45} style={{ mixBlendMode: 'color' }} />
      </Cam>}
      {/* one warm practical: a sodium lamp just off frame left, its pool on the wall and its smear on the wet street. It warms
          up after the year lands, so the place and the time arrive first. Works on any photo: it lights from outside it. */}
      {images[0] && (() => { const u = ramp(t, 1.0, 1.6, inOut) * (1 - 0.06 * Math.max(0, Math.sin(t * 9) * Math.sin(t * 23))); return <g style={{ mixBlendMode: 'screen' }} opacity={u} pointerEvents="none">
        <defs>
          <radialGradient id="ds-lamp" cx={-0.04} cy={0.42} r={0.5}><stop offset="0" stopColor="#ff9a3c" stopOpacity={0.55} /><stop offset="0.45" stopColor="#c8621e" stopOpacity={0.18} /><stop offset="1" stopColor="#c8621e" stopOpacity={0} /></radialGradient>
          <linearGradient id="ds-smear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9a3c" stopOpacity={0} /><stop offset="0.35" stopColor="#ff9a3c" stopOpacity={0.32} /><stop offset="1" stopColor="#ff9a3c" stopOpacity={0} /></linearGradient>
          <filter id="ds-smear-b"><feGaussianBlur stdDeviation="18 6" /></filter>
        </defs>
        <rect width={W} height={H} fill="url(#ds-lamp)" />
        <rect x={W * 0.05} y={H * 0.72} width={W * 0.07} height={H * 0.28} fill="url(#ds-smear)" filter="url(#ds-smear-b)" />
      </g>; })()}
      <Atmos id="ds-a" t={t} shafts={images[0] ? 0 : 3} rain={images[0] ? 140 : 0} dust={images[0] ? 0 : 40} />
      <line x1={W / 2 - 400 * ramp(t, 0.2, 0.8)} x2={W / 2 + 400 * ramp(t, 0.2, 0.8)} y1={H * 0.62} y2={H * 0.62} stroke={p.accent} strokeWidth={4} />
      {(() => { const ft = Number(title) ? { lines: [String(n)], size: 260 } : fitTitle(title, 260, W - 240, { family: SERIF }, 0.5), dls = isIndic(sub) ? 0 : 12, fs = fitTitle(sub, 40, W - 240, { family: INTER, weight: 500, spacing: dls }, 1);
        const y0 = H * 0.55 - (ft.lines.length - 1) * ft.size * 0.95; let before = 0, shown = typed(sub, t, 1.4, 22).length; return <>
        {ft.lines.map((l, i) => <text key={`t${i}`} x={W / 2} y={y0 + i * ft.size * 0.95} textAnchor="middle" fontFamily={SERIF} fontSize={ft.size} fill={p.ink} opacity={ramp(t, 0.1, 0.6)}>{l}</text>)}
        {fs.lines.map((l, i) => { const from = before; before += l.length + 1; return <text key={`s${i}`} x={W / 2} y={H * 0.71 + i * 56} textAnchor="middle" fontFamily={INTER} fontWeight={500} fontSize={fs.size} letterSpacing={dls} fill={p.ink} opacity={0.82 * ramp(t, 1.4, 0.8)}>{l.slice(0, Math.max(0, shown - from))}</text>; })}</>; })()}
      <text x={W / 2} y={H * 0.25} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={56} fill={p.ink} opacity={0.7 * ramp(t, 0.6, 0.8)}>{label}</text>
      <Grade id="ds-c" wx={W * 0.5} wy={H * 0.45} warm={0.4} />
      <Grain id="ds-g" seed={Math.floor(t * 12)} op={0.2} />
      <Vignette id="ds-v" op={0.85} />
    </Stage>
  );
};


/** The report's cold light: echo lines are the blue of a radar return, the moving front is white. */
const ECHO = '#b0d8ff', FRONT = '#ffffff';

/** The report column: a hairline down the right third with a tick every 90 px, so the readout sits in a ruled margin
 *  beside the instrument rather than floating on black. */
const ReportRule: React.FC<{ t: number; dim: string }> = ({ t, dim }) => (
  <g opacity={0.55 * ramp(t, 0, 0.6)}>
    <line x1={1320} x2={1320} y1={130} y2={H - 130} stroke={dim} strokeWidth={1.5} />
    {Array.from({ length: Math.floor((H - 260) / 90) + 1 }, (_, i) => <line key={i} x1={1320} x2={i % 3 === 0 ? 1340 : 1330} y1={130 + i * 90} y2={130 + i * 90} stroke={dim} strokeWidth={1.5} />)}
  </g>
);

/** radial-ping: a source alone, rimmed; a ping, and a ring of light runs out across the ground; each range ring flashes as
 *  it is crossed and its distance is scanned on; up to three pings 1.2 s apart; the last ring holds as the camera pulls back.
 *  items = the range rings' labels (1-3), values[0] = how many pings. */
const RadialPing: React.FC<SceneProps> = ({ palette, at = 0, items = ['5 KM', '10 KM', '15 KM'], values = [3], title = 'ONE BEACON', sub = 'heard fifteen kilometres out', label = 'PING' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const n = Math.max(1, Math.min(3, items.length)), pings = Math.max(1, Math.min(3, Math.round(values[0] ?? n)));
  const sx = 660, sy = 700, RX = 600, RY = 230, run = 1.5;
  const t0s = Array.from({ length: pings }, (_, i) => 1 + i * 1.2), lastEnd = t0s[pings - 1] + run;
  const pull = ramp(t, lastEnd, 2.2, inOut), z = lerp(1.06, 1, pull);
  const rr = (k: number) => (k + 1) / n;
  // when each ring is first crossed, and how bright it is now: a flash that decays after every crossing
  const cross = (k: number, i: number) => t0s[i] + run * rr(k);
  const flash = (k: number) => Math.max(0, ...t0s.map((_, i) => (t >= cross(k, i) ? Math.exp(-(t - cross(k, i)) * 3) : 0)));
  const count = t0s.filter((x) => t >= x).length;
  const beacon = Math.max(0, ...t0s.map((x) => (t >= x ? Math.exp(-(t - x) * 5) : 0)));
  const ft = fitTitle(title, 84, W - 1360 - 80, { family: SERIF }, 0.6), fs = fitTitle(sub, 40, W - 1360 - 80, { family: INTER }, 1);
  return (
    <Stage bg={p.ground}>
      <g transform={`translate(${sx} ${sy - 120}) scale(${z}) translate(${-sx} ${-(sy - 120)})`}>
        <defs><filter id="rp-bl" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={10} /></filter><filter id="rp-hal" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={9} /></filter>
          <radialGradient id="rp-pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={ECHO} stopOpacity={0.14} /><stop offset="1" stopColor={ECHO} stopOpacity={0} /></radialGradient></defs>
        {/* the ground: bearing lines and range rings, laid in perspective */}
        <ellipse cx={sx} cy={sy} rx={RX * 1.15} ry={RY * 1.15} fill="url(#rp-pool)" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <line key={i} x1={sx} y1={sy} x2={sx + Math.cos(a) * RX * 1.08} y2={sy + Math.sin(a) * RY * 1.08} stroke={p.dim} strokeWidth={1} opacity={0.35} />; })}
        {Array.from({ length: n }, (_, k) => { const f = flash(k); return <g key={k}>
          <ellipse cx={sx} cy={sy} rx={RX * rr(k)} ry={RY * rr(k)} fill="none" stroke={p.dim} strokeWidth={1.6} opacity={0.6} />
          {f > 0.01 && <ellipse cx={sx} cy={sy} rx={RX * rr(k)} ry={RY * rr(k)} fill="none" stroke={ECHO} strokeWidth={3} opacity={0.25 + 0.75 * f} />}
        </g>; })}
        {/* the fronts: a hard white ring with a blue bloom, thinning as it travels */}
        {t0s.map((x, i) => { const u = (t - x) / run; if (u < 0 || u > 1.15) return null; const f = Math.min(u, 1.12), op = 1 - clamp((u - 0.9) / 0.25);
          return <g key={i} style={{ mixBlendMode: 'screen' }} opacity={op}>
            <ellipse cx={sx} cy={sy} rx={RX * f} ry={RY * f} fill="none" stroke={ECHO} strokeWidth={22} opacity={0.5} filter="url(#rp-bl)" />
            <ellipse cx={sx} cy={sy} rx={RX * f} ry={RY * f} fill="none" stroke={FRONT} strokeWidth={lerp(4, 2, f)} />
          </g>; })}
        {/* the source: a mast, its edge caught by the light, its lamp flaring with each ping */}
        <defs><linearGradient id="rp-mast" x1="0" x2="1"><stop offset="0" stopColor="#3a4048" /><stop offset="0.35" stopColor="#1c2026" /><stop offset="1" stopColor="#0c0e11" /></linearGradient>
          <pattern id="rp-dots" width={18} height={18} patternUnits="userSpaceOnUse"><circle cx={9} cy={9} r={1.1} fill={ECHO} opacity={0.22} /></pattern>
          <clipPath id="rp-gnd"><ellipse cx={sx} cy={sy} rx={RX * 1.12} ry={RY * 1.12} /></clipPath></defs>
        {/* the ground's phosphor tooth: a fine dot screen inside the plot, densest where the light is */}
        <rect x={sx - RX * 1.2} y={sy - RY * 1.2} width={RX * 2.4} height={RY * 2.4} fill="url(#rp-dots)" clipPath="url(#rp-gnd)" />
        {/* what the ping reaches: a drawn shore (land to the left, open water to the right, both made up), and receivers on
            it, houses on land and boats on the water, each caught and left glowing the first time a front passes it */}
        <g clipPath="url(#rp-gnd)">
          <path d={`M ${sx - RX * 1.2} ${sy - RY * 1.2} L ${sx + 150} ${sy - RY * 1.2} C ${sx + 80} ${sy - 120} ${sx + 230} ${sy - 40} ${sx + 170} ${sy + 40} C ${sx + 120} ${sy + 110} ${sx + 260} ${sy + 170} ${sx + 200} ${sy + RY * 1.2} L ${sx - RX * 1.2} ${sy + RY * 1.2} Z`} fill={ECHO} opacity={0.08} />
          <path d={`M ${sx + 150} ${sy - RY * 1.2} C ${sx + 80} ${sy - 120} ${sx + 230} ${sy - 40} ${sx + 170} ${sy + 40} C ${sx + 120} ${sy + 110} ${sx + 260} ${sy + 170} ${sx + 200} ${sy + RY * 1.2}`} fill="none" stroke={ECHO} strokeWidth={1.6} opacity={0.4} strokeDasharray="10 6" />
          {Array.from({ length: 9 }, (_, i) => <line key={i} x1={sx + 260 + (i % 3) * 60} x2={sx + RX * 1.2} y1={sy - RY + i * 56} y2={sy - RY + i * 56} stroke={ECHO} strokeWidth={1} opacity={0.12} />)}
        </g>
        {[[0.22, 2.6, 0], [0.36, 3.7, 0], [0.48, 1.9, 1], [0.58, 2.9, 0], [0.7, 4.3, 0], [0.8, 0.6, 1], [0.86, 3.3, 0], [0.95, 5.6, 1], [0.66, 0.1, 1]].map(([r, a, sea], i) => {
          const x = sx + Math.cos(a) * RX * r, y = sy + Math.sin(a) * RY * r, hit = t0s.map((x0) => x0 + run * r), first = hit[0];
          const lit = t >= first ? 1 : 0, f = Math.max(0, ...hit.map((h) => (t >= h ? Math.exp(-(t - h) * 4) : 0)));
          return <g key={`rx${i}`} transform={`translate(${x} ${y}) scale(1.45) translate(${-x} ${-y})`}>
            {f > 0.02 && <circle cx={x} cy={y - 8} r={10 + 26 * (1 - f)} fill="none" stroke={ECHO} strokeWidth={2} opacity={f} />}
            {sea ? <path d={`M ${x - 14} ${y - 4} L ${x + 14} ${y - 4} L ${x + 8} ${y + 4} L ${x - 8} ${y + 4} Z M ${x} ${y - 4} L ${x} ${y - 22}`} fill={lit ? ECHO : p.dim} stroke={lit ? ECHO : p.dim} strokeWidth={2} opacity={0.45 + 0.55 * Math.max(f, lit * 0.6)} />
              : <path d={`M ${x - 10} ${y + 4} L ${x - 10} ${y - 8} L ${x} ${y - 18} L ${x + 10} ${y - 8} L ${x + 10} ${y + 4} Z`} fill={lit ? ECHO : p.dim} opacity={0.45 + 0.55 * Math.max(f, lit * 0.6)} />}
          </g>;
        })}
        <path d={`M ${sx - 26} ${sy} L ${sx - 6} ${sy - 300} L ${sx + 6} ${sy - 300} L ${sx + 26} ${sy} Z`} fill="url(#rp-mast)" />
        <path d={`M ${sx - 26} ${sy} L ${sx - 6} ${sy - 300}`} stroke={ECHO} strokeWidth={2} opacity={0.7} />
        {[0.3, 0.55, 0.8].map((k) => <line key={k} x1={sx - 26 + 20 * k} x2={sx + 26 - 20 * k} y1={sy - 300 * k} y2={sy - 300 * k} stroke={ECHO} strokeWidth={1.2} opacity={0.35} />)}
        <circle cx={sx} cy={sy - 306} r={9} fill={p.accent} />
        <circle cx={sx} cy={sy - 306} r={9 + 60 * beacon} fill={p.accent} opacity={0.5 * beacon} filter="url(#rp-bl)" />
        <ellipse cx={sx} cy={sy} rx={40} ry={14} fill={ECHO} opacity={0.18 + 0.5 * beacon} filter="url(#rp-bl)" />
        {/* each ring's distance, scanned on the first time a front crosses it */}
        {Array.from({ length: n }, (_, k) => { const c = cross(k, 0), x = sx - RX * rr(k) * 0.5, y = sy - RY * rr(k) * 0.87, txt = typed(items[k], t, c, 18);
          // on the left of the mast, away from the report column, so the camera's push never walks them into the readout
          return t >= c && <g key={k}><line x1={x} y1={y} x2={x - 18} y2={y - 34} stroke={ECHO} strokeWidth={1.6} />
            <text x={x - 24} y={y - 42} textAnchor="end" fontFamily={MONO} fontSize={40} letterSpacing={3} fill={ECHO}>{txt}</text></g>; })}
      </g>
      <g fontFamily={MONO}>
        <text x={1360} y={190} fontSize={40} letterSpacing={isIndic(label) ? 0 : 3} fill={p.dim}>{`${label} ${count}/${pings}`}</text>
        {ft.lines.map((l, i) => <text key={i} x={1360} y={300 + i * ft.size} fontFamily={SERIF} fontSize={ft.size} fill={p.ink} opacity={ramp(t, 0.2, 0.6)}>{l}</text>)}
        {/* the reach, in one big reading: the outermost ring's distance, landing as the last front crosses it */}
        {(() => { const reach = items[n - 1] ?? '', fr = fitTitle(reach, 120, W - 1360 - 80, { family: MONO }, 0.5), at0 = cross(n - 1, 0);
          return <g opacity={ramp(t, at0, 0.3)}>
            <text x={1360} y={300 + ft.lines.length * ft.size + 140} fontSize={fr.size} fill={ECHO} opacity={0.35} filter="url(#rp-hal)">{fr.lines[0]}</text>
            <text x={1360} y={300 + ft.lines.length * ft.size + 140} fontSize={fr.size} fill={p.ink}>{fr.lines[0]}</text>
            <line x1={1360} x2={1360 + 160 * ramp(t, at0 + 0.2, 0.5, inOut)} y1={300 + ft.lines.length * ft.size + 168} y2={300 + ft.lines.length * ft.size + 168} stroke={p.accent} strokeWidth={4} /></g>; })()}
        {fs.lines.map((l, i) => <text key={i} x={1360} y={300 + ft.lines.length * ft.size + 220 + i * 50} fontFamily={INTER} fontSize={fs.size} fill={p.ink} opacity={0.8}>{typed(l, t, lastEnd - 0.4 + i * 0.6, 26)}</text>)}
      </g>
      <ReportRule t={t} dim={p.dim} />
      <Grade id="rp-c" wx={sx} wy={sy - 306} warm={0.35} />
      <Atmos id="rp-a" t={t} shafts={0} dust={30} />
      <Grain id="rp-g" seed={Math.floor(t * 12)} op={0.18} />
      <Vignette id="rp-v" op={0.8} />
    </Stage>
  );
};

/** A row of buildings drawn from a seed: old = low and outlined in cold echo lines, new = tall with lit windows. */
const Skyline: React.FC<{ y: number; mode: 'old' | 'new'; ink: string; t?: number }> = ({ y, mode, ink, t = 0 }) => {
  const N = 16, gap = (W - 240) / N;
  return <g><defs><linearGradient id="sk-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#222831" /><stop offset="1" stopColor="#0d1014" /></linearGradient></defs>{Array.from({ length: N }, (_, i) => { const x = 120 + i * gap + rnd(i + 5) * 10, w = gap * (0.55 + rnd(i + 8) * 0.3);
    if (mode === 'old') { const h = 40 + rnd(i + 11) * 90; return <g key={i} fill="none" stroke={ECHO} strokeWidth={2}>
      <path d={`M ${x} ${y} L ${x} ${y - h} L ${x + w / 2} ${y - h - 30} L ${x + w} ${y - h} L ${x + w} ${y}`} />
      <rect x={x + w * 0.4} y={y - 34} width={w * 0.2} height={34} /></g>; }
    const h = 150 + rnd(i + 31) * 360; return <g key={i}>
      <rect x={x} y={y - h} width={w} height={h} fill="url(#sk-b)" stroke={ink} strokeOpacity={0.35} strokeWidth={1.5} />
      <rect x={x + w * 0.62} y={y - h} width={w * 0.38} height={h} fill="#000" opacity={0.28} />
      {/* the port at night: most windows hold, a few switch on and off on their own slow clocks */}
      {Array.from({ length: Math.floor(h / 34) * 3 }, (_, k) => { const cx = k % 3, cy = Math.floor(k / 3), r = rnd(i * 53 + k * 7), flick = r > 0.9 && Math.sin(t * (0.6 + r) + k) > 0.2; return (rnd(i * 97 + k) > 0.45) !== flick &&
        <rect key={k} x={x + 10 + cx * (w - 20) / 3} y={y - h + 14 + cy * 34} width={(w - 20) / 3 - 8} height={14} fill="#ffcf8a" opacity={0.35 + 0.5 * rnd(i * 31 + k)} />; })}
    </g>; })}</g>;
};

/** rewrite-time: the old state held with its date; a sweep crosses and behind it the new state appears while ahead of it
 *  the old keeps fading; the old date wipes as the front reaches it and the new date is scanned on at 5 s; hold on both.
 *  items = [old date, new date]; images = [old picture, new picture], else a drawn skyline then and now. */
const RewriteTime: React.FC<SceneProps> = ({ palette, at = 0, items = ['1995', '2024'], title = 'THE SAME SHORE', sub = 'a fishing village became a port', images = [] }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const go = ramp(t, 2, 3, inOut), fx = lerp(-60, W + 60, go), gy = 800, old = items[0] ?? '', now = items[1] ?? '';
  const fade = 1 - 0.55 * ramp(t, 2, 3), live = t > 1.95 && t < 5.1;
  const pic = (src: string, cold: boolean) => <foreignObject x={0} y={0} width={W} height={H}><Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: cold ? 'grayscale(1) contrast(1.2) brightness(0.5)' : 'grayscale(0.6) contrast(1.1) brightness(0.62)' }} /></foreignObject>;
  const fd = fitTitle(old, 150, 700, { family: SERIF }, 0.5), fn = fitTitle(now, 150, 700, { family: SERIF }, 0.5);
  return (
    <Stage bg={p.ground}>
      <defs>
        <clipPath id="rt-new"><rect x={0} y={0} width={Math.max(0, fx)} height={H} /></clipPath>
        <clipPath id="rt-old"><rect x={fx} y={0} width={Math.max(0, W - fx)} height={H} /></clipPath>
        <linearGradient id="rt-fr" x1="0" x2="1"><stop offset="0" stopColor={ECHO} stopOpacity={0} /><stop offset="0.8" stopColor={ECHO} stopOpacity={0.35} /><stop offset="1" stopColor={FRONT} stopOpacity={0.8} /></linearGradient>
      </defs>
      {/* then: ahead of the front, fading as it waits */}
      <g clipPath="url(#rt-old)" opacity={fade}>
        {images[0] ? pic(images[0], true) : <><Skyline y={gy} mode="old" ink={p.ink} /><g transform={`translate(0 ${gy * 2}) scale(1 -1)`} opacity={0.12}><Skyline y={gy} mode="old" ink={p.ink} /></g></>}
      </g>
      {/* now: behind the front */}
      <g clipPath="url(#rt-new)">
        {images[1] ? pic(images[1], false) : <><Skyline y={gy} mode="new" ink={p.ink} t={t} /><g transform={`translate(0 ${gy * 2}) scale(1 -1)`} opacity={0.14}><Skyline y={gy} mode="new" ink={p.ink} t={t} /></g>
          {/* the drawn port is working: a container ship glides in along the waterline, its reflection under it */}
          {(() => { const sx = lerp(W + 80, W * 0.38, ramp(t, 2.8, 4.7, (u) => 1 - (1 - u) * (1 - u))), boxes = ['#5a3a34', '#2f4a5a', '#5a5236', '#3a4a3c', '#4a3a52'];
            const ship = <g transform={`translate(${sx} ${gy})`}>
              <path d="M 0 0 L 520 0 L 500 -46 L 30 -46 Z" fill="#14181d" stroke={ECHO} strokeOpacity={0.5} strokeWidth={2} />
              {Array.from({ length: 14 }, (_, k) => <rect key={k} x={60 + (k % 7) * 56} y={-46 - 30 - Math.floor(k / 7) * 30} width={52} height={27} fill={boxes[(k * 3) % 5]} stroke="#0b0d10" strokeWidth={2} />)}
              <rect x={470} y={-130} width={40} height={84} fill="#1b2026" stroke={ECHO} strokeOpacity={0.4} strokeWidth={2} />
              {[0, 1, 2].map((k) => <rect key={k} x={476} y={-120 + k * 20} width={28} height={8} fill="#ffcf8a" opacity={0.7} />)}
              <circle cx={6} cy={-50} r={4} fill={FRONT} opacity={0.6 + 0.4 * Math.sin(t * 5)} />
            </g>;
            return <>{ship}<g transform={`translate(0 ${gy * 2}) scale(1 -1)`} opacity={0.14}>{ship}</g></>; })()}</>}
      </g>
      <line x1={0} x2={W} y1={gy} y2={gy} stroke={ECHO} strokeWidth={2} opacity={0.5} />
      {live && <g style={{ mixBlendMode: 'screen' }}><rect x={fx - 220} y={0} width={220} height={H} fill="url(#rt-fr)" /><line x1={fx} x2={fx} y1={0} y2={H} stroke={FRONT} strokeWidth={3} /></g>}
      {/* the dates: then wipes as the front passes it, now is scanned on; at the end both are held, then small and dim */}
      {fx < W - 140 && <g clipPath="url(#rt-old)">{fd.lines.map((l, i) => <text key={i} x={W - 140} y={250 + i * fd.size} textAnchor="end" fontFamily={SERIF} fontSize={fd.size} fill={p.ink}>{l}</text>)}</g>}
      {t >= 5 && fn.lines.map((l, i) => <text key={i} x={W - 140} y={250 + i * fn.size} textAnchor="end" fontFamily={SERIF} fontSize={fn.size} fill={p.ink}>{typed(l, t, 5 + i * 0.3, 10)}</text>)}
      {t >= 5 && <line x1={W - 140 - 220 * ramp(t, 5.4, 0.5, inOut)} x2={W - 140} y1={250 + (fn.lines.length - 1) * fn.size + 34} y2={250 + (fn.lines.length - 1) * fn.size + 34} stroke={p.accent} strokeWidth={4} />}
      <g fontFamily={MONO} fontSize={40} letterSpacing={3}>
        <text x={W - 140} y={250 - fn.size * 0.85} textAnchor="end" fill={ECHO} opacity={ramp(t, 5.4, 0.4)}>NOW</text>
        {/* the subject line: 40 px, set solid for Indic (tracking pulls a vowel sign off its letter), and a long one takes a second line above instead of being cut to one */}
        {(() => { const ind = isIndic(title), f = fitTitle(title, 40, W - 280 - 760, { family: MONO, spacing: ind ? 0 : 3 }, 1), n = f.lines.length; return f.lines.slice(0, 2).map((l, i) => <text key={i} x={140} y={190 - (Math.min(n, 2) - 1 - i) * f.size * 1.25} fontSize={f.size} letterSpacing={ind ? 0 : 3} fill={p.dim}>{l}</text>); })()}
        <g opacity={ramp(t, 5.3, 0.5)}><text x={140} y={250} fill={ECHO} opacity={0.7}>{`THEN  ${old}`}</text></g>
      </g>
      {(() => { const f = fitTitle(sub, 44, W - 280, { family: INTER }, 1); return f.lines.map((l, i) => <text key={i} x={140} y={gy + 150 + i * 54} fontFamily={INTER} fontSize={f.size} fill={p.ink} opacity={0.85}>{typed(l, t, 5.4 + i * 0.5, Math.max(30, l.length / 0.7))}</text>); })()}
      <Grade id="rt-c" wx={Math.max(0, fx - 300)} wy={600} warm={0.25 * ramp(t, 2, 0.5)} />
      <Grain id="rt-g" seed={Math.floor(t * 12)} op={0.18} />
      <Vignette id="rt-v" op={0.8} />
    </Stage>
  );
};

/** motion-echo: the machine at rest, a small anticipation; the part moves on a long ease leaving a line after-image every
 *  0.25 s that fades over 1 s; it bumps against its stop with a clank; the travel reading lands as the after-images clear.
 *  values = [start angle, end angle] in degrees, counter-clockwise from pointing right. */
const MotionEcho: React.FC<SceneProps> = ({ palette, at = 0, values = [0, 118], title = 'THE ARM SWINGS OUT', sub = 'and stops hard at its limit', label = 'JOINT 2' }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  const a0 = values[0] ?? 0, a1 = Math.max(a0 + 20, Math.min(a0 + 170, values[1] ?? 118)), px = 700, py = 800, L = 480;
  const angAt = (tt: number) => { const ant = tt > 0.7 && tt < 1 ? -6 * Math.sin(((tt - 0.7) / 0.3) * Math.PI) : 0;
    const u = tt < 1 ? 0 : tt >= 4 ? 1 : inOut((tt - 1) / 3), bump = tt >= 4 ? -4 * Math.exp(-(tt - 4) * 7) * Math.cos((tt - 4) * 38) : 0;
    return lerp(a0, a1, u) + ant + bump; };
  const tip = (a: number, r = L) => [px + Math.cos((a * Math.PI) / 180) * r, py - Math.sin((a * Math.PI) / 180) * r];
  const a = angAt(t), shake = t >= 4 && t < 4.3 ? Math.sin(t * 120) * 8 * (1 - (t - 4) / 0.3) : 0, clank = t >= 4 ? Math.exp(-(t - 4) * 5) : 0;
  const ghosts = Array.from({ length: 13 }, (_, k) => 1 + k * 0.25).filter((tk) => t >= tk && t - tk < 1);
  const [sx, sy] = tip(a1 + 4, L * 0.92);
  const arc = (r: number, from: number, to: number) => { const [x0, y0] = tip(from, r), [x1, y1] = tip(to, r); return `M ${x0} ${y0} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${x1} ${y1}`; };
  const ft = fitTitle(title, 84, W - 1360 - 80, { family: SERIF }, 0.6), fs = fitTitle(sub, 40, W - 1360 - 80, { family: INTER }, 1);
  const travel = Math.round(a1 - a0);
  return (
    <Stage bg={p.ground}>
      <g transform={`translate(${shake} ${shake * 0.4})`}>
        <defs><filter id="me-bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={12} /></filter></defs>
        {/* the gauge: its scale, and the travel so far lit along it */}
        <path d={arc(L + 70, a0, a1 + 8)} fill="none" stroke={p.dim} strokeWidth={2} opacity={0.6} />
        {Array.from({ length: Math.floor((a1 - a0) / 10) + 1 }, (_, i) => { const [x0, y0] = tip(a0 + i * 10, L + 58), [x1, y1] = tip(a0 + i * 10, L + (i % 3 === 0 ? 92 : 80)); return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={p.dim} strokeWidth={2} />; })}
        {a > a0 + 0.5 && <path d={arc(L + 70, a0, Math.min(a, a1))} fill="none" stroke={ECHO} strokeWidth={5} />}
        {/* held at its limit the joint is still under load: a pulse runs the lit travel from start to stop, again and again */}
        {t > 4.6 && (() => { const ph = ((t - 4.6) / 1.4) % 1, aa = lerp(a0, a1, inOut(ph)); return <path d={arc(L + 70, Math.max(a0, aa - 10), aa)} fill="none" stroke={FRONT} strokeWidth={7} strokeLinecap="round" opacity={0.9 * Math.sin(ph * Math.PI)} />; })()}
        {/* the stop: a hatched block at the end of travel */}
        <g transform={`translate(${sx} ${sy}) rotate(${-(a1 + 4) - 90})`}>
          <rect x={-46} y={-14} width={92} height={28} fill={p.ground2} stroke={p.ink} strokeOpacity={0.5} strokeWidth={2} />
          <line x1={-46} x2={46} y1={-14} y2={-14} stroke={p.accent} strokeWidth={4} />
          {[-30, -10, 10, 30].map((u) => <line key={u} x1={u - 8} y1={14} x2={u + 8} y2={-14} stroke={p.dim} strokeWidth={2} />)}
        </g>
        {/* after-images: a cold line every quarter second, each fading over a second */}
        {ghosts.map((tk) => { const [x, y] = tip(angAt(tk)); return <line key={tk} x1={px} y1={py} x2={x} y2={y} stroke={ECHO} strokeWidth={3} opacity={0.55 * (1 - (t - tk))} />; })}
        {/* the arm: a tapered beam, rim-lit on its upper edge, on a hub and pedestal */}
        <g transform={`translate(${px} ${py}) rotate(${-a})`}>
          <defs><linearGradient id="me-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#363d46" /><stop offset="0.45" stopColor="#1d2126" /><stop offset="1" stopColor="#0d0f12" /></linearGradient></defs>
          <path d={`M 0 -30 L ${L} -14 L ${L} 14 L 0 30 Z`} fill="url(#me-arm)" />
          <path d={`M 0 22 L ${L} 10`} stroke="#000" strokeWidth={2} opacity={0.5} />
          <path d={`M 0 -30 L ${L} -14`} stroke={ECHO} strokeWidth={2.5} opacity={0.8} />
          <rect x={L - 10} y={-24} width={46} height={48} rx={6} fill="#262b31" stroke={ECHO} strokeOpacity={0.5} strokeWidth={2} />
          {[0.3, 0.55, 0.8].map((k) => <circle key={k} cx={L * k} cy={0} r={6} fill={p.ground} />)}
        </g>
        <path d={`M ${px - 110} ${py + 160} L ${px - 60} ${py} L ${px + 60} ${py} L ${px + 110} ${py + 160} Z`} fill="url(#me-ped)" />
        <path d={`M ${px - 110} ${py + 160} L ${px - 60} ${py}`} stroke={ECHO} strokeWidth={2} opacity={0.5} />
        <defs><radialGradient id="me-hub" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#4a525c" /><stop offset="0.6" stopColor="#22272d" /><stop offset="1" stopColor="#0e1013" /></radialGradient>
          <linearGradient id="me-ped" x1="0" x2="1"><stop offset="0" stopColor="#2a3038" /><stop offset="0.4" stopColor="#15181c" /><stop offset="1" stopColor="#090a0c" /></linearGradient></defs>
        <circle cx={px} cy={py} r={52} fill="url(#me-hub)" stroke={ECHO} strokeOpacity={0.6} strokeWidth={2.5} />
        {Array.from({ length: 6 }, (_, k) => { const a = (k * Math.PI) / 3; return <circle key={k} cx={px + Math.cos(a) * 36} cy={py + Math.sin(a) * 36} r={3.5} fill="#0b0c0e" />; })}
        <circle cx={px} cy={py} r={16} fill={p.ground} />
        <circle cx={px} cy={py} r={6} fill={t >= 4 ? p.accent : ECHO} opacity={t >= 4 ? 0.5 + 0.5 * Math.sin(t * 6) : 0.8} />
        {clank > 0.02 && <g style={{ mixBlendMode: 'screen' }}><circle cx={sx} cy={sy} r={30 + 90 * (1 - clank)} fill="none" stroke={FRONT} strokeWidth={3} opacity={clank} />
          <circle cx={sx} cy={sy} r={50} fill={p.accent} opacity={0.55 * clank} filter="url(#me-bl)" /></g>}
      </g>
      <g fontFamily={MONO}>
        <text x={1360} y={190} fontSize={40} letterSpacing={isIndic(label) ? 0 : 3} fill={p.dim}>{label}</text>
        {ft.lines.map((l, i) => <text key={i} x={1360} y={300 + i * ft.size} fontFamily={SERIF} fontSize={ft.size} fill={p.ink} opacity={ramp(t, 0.2, 0.6)}>{l}</text>)}
        {/* the reading lands as the last after-images clear */}
        <defs><filter id="me-hal" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation={9} /></filter></defs>
        <g opacity={ramp(t, 4.4, 0.3)}>
          <text x={1360} y={300 + ft.lines.length * ft.size + 130} fontSize={120} fill={ECHO} opacity={0.35} filter="url(#me-hal)">{`${travel}\u00b0`}</text>
          <text x={1360} y={300 + ft.lines.length * ft.size + 130} fontSize={120} fill={p.ink}>{`${travel}\u00b0`}</text>
          <line x1={1360} x2={1360 + 160 * ramp(t, 4.6, 0.5, inOut)} y1={300 + ft.lines.length * ft.size + 158} y2={300 + ft.lines.length * ft.size + 158} stroke={p.accent} strokeWidth={4} />
        </g>
        {fs.lines.map((l, i) => <text key={i} x={1360} y={300 + ft.lines.length * ft.size + 210 + i * 50} fontFamily={INTER} fontSize={fs.size} fill={p.ink} opacity={0.8}>{typed(l, t, 4.7 + i * 0.5, 28)}</text>)}
      </g>
      <ReportRule t={t} dim={p.dim} />
      <Grade id="me-c" wx={px} wy={py - 200} warm={0.3} />
      <Atmos id="me-a" t={t} shafts={2} dust={30} x0={W * 0.1} />
      <Grain id="me-g" seed={Math.floor(t * 12)} op={0.18} />
      <Vignette id="me-v" op={0.8} />
    </Stage>
  );
};

/** A radar sweep that finds something: rings and bearings, a sweeping beam with a fading trail, faint returns, then
 *  one contact that stays and is read out. values = [bearing deg, range 0..1 of the scope, range in km]. */
const RadarFind: React.FC<SceneProps> = ({ palette, at = 0, values, title = 'CONTACT', sub = 'Unknown return, north-east', label = 'SWEEP 3', images = [] }) => {
  const t = useT(at), p = usePalette(DARK_REPORT, palette);
  // The bearing and range readout is data: shown only when the shot gives it (or in the bare demo), never the demo's numbers under a real title.
  const [brg = 42, rr = 0.62, km = 18] = values ?? [], readout = (values?.length ?? 0) >= 3 || title === 'CONTACT';
  const cx = 760, cy = 560, R = 430, rpm = 110; // degrees a second
  // the scope is already running when the shot opens: the beam starts where it reaches the contact at 1.4 s, so a short shot
  // still lands its number while the line is spoken (before, the lock waited for the second turn, 3.6 s in)
  const lockAt = 1.4, deg = t * rpm + (brg + 360 - lockAt * rpm), sweep = deg % 360, turns = deg / 360;
  const pt = (a: number, r: number) => [cx + Math.sin((a * Math.PI) / 180) * r * R, cy - Math.cos((a * Math.PI) / 180) * r * R];
  const since = (a: number) => ((sweep - a) % 360 + 360) % 360; // degrees since the beam passed bearing a
  const glow = (a: number, passes = 0) => (turns * 360 >= a + passes * 360 ? Math.exp(-since(a) / 140) : 0);
  const clutter = Array.from({ length: 26 }, (_, i) => ({ a: rnd(i + 3) * 360, r: 0.15 + rnd(i + 70) * 0.8, s: 4 + rnd(i + 9) * 6 }));
  const found = t >= lockAt, lockOn = found ? ramp(t, lockAt, 0.5, back) : 0;
  const [bx, by] = pt(brg, rr);
  // once the contact locks, the camera leans in on it: a slow push about the contact, the readout stays put
  const push = found ? ramp(t, lockAt + 0.25, 1.6, inOut) : 0, z = 1 + 0.24 * push;
  return (
    <Stage bg={p.ground}>
      <g transform={`translate(${bx} ${by}) scale(${z}) translate(${-bx} ${-by})`}>
      <defs><radialGradient id="rf-scope"><stop offset="0" stopColor={p.ground2} /><stop offset="1" stopColor={p.ground} /></radialGradient></defs>
      <circle cx={cx} cy={cy} r={R} fill="url(#rf-scope)" />
      {/* a shot's picture (a chart or satellite view of the place) lies under the glass, grey and dim, so the beam and the contact stay the brightest things */}
      {images[0] && <g><clipPath id="rf-glass"><circle cx={cx} cy={cy} r={R} /></clipPath>
        <foreignObject x={cx - R} y={cy - R} width={R * 2} height={R * 2} clipPath="url(#rf-glass)"><Img src={images[0]} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(1.3) brightness(0.5)', opacity: 0.45 }} /></foreignObject></g>}
      <g stroke={p.dim} fill="none" opacity={0.7}>
        {[0.25, 0.5, 0.75, 1].map((f) => <circle key={f} cx={cx} cy={cy} r={R * f} strokeWidth={f === 1 ? 3 : 1.5} />)}
        <line x1={cx - R} x2={cx + R} y1={cy} y2={cy} strokeWidth={1.2} /><line x1={cx} x2={cx} y1={cy - R} y2={cy + R} strokeWidth={1.2} />
        {Array.from({ length: 36 }, (_, i) => { const [x1, y1] = pt(i * 10, 1), [x2, y2] = pt(i * 10, i % 9 === 0 ? 1.06 : 1.03); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2} />; })}
      </g>
      {['N', 'E', 'S', 'W'].map((d, i) => { const [x, y] = pt(i * 90, 1.13); return <text key={d} x={x} y={y + 12} textAnchor="middle" fontFamily={MONO} fontSize={40} fill={p.dim}>{d}</text>; })}
      {/* the beam and its trail: thin wedges behind it, each fainter */}
      {/* phosphor bloom: the beam glows into the glass, the scope face carries a faint green-grey cast and scanlines */}
      <defs><filter id="rf-bloom" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={14} /></filter>
        <pattern id="rf-scan" width={4} height={4} patternUnits="userSpaceOnUse"><rect width={4} height={1.4} fill="#000" opacity={0.35} /></pattern></defs>
      <g style={{ mixBlendMode: 'screen' }} filter="url(#rf-bloom)" opacity={0.9}>{Array.from({ length: 36 }, (_, i) => { const a0 = sweep - i * 2, a1 = a0 - 2.4, [x0, y0] = pt(a0, 1), [x1, y1] = pt(a1, 1);
        return <polygon key={i} points={`${cx},${cy} ${x0},${y0} ${x1},${y1}`} fill={p.ink} opacity={0.22 * Math.pow(0.9, i)} />; })}</g>
      <g style={{ mixBlendMode: 'screen' }}>{Array.from({ length: 36 }, (_, i) => { const a0 = sweep - i * 2, a1 = a0 - 2.4, [x0, y0] = pt(a0, 1), [x1, y1] = pt(a1, 1);
        return <polygon key={i} points={`${cx},${cy} ${x0},${y0} ${x1},${y1}`} fill={p.ink} opacity={0.22 * Math.pow(0.9, i)} />; })}</g>
      <circle cx={cx} cy={cy} r={R} fill="url(#rf-scan)" />
      <circle cx={cx} cy={cy} r={R} fill="#9fb8a6" opacity={0.05} />
      {(() => { const [x, y] = pt(sweep, 1); return <line x1={cx} y1={cy} x2={x} y2={y} stroke={p.ink} strokeWidth={3} opacity={0.9} />; })()}
      {clutter.map((c, i) => { const g = glow(c.a) * 0.55; if (g < 0.02) return null; const [x, y] = pt(c.a, c.r); return <circle key={i} cx={x} cy={y} r={c.s} fill={p.ink} opacity={g} />; })}
      {(() => { const g = Math.max(glow(brg), found ? 0.55 : 0); return g > 0.02 && <circle cx={bx} cy={by} r={13} fill={found ? p.accent : p.ink} opacity={Math.min(1, g + (found ? 0.4 : 0))} />; })()}
      {/* the locked contact burns into the phosphor: a soft red bloom under the dot, so it reads as light on glass, not a flat disc */}
      {found && <g style={{ mixBlendMode: 'screen' }} opacity={0.75 * clamp(lockOn * 2) * (0.85 + 0.15 * Math.sin(t * 7))}>
        <defs><radialGradient id="rf-hot"><stop offset="0" stopColor={p.accent} stopOpacity={0.9} /><stop offset="0.35" stopColor={p.accent} stopOpacity={0.35} /><stop offset="1" stopColor={p.accent} stopOpacity={0} /></radialGradient></defs>
        <circle cx={bx} cy={by} r={70} fill="url(#rf-hot)" /></g>}
      {/* the scope is behind curved glass: a faint cool reflection across its upper left, and the rim catches the room light */}
      <defs><linearGradient id="rf-glare" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dfe8ee" stopOpacity={0.10} /><stop offset="0.4" stopColor="#dfe8ee" stopOpacity={0.03} /><stop offset="0.55" stopColor="#dfe8ee" stopOpacity={0} /></linearGradient></defs>
      <circle cx={cx} cy={cy} r={R} fill="url(#rf-glare)" />
      <circle cx={cx} cy={cy} r={R + 4} fill="none" stroke="#dfe8ee" strokeOpacity={0.12} strokeWidth={6} strokeDasharray={`${R * 1.4} ${R * 5}`} transform={`rotate(-150 ${cx} ${cy})`} />
      {found && <g opacity={clamp(lockOn * 2)}>
        <rect x={bx - 38 * lerp(2, 1, lockOn)} y={by - 38 * lerp(2, 1, lockOn)} width={76 * lerp(2, 1, lockOn)} height={76 * lerp(2, 1, lockOn)} fill="none" stroke={p.accent} strokeWidth={4} />
      </g>}
      </g>
      {found && <line x1={bx + 40 * z} y1={by - 40 * z} x2={1300} y2={300} stroke={p.accent} strokeWidth={2} opacity={clamp(lockOn * 2)} />}
      <g fontFamily={MONO}>
        <text x={1300} y={160} fontSize={40} fill={p.dim}>{label}</text>
        <g opacity={lockOn}>
          {(() => { const ft = fitTitle(title, 96, W - 1360, { family: SERIF }), fs = fitTitle(sub, 40, W - 1360, { family: INTER }, 1), extra = (ft.lines.length - 1) * ft.size + (fs.lines.length - 1) * 48; return <>
            {ft.lines.map((l, i) => <text key={`t${i}`} x={1300} y={290 + i * ft.size} fontFamily={SERIF} fontSize={ft.size} fill={p.ink}>{l}</text>)}
            {fs.lines.map((l, i) => <text key={`s${i}`} x={1300} y={354 + (ft.lines.length - 1) * ft.size + i * 48} fontFamily={INTER} fontSize={fs.size} fill={p.dim}>{l}</text>)}
            {readout && <text x={1300} y={446 + extra} fontSize={40} fill={p.ink}>{`BRG ${String(Math.round(brg)).padStart(3, '0')}°`}</text>}
            {readout && <text x={1300} y={500 + extra} fontSize={40} fill={p.ink}>{`RNG ${km} KM`}</text>}</>; })()}
        </g>
      </g>
      <Atmos id="rf-a" t={t} shafts={2} dust={40} x0={W * 0.55} />
      <Grade id="rf-c" wx={W * 0.5} wy={H * 0.5} warm={0.25} />
      <Grain id="rf-grain" seed={Math.floor(t * 12)} op={0.14} />
      <Vignette id="rf-vig" op={0.7} />
    </Stage>
  );
};

export const INSIDE_LOOKS = [HEAT_VISION, LASER_SCAN, ARCHIVE_TABLE, DARK_REPORT];
export const INSIDE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'heat-vision/heat-reveal': HeatReveal,
  'heat-vision/heat-compare': HeatCompare,
  'heat-vision/scan-to-heat': ScanToHeat,
  'heat-vision/travelling-split': TravellingSplit,
  'heat-vision/isotherm-alarm': IsothermAlarm,
  'laser-scan/scan-measure': ScanMeasure,
  'archive-table/photo-slide': PhotoSlide,
  'archive-table/document-mark': DocumentMark,
  'dark-report/slow-push-quote': SlowPushQuote,
  'dark-report/date-stamp': DateStamp,
  'dark-report/radar-find': RadarFind,
  'dark-report/radial-ping': RadialPing,
  'dark-report/rewrite-time': RewriteTime,
  'dark-report/motion-echo': MotionEcho,
};
void back;
