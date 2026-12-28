// Archive Desk signature scenes: real archive scans (passed as `images`) lying on a cool backlit table in a thin
// aluminium frame, one camera over the table, and a 2.5× magnifier that is the door into each object. Inside the lens
// the object changes: a negative develops into a positive (negative-develops), one typed line lights up and its figure
// lifts into a reading card (line-lights-up), two records of the same photograph disagree and the wrong one is struck
// (two-records), and every object's tag flies into one dated index (table-index). Orange only points at the evidence.
// The preview passes six NASA photographs of Robert Goddard's rocket work (public/styles-preview/archive/CREDITS.md).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { W, H, FitLines, clamp, fitTitle, easeOut, inOut, lerp, ramp, useT, usePalette, type SceneProps } from './shared.tsx';
import { ARCHIVE_TABLE } from './inside.tsx';

const INDIC = '"Noto Sans Telugu", "Noto Sans Devanagari"';
const MONO = `"Space Mono", ${INDIC}, monospace`;
const SERIF = `"Instrument Serif", ${INDIC}, serif`;
const C = { table: '#f5f8fa', frame: '#a9afb5', desk: '#1c1e21', ink: '#16181b', plate: '#101113', paperWhite: '#fbf9f4', accent: '#ff5f24' };

/** Hold the frame until every scan has loaded (SVG <image> is not tracked by Remotion on its own). */
const useScans = (urls: string[]) => {
  const [h] = useState(() => (urls.length ? delayRender('archive scans') : null));
  useEffect(() => {
    if (h === null) return;
    let n = urls.length; const done = () => { n -= 1; if (n <= 0) continueRender(h); };
    urls.forEach((u) => { const im = new Image(); im.onload = done; im.onerror = done; im.src = u; });
  }, [h, urls]);
};

type Obj = { src?: string; x: number; y: number; w: number; h: number; rot?: number; neg?: boolean; tag?: string };
/** One scan on the table: prints read darker than the table with a glowing edge; a negative is the scan inverted on a
 *  clear film base. Without a scan it is an empty film sleeve (never a drawn picture). */
