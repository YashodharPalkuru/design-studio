// Word Flash signature scenes: red, black and paper only. Huge single words slam in for a few frames between bare
// geometric places (stairs, a corridor, a window wall) and a flat cel-drawn figure in three states: a black
// silhouette far away, flat colour at mid distance, a frame-filling fragment close up. Red means one thing: the main
// voice (its cards and its rail). Every flashed word is also held somewhere for reading time.
import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { W, H, back, clamp, fitTitle, rnd, useT, usePalette, type Palette, type SceneProps } from './shared.tsx';
import { WORD_FLASH } from './titles.tsx';
import { Person, POSES } from './silhouette.tsx';
import { SERIF, fit, glyphs, isIndic } from './type.ts';

const SKIN = '#ecc2a2', SKIN_S = '#cf9672', SHADE = '#d8d4cc', LIFT = '#26262a';

// ---------------------------------------------------------------- type

/** A display word set heavy: the serif thickened with its own colour, slammed slightly oversized with a two-frame jitter. */
const Word: React.FC<{ text: string; x: number; y: number; size: number; fill: string; u?: number; anchor?: 'start' | 'end'; vertical?: boolean; seed?: number }> = ({ text, x, y, size, fill, u = 1, anchor = 'start', seed = 0 }) => {
  const k = u < 1 ? 1.06 - 0.06 * clamp(u) : 1, j = u < 0.6 ? (rnd(seed + Math.floor(u * 10)) - 0.5) * 10 : 0;
  return <text x={x + j} y={y + j * 0.6} textAnchor={anchor} fontFamily={SERIF} fontWeight={700} fontSize={size * k} fill={fill} stroke={fill} strokeWidth={isIndic(text) ? 0 : size * 0.03} strokeLinejoin="miter" letterSpacing={isIndic(text) ? 0 : -size * 0.02}>{text}</text>;
};
/** The small translation or reading line: italic serif, about a quarter of the word, grey. */
const Small: React.FC<{ text: string; x: number; y: number; fill: string; size?: number; anchor?: 'start' | 'end' }> = ({ text, x, y, fill, size = 48, anchor = 'start' }) =>
  <text x={x} y={y} textAnchor={anchor} fontFamily={SERIF} fontStyle="italic" fontSize={size} fill={fill}>{text}</text>;

// ---------------------------------------------------------------- places (flat, hard-edged, no texture)

const Stairs: React.FC<{ p: Palette; inv?: boolean; flip?: boolean }> = ({ p, inv, flip }) => {
  const n = 9, sw = 150, sh = 104, pts = [[0, H]];
  for (let i = 0; i < n; i++) pts.push([i * sw, H - 60 - i * sh], [(i + 1) * sw, H - 60 - i * sh]);
  pts.push([n * sw, H]);
  return <g transform={flip ? `translate(${W} 0) scale(-1 1)` : undefined}><rect width={W} height={H} fill={inv ? p.ground : p.ground2} /><path d={`M ${pts.map((q) => q.join(' ')).join(' L ')} Z`} fill={inv ? p.ground2 : p.ground} /></g>;
};
const Corridor: React.FC<{ p: Palette; door?: boolean }> = ({ p, door = true }) => {
  const cx = 1180, cy = 470, dw = 170, dh = 330;
  return <g>
    <rect width={W} height={H} fill={SHADE} />
    <path d={`M 0 0 L ${cx - dw} ${cy - dh} L ${cx - dw} ${cy + dh} L 0 ${H} Z`} fill={p.ground2} />
    <path d={`M ${W} 0 L ${cx + dw} ${cy - dh} L ${cx + dw} ${cy + dh} L ${W} ${H} Z`} fill={LIFT} />
    <path d={`M 0 ${H} L ${cx - dw} ${cy + dh} L ${cx + dw} ${cy + dh} L ${W} ${H} Z`} fill={p.ground} />
    <rect x={cx - dw} y={cy - dh} width={dw * 2} height={dh * 2} fill={door ? p.ground2 : p.ground} />
    {[0.25, 0.5, 0.7].map((f, i) => { const x = f * (cx - dw), y0 = f * (cy - dh), y1 = H - f * (H - cy - dh); return <path key={i} d={`M ${x} ${y0} L ${x} ${y1}`} stroke={p.ground} strokeWidth={10} />; })}
  </g>;
};
const WindowWall: React.FC<{ p: Palette }> = ({ p }) => <g>
  <rect width={W} height={H} fill={p.ground2} />
  {Array.from({ length: 7 }, (_, i) => Array.from({ length: 5 }, (_, j) => { const x = 120 + i * 250 + j * 40, y = 80 + j * 190 - i * 30; return <rect key={`${i}-${j}`} x={x} y={y} width={150} height={120} fill={p.ground} />; }))}
  <path d={`M 0 ${H - 120} L ${W} ${H - 260} L ${W} ${H} L 0 ${H} Z`} fill={p.ground} />