const Scan: React.FC<{ o: Obj; id: string; dev?: { r: number; cx: number; cy: number } | null; dim?: number }> = ({ o, id, dev, dim = 1 }) => {
  const neg = o.neg && (!dev || dev.r < 1e5);
  return (
    <g transform={`translate(${o.x} ${o.y}) rotate(${o.rot ?? 0})`} opacity={dim}>
      <rect x={-o.w / 2 - 10} y={-o.h / 2 - 10} width={o.w + 20} height={o.h + 20} fill="#ffffff" opacity={0.9} filter="url(#at-glow)" />
      {o.neg && <rect x={-o.w / 2 - 22} y={-o.h / 2 - 22} width={o.w + 44} height={o.h + 44} fill="#d9dee2" opacity={0.85} />}
      {o.src ? <image href={o.src} x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} preserveAspectRatio="xMidYMid slice" filter={neg ? 'url(#at-neg)' : 'url(#at-print)'} />
        : <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill="#c9cfd4" />}
      {o.neg && dev && dev.r > 0 && o.src && <g clipPath={`url(#${id}-dev)`}><image href={o.src} x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} preserveAspectRatio="xMidYMid slice" filter="url(#at-print)" /></g>}
      {o.neg && dev && dev.r > 0 && <circle cx={dev.cx} cy={dev.cy} r={dev.r} fill="none" stroke="#ffcf8a" strokeWidth={3} opacity={0.75} />}
      {o.neg && dev && <defs><clipPath id={`${id}-dev`}><circle cx={dev.cx} cy={dev.cy} r={Math.max(0, dev.r)} /></clipPath></defs>}
    </g>
  );
};
const Defs: React.FC = () => (
  <defs>
    <filter id="at-glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9" /></filter>
    <filter id="at-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
    <filter id="at-neg" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="-0.86 0 0 0 0.9  0 -0.86 0 0 0.91  0 0 -0.84 0 0.93  0 0 0 1 0" /></filter>
    <filter id="at-print" colorInterpolationFilters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="0.95" intercept="0.01" /><feFuncG type="linear" slope="0.95" intercept="0.01" /><feFuncB type="linear" slope="0.96" intercept="0.015" /></feComponentTransfer></filter>
    <radialGradient id="at-table" cx="50%" cy="46%" r="70%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.7" stopColor={C.table} /><stop offset="1" stopColor="#dfe5ea" /></radialGradient>
    <radialGradient id="at-lensEdge"><stop offset="0.8" stopColor="#000" stopOpacity={0} /><stop offset="0.97" stopColor="#000" stopOpacity={0.35} /><stop offset="1" stopColor="#000" stopOpacity={0.6} /></radialGradient>
  </defs>
);
const TW = 3600, TH = 2200;
/** The table in its frame on the dark desk. */
const Table: React.FC<{ light?: number }> = ({ light = 1 }) => (
  <g>
    <rect x={-3000} y={-3000} width={TW + 6000} height={TH + 6000} fill={C.desk} />
    <rect x={-40} y={-40} width={TW + 80} height={TH + 80} rx={18} fill={C.frame} />
    <rect x={-30} y={-30} width={TW + 60} height={TH + 60} rx={12} fill="#c7ccd1" />
    <rect width={TW} height={TH} fill="url(#at-table)" opacity={light} />
    {light < 1 && <rect width={TW} height={TH} fill="#2a2e33" opacity={1 - light} />}
  </g>
);
type Cam = { x: number; y: number; z: number; roll?: number };
const camT = (c: Cam) => `translate(${W / 2} ${H / 2}) rotate(${c.roll ?? 0}) scale(${c.z}) translate(${-c.x} ${-c.y})`;
/** The magnifier at table point (lx, ly), radius r (table units), 2.5×: the content again, enlarged about the lens
 *  centre and clipped to the glass, an edge darkening, a dark rim and its shadow on the table. */
const Lens: React.FC<{ id: string; lx: number; ly: number; r: number; drop: number; m?: number; children: React.ReactNode; over?: React.ReactNode }> = ({ id, lx, ly, r, drop, m = 2.5, children, over }) => {
  if (drop <= 0) return null;
  const k = lerp(1.35, 1, drop), sh = lerp(60, 16, drop);
  return (
    <g opacity={clamp(drop * 2)}>
      <circle cx={lx + sh} cy={ly + sh * 1.4} r={r * k * 1.06} fill="#000" opacity={0.28} filter="url(#at-shadow)" />
      <defs><clipPath id={`${id}-glass`}><circle cx={lx} cy={ly} r={r * k} /></clipPath></defs>
      <g clipPath={`url(#${id}-glass)`}>
        <g transform={`translate(${lx} ${ly}) scale(${m}) translate(${-lx} ${-ly})`}>{children}</g>
        {over}
        <circle cx={lx} cy={ly} r={r * k} fill="url(#at-lensEdge)" />
      </g>
      <circle cx={lx} cy={ly} r={r * k + 9} fill="none" stroke="#141618" strokeWidth={22} />
      <circle cx={lx} cy={ly} r={r * k + 20} fill="none" stroke="#7d848b" strokeWidth={3} opacity={0.8} />
      <circle cx={lx} cy={ly} r={r * k - 2} fill="none" stroke="#9fdcff" strokeWidth={2} opacity={0.35} />
    </g>
  );
};
/** A reading card: label, the reading large, its source; it wipes in from its leader side. */
const Card: React.FC<{ x: number; y: number; w?: number; label: string; reading: string; source: string; on: number; serif?: boolean; struck?: number; crop?: React.ReactNode }> = ({ x, y, w = 760, label, reading, source, on, serif, struck = 0, crop }) => {
  if (on <= 0) return null;
  // the source line reads at 40 px (the floor for text that matters) and wraps rather than shrinks; the card grows to fit
  // the reading fits its card (smaller, then onto a second line) instead of running off the plate
  const rx = crop ? 230 : 0, src = fitTitle(source, 40, w - 68 - rx, { family: MONO }, 1);
  const rd = fitTitle(reading, serif ? 96 : crop ? 80 : 92, w - 68 - rx, { family: serif ? SERIF : MONO, weight: serif ? 400 : 700 }, 0.6), extra = (rd.lines.length - 1) * rd.size * 1.05;
  const h = (crop ? 420 : 300) + extra + (src.lines.length - 1) * 48;
  return (
    <g transform={`translate(${x} ${y})`} opacity={clamp(on * 1.6)}>
      <g style={{ clipPath: `inset(0 ${(1 - easeOut(on)) * 100}% 0 0)` }}>
        <rect width={w} height={h} rx={10} fill={C.plate} opacity={0.94} />
        {crop && <g transform="translate(34 34)">{crop}</g>}
        <text x={34 + rx} y={86} fontFamily={MONO} fontSize={42} fill={C.paperWhite} opacity={0.75}>{label}</text>
        {rd.lines.map((l, i) => <text key={i} x={34 + rx} y={(serif ? 196 : 200) + i * rd.size * 1.05} fontFamily={serif ? SERIF : MONO} fontWeight={serif ? 400 : 700} fontSize={rd.size} fill={C.paperWhite}>{l}</text>)}
        {src.lines.map((l, i) => <text key={i} x={34 + rx} y={h - 40 - (src.lines.length - 1 - i) * 48} fontFamily={MONO} fontSize={src.size} fill={C.paperWhite} opacity={0.78}>{l}</text>)}
        {struck > 0 && <line x1={24 + rx} y1={168} x2={24 + rx + (w - 60 - rx) * easeOut(struck)} y2={168} stroke={C.accent} strokeWidth={10} strokeLinecap="round" />}
      </g>
    </g>
  );
};
const Corners: React.FC<{ x: number; y: number; w: number; h: number; on: number; s?: number }> = ({ x, y, w, h, on, s = 70 }) => on <= 0 ? null : (
  <g fill="none" stroke={C.accent} strokeWidth={8} opacity={on}>
    <path d={`M${x} ${y + s} V${y} H${x + s}`} /><path d={`M${x + w - s} ${y} H${x + w} V${y + s}`} /><path d={`M${x} ${y + h - s} V${y + h} H${x + s}`} /><path d={`M${x + w - s} ${y + h} H${x + w} V${y + h - s}`} />
  </g>
);
const Tag: React.FC<{ x: number; y: number; text: string; op?: number; anchor?: 'start' | 'end'; size?: number }> = ({ x, y, text, op = 1, anchor = 'start', size = 42 }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={MONO} fontSize={size} fill={C.ink} opacity={op}>{text}</text>
);
const SRC = ['msfc-9132833', 'msfc-9138033', 'gsfc-e002224', 'gsfc-e002225', 'gsfc-e002210', 'gsfc-e002202'];
const pick = (images: string[] | undefined, name: string) => images?.find((u) => u.includes(name)) ?? images?.[SRC.indexOf(name)];
/** Aspect (w/h) of each preview scan; any other scan is laid at 3:4. */
const ASPECT: Record<string, number> = { 'msfc-9132833': 1236 / 1600, 'msfc-9138033': 1196 / 1600, 'gsfc-e002224': 1228 / 1600, 'gsfc-e002225': 1226 / 1600, 'gsfc-e002210': 1184 / 1600, 'gsfc-e002202': 976 / 1600 };
const obj = (images: string[] | undefined, name: string, x: number, y: number, h: number, extra: Partial<Obj> = {}): Obj => ({ src: pick(images, name), x, y, h, w: h * (ASPECT[name] ?? 0.75), ...extra });