</g>;

// ---------------------------------------------------------------- the figure

/** Head and shoulders in flat cel colour, thin even black lines. turn 0 = seen from behind, 1 = profile looking back
 *  over the left shoulder. Ghost heads (grey) trail a fast turn. `sil` draws it all black (the far state). */
/** The figure from drawn art: `images` = [back, three-quarter, profile] cel cut-outs on one canvas (same framing, chest
 *  cut at the bottom, transparent ground), so a turn steps through three real drawings. As a far silhouette the same
 *  drawings are flooded with the ground ink. Placed on the drawn bust's own frame: neck at (x, y), head top at -320. */
const ArtBust: React.FC<{ x: number; y: number; s: number; turn: number; p: Palette; sil?: boolean; ghosts?: number[]; life?: number; images: string[] }> = ({ x, y, s, turn, p, sil, ghosts = [], life, images }) => {
  const lt = life === undefined ? 0 : Math.floor(life * 12) / 12, breath = life === undefined ? 0 : Math.sin(lt * 2.2) * 5;
  const pick = (u: number) => images[u < 0.34 ? 0 : u < 0.67 ? 1 : 2], k = 1.02, size = 1024 * k;
  const art = (u: number) => <image href={pick(u)} x={-size / 2} y={-320 - 100 * k} width={size} height={size} filter={sil ? 'url(#wf-sil)' : undefined} />;
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <defs><filter id="wf-sil" colorInterpolationFilters="sRGB"><feFlood floodColor={p.ground} /><feComposite in2="SourceAlpha" operator="in" /></filter></defs>
    {ghosts.map((g, i) => <g key={i} transform={`translate(${-g * 40} ${-6 * g}) rotate(${-g * 14})`} opacity={0.4}>{art(g)}</g>)}
    <g transform={`translate(0 ${-breath})`}>{art(turn)}</g>
  </g>;
};

const Bust: React.FC<{ x: number; y: number; s: number; turn: number; p: Palette; sil?: boolean; ghosts?: number[]; life?: number; images?: string[] }> = ({ x, y, s, turn, p, sil, ghosts = [], life, images }) => {
  if (images && images.length >= 3) return <ArtBust x={x} y={y} s={s} turn={turn} p={p} sil={sil} ghosts={ghosts} life={life} images={images} />;
  // life: seconds, for breathing, hair in the wind and a blink, animated on twos like cel
  const lt = life === undefined ? 0 : Math.floor(life * 12) / 12, breath = life === undefined ? 0 : Math.sin(lt * 2.2) * 5;
  const sway = life === undefined ? 0 : Math.sin(lt * 3.1) * 2.2 + Math.sin(lt * 7.3) * 0.8, blink = life !== undefined && ((lt % 2.6) > 2.45);
  const ink = p.ground, line = { stroke: ink, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const skin = sil ? ink : SKIN, skinS = sil ? ink : SKIN_S;
  const back = (<g>
    <path d="M -128 -120 C -150 -260 -40 -320 20 -316 C 120 -310 160 -230 140 -120 C 130 -40 90 0 40 10 L -50 10 C -100 -10 -122 -60 -128 -120 Z" fill={ink} />
    <path d="M -132 -128 C -148 -136 -150 -96 -128 -86 Z" fill={skin} {...line} />
    <path d="M 142 -128 C 158 -136 160 -96 138 -86 Z" fill={skin} {...line} />
    {!sil && <path d="M -40 -270 Q 20 -292 80 -262" fill="none" stroke={LIFT} strokeWidth={14} strokeLinecap="round" />}
  </g>);
  const prof = (<g>
    <path d="M -64 -238 C -96 -226 -110 -196 -112 -172 L -150 -118 L -118 -104 C -126 -94 -124 -86 -114 -80 C -124 -72 -118 -62 -110 -60 C -110 -40 -100 -28 -76 -22 C -40 -14 -10 -8 20 -10 L 70 -30 L 70 -220 Z" fill={skin} {...(sil ? {} : line)} />
    {!sil && <><path d="M 70 -220 L 70 -30 L 22 -12 C 36 -50 30 -96 0 -126 C -14 -160 -2 -196 28 -224 Z" fill={skinS} />
      <path d="M 20 -60 C 0 -30 -40 -18 -70 -24 L -40 -14 C -10 -10 20 -30 30 -60 Z" fill={skinS} />
      <ellipse cx={-62} cy={-112} rx={24} ry={11} fill="#e9a184" opacity={0.55} />
      <path d="M -114 -74 Q -104 -66 -92 -70" fill="none" stroke={skinS} strokeWidth={6} strokeLinecap="round" />
      <path d="M -146 -122 L -128 -112" fill="none" stroke="#fff3e6" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      {blink ? <path d="M -112 -160 Q -90 -150 -66 -160" fill="none" {...line} strokeWidth={4} /> : <><path d="M -112 -158 Q -94 -150 -66 -160 Q -84 -176 -112 -158 Z" fill={p.ground2} {...line} strokeWidth={3} />
      <circle cx={-94} cy={-160} r={10} fill={ink} /><circle cx={-97} cy={-164} r={3} fill={p.ground2} /></>}
      <path d="M -118 -160 Q -92 -184 -60 -164 L -58 -170 Q -92 -192 -120 -166 Z" fill={ink} />
      <path d="M -126 -194 Q -98 -206 -62 -198 L -64 -190 Q -98 -196 -124 -186 Z" fill={ink} />
      <path d="M -112 -80 L -122 -72" {...line} strokeWidth={3} /></>}
    <g transform={`rotate(${sway} 60 -240)`}><path d="M -80 -236 C -96 -306 40 -344 112 -292 C 172 -240 164 -140 134 -66 C 120 -30 96 -6 60 14 L 70 -30 L 40 -10 L 46 -60 L 28 -150 L 0 -206 L -26 -170 L -30 -208 L -62 -176 L -66 -214 L -104 -188 Z" fill={ink} />
    {!sil && <path d="M -10 -296 Q 60 -310 110 -270" fill="none" stroke={LIFT} strokeWidth={12} strokeLinecap="round" />}
    {!sil && life !== undefined && [0, 1, 2].map((i) => { const bx = 128 + i * 8, by = -214 + i * 56, w = 22 - i * 4, tx = bx + 56 + sway * 9 - i * 6, ty = by + 18 + i * 6 + sway * 2;
      /* a lock lifting off the back of the hair: a tapered wedge rooted inside the hair mass */
      return <path key={i} d={`M ${bx - 30} ${by - w} Q ${bx + 20} ${by - w * 0.6} ${tx} ${ty} Q ${bx + 14} ${by + w * 0.5} ${bx - 30} ${by + w} Z`} fill={ink} />; })}</g>
    <path d="M 10 -156 C 44 -164 48 -104 12 -96 C 2 -110 2 -140 10 -156 Z" fill={skin} {...(sil ? {} : line)} />
    {!sil && <path d="M 18 -142 Q 30 -128 18 -112" fill="none" {...line} strokeWidth={3} />}
  </g>);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -50 -40 L -56 70 L 56 70 L 44 -40 Z" fill={skinS} {...(sil ? {} : line)} />
      <g transform={`translate(0 ${-breath})`}><path d="M -420 520 C -400 200 -250 110 -110 70 L -60 30 L 0 90 L 60 30 L 110 70 C 250 110 400 200 420 520 Z" fill={ink} /></g>
      {!sil && <g transform={`translate(0 ${-breath})`}>
        <path d="M -60 30 L 0 90 L 60 30" fill="none" stroke={LIFT} strokeWidth={10} />
        <path d="M -406 470 C -380 220 -250 128 -112 86" fill="none" stroke={p.accent} strokeWidth={9} strokeLinecap="round" opacity={0.9} />
        <path d="M -200 200 C -190 300 -170 380 -160 470" fill="none" stroke={LIFT} strokeWidth={8} strokeLinecap="round" />
        <path d="M 210 190 C 220 280 250 360 270 450" fill="none" stroke={LIFT} strokeWidth={8} strokeLinecap="round" />
        <path d="M -20 120 L -20 470" fill="none" stroke={LIFT} strokeWidth={6} strokeLinecap="round" />
      </g>}
      {ghosts.map((g, i) => <g key={i} transform={`translate(${-g * 40} ${-6 * g}) rotate(${-g * 14})`} opacity={1}><path d={g < 0.5 ? 'M -128 -120 C -150 -260 -40 -320 20 -316 C 120 -310 160 -230 140 -120 C 130 -40 90 0 40 10 L -50 10 C -100 -10 -122 -60 -128 -120 Z' : 'M -70 -238 C -90 -300 40 -340 110 -290 C 170 -240 160 -140 130 -70 L -110 -60 L -150 -118 Z'} fill={p.dim} /></g>)}
      {turn < 0.5 ? back : prof}
    </g>
  );
};