// ---------------------------------------------------------------- negative-develops

const NegativeDevelops: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'Robert H. Goddard', label = 'IN THE FRAME', sub = 'MSFC 9132833 · 16 MAR 1926' }) => {
  const t = useT(at); usePalette(ARCHIVE_TABLE, palette);
  useScans(images ?? []);
  const plate = obj(images, 'msfc-9132833', 1500, 1080, 1250, { neg: true }), side = obj(images, 'msfc-9138033', 2500, 1020, 1000, { rot: 3 }), far = obj(images, 'gsfc-e002210', 560, 1150, 900, { rot: -4 });
  // the subject: Goddard, right of the frame in the scan (fractions of the scan)
  const sx = plate.x + (0.79 - 0.5) * plate.w, sy = plate.y + (0.62 - 0.5) * plate.h;
  // 0-0.4 s the lens drops; 0.4-1.5 s push in; 1.5-3.5 s develop front from the centre; 3.5 s the name lands; hold
  const drop = ramp(t, 0, 0.4, easeOut), push = ramp(t, 0.4, 1.1, inOut), dev = ramp(t, 1.5, 2.0, inOut);
  // after the push the lens keeps drifting across the plate while it develops, a hand on the loupe
  const drift = ramp(t, 1.5, 3.4, inOut);
  const cam: Cam = { x: lerp(1550, sx - 60, push) + 50 * drift + 5 * Math.sin(t * 1.2), y: lerp(1080, sy, push) - 20 * drift + 4 * Math.sin(t * 0.8), z: lerp(0.62, 1.55, push) + 0.02 * t + 0.08 * drift, roll: lerp(-2, 0, push) + 0.6 * drift };
  const R = 250, d = { r: dev * (R / 2.5) * 1.06, cx: sx - plate.x, cy: sy - plate.y };
  const content = (dv: typeof d | null) => <><Table /><Scan o={far} id="nd-f" /><Scan o={side} id="nd-s" /><Scan o={plate} id={dv ? 'nd-pl' : 'nd-p'} dev={dv} /></>;
  return (
    <AbsoluteFill style={{ background: C.desk }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        <Defs />
        <g transform={camT(cam)}>
          {content(null)}
          <Lens id="nd" lx={sx} ly={sy} r={R} drop={drop}>{content(d)}</Lens>
          <Corners x={sx - R - 60} y={sy - R - 60} w={2 * R + 120} h={2 * R + 120} on={ramp(t, 0.6, 0.4)} s={60} />
        </g>
        <g opacity={ramp(t, 0.9, 0.4)}>
          <rect x={1330} y={60} width={520} height={136} rx={10} fill={C.plate} opacity={0.9} />
          <text x={1360} y={118} fontFamily={MONO} fontWeight={700} fontSize={44} fill={C.paperWhite}>×2.5</text>
          <text x={1360} y={172} fontFamily={MONO} fontSize={42} fill={C.paperWhite}>{dev >= 1 ? 'negative → positive' : 'negative'}</text>
        </g>
        <Card x={90} y={80} w={820} label={label} reading={title} source={sub} on={ramp(t, 3.5, 0.4)} serif />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- line-lights-up

const LineLightsUp: React.FC<SceneProps> = ({ palette, at = 0, images, title = '19 MAY 1937', label = 'SUCCESSFUL TEST', sub = 'NASA G-64-1173 · GSFC e002225' }) => {
  const t = useT(at); usePalette(ARCHIVE_TABLE, palette);
  useScans(images ?? []);
  const doc = obj(images, 'gsfc-e002225', 1700, 1000, 1700, { rot: 0 }), other = obj(images, 'gsfc-e002202', 2700, 1050, 1250, { rot: 4 });
  const k = doc.h / 1600, X = (px: number) => doc.x - doc.w / 2 + px * k, Y = (py: number) => doc.y - doc.h / 2 + py * k;
  // line 2 of the typed caption ("New Mexico. Successful test of May 19, 1937."), the figure at its end
  const ly = Y(1400), lx0 = X(255), lx1 = X(950), fx0 = X(788), fx1 = X(948);
  // 0-1 s the lens tracks along the line; 1-1.5 s the line brightens, the rest dims; 1.5-2 s the underline; 2-2.8 s
  // the figure lifts into the card; hold.
  const track = ramp(t, 0, 1.0, inOut), lx = lerp(X(420), (fx0 + fx1) / 2 - 20, track), dimIn = ramp(t, 1.0, 0.5), under = ramp(t, 1.5, 0.45, inOut), lift = ramp(t, 2.0, 0.8, inOut);
  const cam: Cam = { x: lerp(X(560), lx + 120, 0.6 + 0.4 * track), y: ly - 60, z: 1.7 + 0.03 * t, roll: lerp(1.5, 0, track) };
  const R = 200;
  const content = <><Table /><Scan o={other} id="ll-o" /><Scan o={doc} id="ll-d" /></>;
  const over = <g>
    {/* the rest of the page dims to 40% inside the lens, the line keeps its light */}
    <path fillRule="evenodd" d={`M${lx - 900} ${ly - 900} h1800 v1800 h-1800 Z M${lx - 900} ${ly - 2.5 * 14} h1800 v${2.5 * 26} h-1800 Z`} fill="#000" opacity={0.6 * dimIn} transform={`translate(${lx} ${ly}) scale(1) translate(${-lx} ${-ly})`} />
    <line x1={lx + (fx0 - lx) * 2.5} x2={lx + (fx0 - lx) * 2.5 + (fx1 - fx0) * 2.5 * under} y1={ly + 2.5 * 9} y2={ly + 2.5 * 9} stroke={C.accent} strokeWidth={7} strokeLinecap="round" />
  </g>;
  const cardX = 100, cardY = 90;
  return (
    <AbsoluteFill style={{ background: C.desk }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        <Defs />
        <g transform={camT(cam)}>
          {content}
          <line x1={lx0} x2={lx1} y1={ly + 10} y2={ly + 10} stroke={C.accent} strokeWidth={0} />
          <Lens id="ll" lx={lx} ly={ly} r={R} drop={ramp(t, 0, 0.3)} over={over}>{content}</Lens>
        </g>
        {lift > 0 && (() => { const ax = W / 2 + ((fx0 + fx1) / 2 - cam.x) * cam.z, ay = H / 2 + (ly - cam.y) * cam.z; return <path d={`M${ax - 40} ${ay - 60} L${lerp(ax - 40, cardX + 400, lift)} ${lerp(ay - 60, cardY + 300, lift)}`} stroke={C.accent} strokeWidth={6} fill="none" />; })()}
        <Card x={cardX} y={cardY} w={800} label={label} reading={title} source={sub} on={lift} />
        <Tag x={120} y={H - 90} text="GSFC e002225 · ROSWELL, N.M." op={0.85} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- two-records

const TwoRecords: React.FC<SceneProps> = ({ palette, at = 0, images, items = ['16 MAR 1926', '08 DEC 2017'], label = 'RECORD DATE', sub = 'the date the scan was posted' }) => {
  const t = useT(at); usePalette(ARCHIVE_TABLE, palette);
  useScans(images ?? []);
  // the cards hold the top of the frame, so the prints sit below them, whole
  const a = obj(images, 'msfc-9132833', 1150, 1500, 880, { rot: -2 }), b = obj(images, 'gsfc-e002224', 2450, 1500, 880, { rot: 2 });
  // a slow handheld push across the table, then it leans toward the surviving record as the other is struck
  const cam: Cam = { x: 1800 + 14 * t - 160 * ramp(t, 3.6, 1.2, inOut) + 6 * Math.sin(t * 1.3), y: 1010 + 5 * Math.sin(t * 0.9), z: 0.5 + 0.008 * t };
  // 0-1 s two cards slide in from their objects' leaders; held while both are read; 3.6-4.1 s the wrong one is
  // struck through in orange; hold on the survivor.
  const inA = ramp(t, 0.2, 0.8, inOut), inB = ramp(t, 0.45, 0.8, inOut), strike = ramp(t, 3.6, 0.5, inOut);
  const crop = (src?: string) => <svg width={170} height={220} viewBox="560 120 620 800" preserveAspectRatio="xMidYMid slice">{src ? <image href={src} width={1236} height={1600} filter="url(#at-print)" /> : <rect width={1236} height={1600} fill="#c9cfd4" />}</svg>;
  return (
    <AbsoluteFill style={{ background: C.desk }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        <Defs />
        <g transform={camT(cam)}>
          <Table />
          <Scan o={a} id="tr-a" /><Scan o={b} id="tr-b" />
        </g>
        <path d={`M${W / 2 + (a.x - cam.x) * cam.z} ${H / 2 + (a.y - a.h / 2 - cam.y) * cam.z} V${530}`} stroke={C.accent} strokeWidth={6} opacity={inA} />
        <path d={`M${W / 2 + (b.x - cam.x) * cam.z} ${H / 2 + (b.y - b.h / 2 - cam.y) * cam.z} V${530}`} stroke={C.accent} strokeWidth={6} opacity={inB * (1 - 0.6 * strike)} />
        <g transform={`translate(${lerp(-40, 0, inA)} 0)`}><Card x={70} y={110} w={880} label={label} reading={items[0]} source="MSFC 9132833" on={inA} crop={crop(a.src)} /></g>
        <g transform={`translate(${lerp(40, 0, inB)} 0)`} opacity={1 - 0.45 * strike}><Card x={970} y={110} w={880} label={label} reading={items[1]} source={strike > 0.5 ? sub : 'GSFC e002224'} on={inB} crop={crop(b.src)} struck={strike} /></g>
        {/* the caption sits on a plate, as the cards do, under the prints */}
        <g opacity={ramp(t, 1.2, 0.4)}><rect x={W / 2 - 470} y={H - 82} width={940} height={64} rx={8} fill={C.plate} opacity={0.94} />
          <FitLines text="same photograph · two catalogue records" x={W / 2} y={H - 36} size={40} maxW={900} family={MONO} fill={C.paperWhite} textAnchor="middle" /></g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- table-index

const TableIndex: React.FC<SceneProps> = ({ palette, at = 0, images, title = 'Goddard archive' }) => {
  const t = useT(at); usePalette(ARCHIVE_TABLE, palette);
  useScans(images ?? []);
  const rows = [
    { o: obj(images, 'msfc-9132833', 520, 760, 980, { rot: -3 }), date: '1926-03-16', what: 'rocket in its frame', id: 'MSFC 9132833' },
    { o: obj(images, 'msfc-9138033', 1250, 1420, 900, { rot: 2 }), date: '1926', what: 'drawing, figure 1', id: 'MSFC 9138033' },
    { o: obj(images, 'gsfc-e002210', 1820, 700, 900, { rot: -1.5 }), date: '1935-09-23', what: 'with Lindbergh', id: 'GSFC e002210' },
    { o: obj(images, 'gsfc-e002225', 2480, 1380, 960, { rot: 3 }), date: '1937-05-19', what: 'test at Roswell', id: 'GSFC e002225' },
    { o: obj(images, 'gsfc-e002202', 3100, 760, 960, { rot: -2 }), date: '1940', what: '22-foot rocket', id: 'GSFC e002202' },
  ];
  // 0-1.5 s rise to the whole table; 1.6-3.8 s each tag flies into the index, one every 0.45 s with a tick; hold;
  // 4.2-5 s the table light dims, the last object stays lit.
  // the table settles to the left of the index panel (x < LX - 60), every print whole
  const LX = 1030, zEnd = 0.26, xEnd = 40 - (70 - W / 2) / zEnd;
  const rise = ramp(t, 0, 1.5, inOut), cam: Cam = { x: lerp(1500, xEnd, rise), y: lerp(1050, 1080, rise), z: lerp(0.8, zEnd, rise) };
  const dimT = ramp(t, 4.2, 0.8, inOut);
  const S = (x: number, y: number) => [W / 2 + (x - cam.x) * cam.z, H / 2 + (y - cam.y) * cam.z];
  const LY = 220, RH = 132;
  return (
    <AbsoluteFill style={{ background: C.desk }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">
        <Defs />
        <g transform={camT(cam)}>
          <Table light={1 - 0.75 * dimT} />
          {rows.map((r, i) => {
            // each print lifts off the light box while its tag flies to the index, its shadow spreading, then settles
            const lift = Math.sin(Math.PI * ramp(t, 1.5 + i * 0.45, 0.65, inOut)), k = 1 + 0.06 * lift;
            return <g key={i} transform={`translate(${r.o.x} ${r.o.y}) scale(${k}) rotate(${-1.5 * lift}) translate(${-r.o.x} ${-r.o.y})`}>
              {lift > 0.01 && <rect x={r.o.x - r.o.w / 2 + 30 * lift} y={r.o.y - r.o.h / 2 + 40 * lift} width={r.o.w} height={r.o.h} fill="#000" opacity={0.35 * lift} filter="url(#at-shadow)" />}
              <Scan o={r.o} id={`ti-${i}`} dim={i === rows.length - 1 ? 1 : 1 - 0.7 * dimT} />
            </g>;
          })}
        </g>
        <rect x={LX - 50} y={LY - 150} width={W - LX + 10} height={RH * rows.length + 200} rx={12} fill={C.plate} opacity={0.93 * ramp(t, 1.3, 0.4)} />
        {/* a long archive name shrinks, then takes two lines growing up inside the panel */}
        <FitLines text={`INDEX · ${title.toUpperCase()}`} x={LX} y={LY - 66} size={42} maxW={W - LX - 50} family={MONO} fill={C.paperWhite} opacity={ramp(t, 1.4, 0.4) * 0.75} />
        {rows.map((r, i) => {
          const fly = ramp(t, 1.6 + i * 0.45, 0.45, inOut), [ox, oy] = S(r.o.x - r.o.w / 2, r.o.y + r.o.h / 2 + 40);
          const x = lerp(ox, LX + 40, fly), y = lerp(oy, LY + i * RH + 40, fly), on = clamp((t - 1.5 - i * 0.45) * 4);
          if (on <= 0) return null;
          return <g key={i} opacity={on}>
            <text x={x} y={y} fontFamily={MONO} fontWeight={700} fontSize={44} fill={fly < 1 ? C.ink : C.paperWhite}>{r.date}</text>
            {fly >= 1 && <><FitLines text={r.what} x={LX + 350} y={y} size={40} maxW={W - LX - 420} family={MONO} fill={C.paperWhite} /><FitLines text={r.id} x={LX + 350} y={y + 48} size={40} maxW={W - LX - 420} family={MONO} fill={C.paperWhite} opacity={0.65} />
              <path d={`M${LX - 22} ${y - 16} l12 12 l22 -26`} fill="none" stroke={C.paperWhite} strokeWidth={6} opacity={ramp(t, 2.05 + i * 0.45, 0.2)} /></>}
          </g>;
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const ARCHIVE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'archive-table/negative-develops': NegativeDevelops,
  'archive-table/line-lights-up': LineLightsUp,
  'archive-table/two-records': TwoRecords,
  'archive-table/table-index': TableIndex,
};