/** The close fragment from drawn art: the profile drawing pushed in until its eye fills the frame (the art's eye sits
 *  at about 33% across and 34% down, the convention for these cut-outs). */
const ArtEye: React.FC<{ src: string }> = ({ src }) => { const z = 5.2, size = 1024 * z;
  return <g><rect width={W} height={H} fill="#f2efe8" /><image href={src} x={W * 0.5 - 0.335 * size} y={H * 0.5 - 0.34 * size} width={size} height={size} /></g>; };

/** The close fragment: one eye filling the frame, flat cel. */
const Eye: React.FC<{ p: Palette; look?: number }> = ({ p, look = 0 }) => (
  <g>
    <rect width={W} height={H} fill={SKIN} />
    <path d="M 0 0 L 1920 0 L 1920 260 C 1500 200 900 160 0 330 Z" fill={p.ground} />
    <path d="M 220 520 C 600 300 1300 280 1700 470 C 1300 700 600 730 220 520 Z" fill={p.ground2} stroke={p.ground} strokeWidth={12} />
    <defs><clipPath id="wf-eye"><path d="M 220 520 C 600 300 1300 280 1700 470 C 1300 700 600 730 220 520 Z" /></clipPath></defs>
    <g clipPath="url(#wf-eye)"><circle cx={980 + look * 160} cy={500} r={230} fill={LIFT} /><circle cx={980 + look * 160} cy={500} r={120} fill={p.ground} /><circle cx={920 + look * 160} cy={430} r={40} fill={p.ground2} /></g>
    <path d="M 200 520 C 600 280 1300 250 1740 460 L 1760 430 C 1300 220 600 240 180 500 Z" fill={p.ground} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${1500 + i * 50} ${380 + i * 14} l ${60 + i * 10} -50`} stroke={p.ground} strokeWidth={14} strokeLinecap="round" />)}
    <path d="M 160 160 C 700 40 1300 60 1820 190 L 1820 230 C 1300 120 700 110 160 210 Z" fill={p.ground} />
    <path d="M 500 790 C 800 830 1200 820 1500 760" fill="none" stroke={SKIN_S} strokeWidth={14} strokeLinecap="round" />
  </g>
);

// ---------------------------------------------------------------- shots and cards

type Shot = { f: number; draw: React.ReactNode };
/** Cut between shots by frame counts (a beat grid); returns the shot that is on now and its age in seconds. */
const useCut = (shots: Shot[], t: number, fps: number) => {
  const fr = Math.max(0, Math.floor(t * fps)); let acc = 0;
  for (let i = 0; i < shots.length; i++) { if (fr < acc + shots[i].f) return { i, age: (fr - acc) / fps }; acc += shots[i].f; }
  return { i: shots.length - 1, age: (fr - acc) / fps + shots[shots.length - 1].f / fps };
};
/** A flash card: the main voice's word on its red, bleeding off one edge. */
const Card: React.FC<{ word: string; p: Palette; age: number; side?: 'left' | 'right'; seed?: number }> = ({ word, p, age, side = 'left', seed = 0 }) => {
  const size = Math.min(620, 2300 / Math.max(2, glyphs(word)));
  return <g><rect width={W} height={H} fill={p.accent} />
    <Word text={word} x={side === 'left' ? -40 : W + 40} anchor={side === 'left' ? 'start' : 'end'} y={H * 0.5 + size * 0.34} size={size} fill={p.ground} u={age / 0.08} seed={seed} /></g>;
};

// ---------------------------------------------------------------- scenes

/** Card, place, card, place: giant word cards of a few frames between short place shots on the beat, the shots
 *  shortening, then the whole line held on a red rail for reading time. */
const FlashSaw: React.FC<SceneProps> = ({ palette, at = 0, items = ['THEY', 'SAID', 'WAIT', 'WAIT.'], title = 'They said: wait.', sub, images }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette), { fps } = useVideoConfig();
  const places = [<Stairs key="s" p={p} />, <Corridor key="c" p={p} />, <WindowWall key="w" p={p} />, <Stairs key="s2" p={p} inv flip />];
  const far = (k: number) => <g key={`f${k}`}>{places[k % places.length]}<Person x={k % 2 ? 1180 : 640 + k * 60} y={k % 2 ? 800 : 980 - (k % 4) * 104} h={k % 2 ? 300 : 260} pose={k % 3 ? POSES.stand : POSES.walkA} fill={k % 4 === 3 ? p.ground2 : p.ground} front={k % 2 ? 0.8 : 0} flip={k > 1} /></g>;
  const lens = [9, 14, 7, 12, 6, 9, 4, 6, 3, 4];
  const shots: Shot[] = [];
  items.forEach((w, i) => { shots.push({ f: lens[(i * 2) % lens.length], draw: <Card word={w} p={p} age={0} side={i % 2 ? 'right' : 'left'} seed={i} /> }); shots.push({ f: lens[(i * 2 + 1) % lens.length], draw: far(i) }); });
  shots.push({ f: 600, draw: null });
  const { i, age } = useCut(shots, t, fps), last = i === shots.length - 1;
  const cur = shots[i];
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {!last && (i % 2 === 0 ? <Card word={items[i / 2]} p={p} age={age} side={(i / 2) % 2 ? 'right' : 'left'} seed={i} /> : cur.draw)}
        {last && <g>
          <Corridor p={p} />
          <Bust x={1180} y={640 + 12 * (1 - back(age / 0.15))} s={0.95} turn={1} p={p} life={t} images={images} />
          <rect x={0} y={760} width={W * clamp(age / 0.1)} height={240} fill={p.accent} />
          {age > 0.1 && <Word text={title} x={90} y={920} size={isIndic(title) ? fitTitle(title, 150, 1700, { family: SERIF, weight: 700 }, 0).size : fit(title, 150, 1700, 0.48)} fill={p.ground} u={(age - 0.1) / 0.08} />}
          {sub && age > 0.4 && <Small text={sub} x={96} y={980} fill={p.ground2} size={44} />}
        </g>}
      </svg>
    </AbsoluteFill>
  );
};

/** A full-height column at one edge in the speaker's colour holds the line while the picture beside it keeps cutting. */
const SpeakerRail: React.FC<SceneProps> = ({ palette, at = 0, items = ['NOBODY', 'TOLD', 'ME', 'THE', 'RULES.'], sub = 'Nobody told me the rules.', images }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette), { fps } = useVideoConfig();
  const RW = 600, in3 = clamp(t / 0.1);
  const pics: Shot[] = [
    { f: 22, draw: <g><Corridor p={p} /><Person x={1180} y={800} h={300} pose={POSES.stand} fill={p.ground} front={0.8} /></g> },
    { f: 18, draw: <g><rect width={W} height={H} fill={p.ground2} /><Bust x={1260} y={700} s={1.15} turn={1} p={p} life={t} images={images} /></g> },
    { f: 14, draw: <g><Stairs p={p} /><Person x={1060} y={644} h={240} pose={POSES.walkB} fill={p.ground2} /></g> },
    { f: 12, draw: images && images.length >= 3 ? <ArtEye src={images[2]} /> : <Eye p={p} look={-0.3} /> },
    { f: 20, draw: <g><WindowWall p={p} /><Person x={1300} y={1000} h={420} pose={POSES.stand} fill={p.ground} front={0.5} flip /></g> },
    { f: 600, draw: <g><rect width={W} height={H} fill={p.ground2} /><Bust x={1240} y={640} s={1.35} turn={1} p={p} life={t} images={images} /></g> },
  ];
  const { i } = useCut(pics, t, fps);
  const size = Math.min(150, ...items.map((w) => (RW - 110) / (glyphs(w) * (isIndic(w) ? 0.75 : 0.56))));
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <defs><clipPath id="wf-rail-pic"><rect x={RW} y={0} width={W - RW} height={H} /></clipPath></defs>
        <g clipPath="url(#wf-rail-pic)"><g transform={`translate(${RW / 2} 0)`}>{pics[i].draw}</g></g>
        <rect x={-RW + RW * in3} y={0} width={RW} height={H} fill={p.accent} />
        <rect x={RW * in3 - 14} y={0} width={14} height={H} fill={p.ground} />
        {items.map((w, k) => { const on = 0.15 + k * 0.28; return t < on ? null : <Word key={k} text={w} x={60} y={170 + k * size * 1.02} size={size} fill={p.ground} u={(t - on) / 0.08} seed={k} />; })}
        {t > 0.15 + items.length * 0.28 + 0.2 && <Small text={sub} x={60} y={1020} fill={p.ground2} size={42} />}
      </svg>
    </AbsoluteFill>
  );
};

/** A back-turned silhouette whips its head over the shoulder with ghost heads, settles, and cuts hard to colour with
 *  a red swap and the word. */
const HeadTurn: React.FC<SceneProps> = ({ palette, at = 0, title = 'YOU.', sub = 'It was always you.', values = [1.4, 2.3], images }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette), [whip, cut] = [values[0] ?? 1.4, values[1] ?? 2.3];
  const g = (t - whip) / 0.18, turn = t < whip ? 0 : clamp(g), step = t < 0.8 ? 0 : 1;
  const ghosts = g > 0 && g < 1.6 ? [0.25, 0.5, 0.75].filter((k) => k < g) : [];
  const colour = t >= cut, closer = t > cut + 1.3 ? 1 : 0;
  return (
    <AbsoluteFill style={{ background: p.ground }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        {!colour ? <g>
          <rect width={W} height={H} fill={p.ground} />
          <rect x={560} y={60} width={800} height={1020} fill={p.ground2} />
          <Bust x={980} y={720 - step * 30} s={1.25 + step * 0.15} turn={turn} p={p} sil ghosts={ghosts} life={t} images={images} />
        </g> : <g>
          <rect width={W} height={H} fill={t - cut < 0.1 ? p.ground : p.accent} />
          <rect x={0} y={0} width={760} height={H} fill={p.ground2} />
          {/* after the cut, the reverse angle: she faces her word instead of the frame edge */}
          <g transform={`translate(${2 * (closer ? 560 : 520)} 0) scale(-1 1)`}><Bust x={closer ? 560 : 520} y={closer ? 760 : 700} s={closer ? 1.75 : 1.4} turn={1} p={p} life={t - cut + 2.3} images={images} /></g>
          {t > cut + 0.25 && <Word text={title} x={W - 70} anchor="end" y={640} size={fit(title, 430, 1050, 0.55)} fill={p.ground} u={(t - cut - 0.25) / 0.08} seed={3} />}
          {t > cut + 0.7 && <Small text={sub} x={W - 76} y={810} anchor="end" fill={p.ground2} size={52} />}
        </g>}
      </svg>
    </AbsoluteFill>
  );
};

/** One enormous word standing on a red bar that cuts in, a vertical section number, a translation line and a small
 *  figure on the rail. */
const ChapterCard: React.FC<SceneProps> = ({ palette, at = 0, title = 'PROMISE', sub = 'chapter one: what we owe each other', label = '01' }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette);
  const bar = clamp((t - 0.35) / 0.1), size = isIndic(title) ? fitTitle(title, 250, 1320, { family: SERIF, weight: 700 }, 0).size : fit(title, 470, 1320, 0.6), walk = Math.floor(Math.max(0, t - 1.2) / 0.4), barY = 700;
  return (
    <AbsoluteFill style={{ background: p.ground2 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={0} width={210} height={H} fill={p.ground} />
        <text transform={`translate(160 ${H - 80}) rotate(-90)`} fontFamily={SERIF} fontWeight={700} fontSize={fitTitle(label, 170, H - 160, { family: SERIF, weight: 700 }, 0).size} fill={p.ground2} stroke={p.ground2} strokeWidth={5}>{label}</text>
        {/* a bare staircase climbs to the rail from the bottom right */}
        <path d={`M ${W} ${H} L ${W} ${barY + 120} ${Array.from({ length: 6 }, (_, i) => `L ${W - 90 - i * 90} ${barY + 120 + i * 60} L ${W - 90 - i * 90} ${barY + 180 + i * 60}`).join(' ')} L ${W - 630} ${H} Z`} fill={p.ground} />
        <rect x={210} y={barY} width={(W - 210) * bar} height={120} fill={p.accent} />
        {t > 0.1 && <Word text={title} x={270} y={barY - (isIndic(title) ? 120 : 26)} size={size} fill={p.ground} u={(t - 0.1) / 0.08} seed={7} />}
        {t > 0.8 && <Small text={sub} x={280} y={barY + 220} fill={p.dim} size={56} />}
        {t > 1.2 && <Person x={Math.min(1780, 1640 + walk * 35)} y={barY} h={300} pose={walk % 2 ? POSES.walkA : POSES.walkB} fill={p.ground} />}
      </svg>
    </AbsoluteFill>
  );
};

export const WORD_FLASH_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'word-flash/flash-saw': FlashSaw,
  'word-flash/speaker-rail': SpeakerRail,
  'word-flash/head-turn': HeadTurn,
  'word-flash/chapter-card': ChapterCard,
};
