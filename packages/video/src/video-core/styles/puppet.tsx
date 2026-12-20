// Shadow Puppet: leather puppet theatre on a lamp-lit cloth screen (the Andhra tholu bommalata tradition, drawn in our
// own hand). Puppets are cut from thin translucent hide dyed in strong colours, so the lamp behind the screen shines
// through them like stained glass; their edges are inked dark and every band of jewellery, crown and border is punched
// with holes that let pure light through. Bodies are jointed: arms swing on pins and are worked by thin rods whose
// shadows run down out of frame; legs stride on a hip pin. A puppet pressed to the cloth is sharp; pulled back towards
// the lamp it swells and blurs, which is how a giant enters. The lamp flickers, warm in the middle and falling to
// deep red at the edges; words sit on the dark proscenium band below the screen, never on the picture.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { type Look, type SceneProps, W, H, back, clamp, easeOut, inOut, lerp, ramp, useT, usePalette } from './shared.tsx';
import { ENGRAVED, HUMANIST, fit } from './type.ts';

export const SHADOW_PUPPET: Look = { id: 'shadow-puppet', title: 'Shadow Puppet', fonts: { display: ENGRAVED, text: HUMANIST, mono: HUMANIST },
  palette: { ground: '#2a0d07', ground2: '#4a1a0c', ink: '#fbe6bd', paper: '#ffd98a', accent: '#f0a93a', dim: '#c08a5c' }, feel: { ease: 'out', maxSpeed: 0.1 } };

const OUT = '#2b1206', HOLE = '#fff3cf';
const SCREEN_TOP = 64, SCREEN_BOT = 900;
type Pt = [number, number];

// ---------------------------------------------------------------- the screen and its lamp

/** Lamp brightness 0..1 with a living oil-lamp flicker. */
const lampAt = (t: number, on = 1) => clamp(on) * (0.9 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 13.1 + 1) + 0.025 * Math.sin(t * 2.1));
/** The cloth screen lit from behind, the dark proscenium around it, and the words band at the bottom. */
const Screen: React.FC<{ t: number; lamp: number; hot?: [number, number]; children?: React.ReactNode; band?: React.ReactNode; id: string }> = ({ t, lamp, hot = [0.5, 0.55], children, band, id }) => (
  <AbsoluteFill style={{ background: '#140603' }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <radialGradient id={`${id}-lamp`} cx={hot[0] + Math.sin(t * 1.7) * 0.006} cy={hot[1] + Math.sin(t * 2.3 + 1) * 0.008} r="0.75" gradientTransform={`translate(${hot[0]} ${hot[1]}) scale(1 1.5) translate(${-hot[0]} ${-hot[1]})`}>
          <stop offset="0" stopColor="#fff1c4" /><stop offset="0.28" stopColor="#ffd27a" /><stop offset="0.6" stopColor="#e88a2c" /><stop offset="0.85" stopColor="#9c3a12" /><stop offset="1" stopColor="#4a1506" />
        </radialGradient>
        <filter id={`${id}-cloth`}><feTurbulence type="fractalNoise" baseFrequency="0.9 0.02" numOctaves={2} seed={3} /><feColorMatrix type="saturate" values="0" /></filter>
        <clipPath id={`${id}-clip`}><rect x={0} y={SCREEN_TOP} width={W} height={SCREEN_BOT - SCREEN_TOP} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <rect x={0} y={SCREEN_TOP} width={W} height={SCREEN_BOT - SCREEN_TOP} fill={`url(#${id}-lamp)`} opacity={lamp} />
        <rect x={0} y={SCREEN_TOP} width={W} height={SCREEN_BOT - SCREEN_TOP} filter={`url(#${id}-cloth)`} opacity={0.16} style={{ mixBlendMode: 'multiply' }} />
        <g style={{ mixBlendMode: 'multiply' }}>{children}</g>
        {/* the cloth seam and a soft breath of the lamp moving */}
        <line x1={W * 0.5 + Math.sin(t * 0.3) * 2} y1={SCREEN_TOP} x2={W * 0.5} y2={SCREEN_BOT} stroke="#7a2e10" strokeWidth={2} opacity={0.08 * lamp} />
      </g>
      {/* proscenium: dark cloth band with a punched border pattern catching a little light */}
      <rect x={0} y={0} width={W} height={SCREEN_TOP} fill="#1c0804" />
      <rect x={0} y={SCREEN_BOT} width={W} height={H - SCREEN_BOT} fill="#1c0804" />
      {[SCREEN_TOP - 16, SCREEN_BOT + 16].map((y, k) => <g key={k} opacity={0.35 + 0.4 * lamp}>
        {Array.from({ length: 48 }, (_, i) => <path key={i} d={`M ${i * 40 + 4} ${y + (k ? -8 : 8)} L ${i * 40 + 20} ${y + (k ? 8 : -8)} L ${i * 40 + 36} ${y + (k ? -8 : 8)}`} fill="none" stroke="#c0732c" strokeWidth={3} />)}
      </g>)}
      {band}
    </svg>
  </AbsoluteFill>
);
/** Words on the band below the screen: a name in engraved caps and a line in a warm humanist face. */
const Band: React.FC<{ name?: string; line?: string; u: number; ink: string; accent: string; align?: 'start' | 'middle' | 'end'; x?: number }> = ({ name, line, u, ink, accent, align = 'middle', x = W / 2 }) => {
  if (u <= 0) return null;
  const o = easeOut(u), dy = (1 - o) * 10;
  const nameSize = fit(name ?? '', 64, 1500, 0.62), lineSize = fit(line ?? '', 50, 1600, 0.5);
  return (
    <g opacity={o} transform={`translate(0 ${dy})`}>
      {name && <text x={x} y={line ? 975 : 1000} textAnchor={align} fontFamily={ENGRAVED} fontWeight={700} fontSize={nameSize} fill={accent} letterSpacing={2}>{name}</text>}
      {line && <text x={x} y={name ? 1040 : 1005} textAnchor={align} fontFamily={HUMANIST} fontSize={lineSize} fill={ink}>{line}</text>}
    </g>
  );
};

// ---------------------------------------------------------------- puppets

/** Holes punched along a line every `gap` px. */
const holes = (pts: Pt[], gap = 16, r = 3.4, key = 'h') => {
  const out: React.ReactNode[] = [];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0);
    // each hole lets the lamp through, and the thin hide round it glows a little too
    for (let s = carry; s < L; s += gap) { const cx = x0 + ((x1 - x0) * s) / L, cy = y0 + ((y1 - y0) * s) / L; out.push(<circle key={`${key}${i}-${s.toFixed(0)}g`} cx={cx} cy={cy} r={r * 2.6} fill={HOLE} opacity={0.22} />, <circle key={`${key}${i}-${s.toFixed(0)}`} cx={cx} cy={cy} r={r * 1.25} fill={HOLE} />); }
    carry = (carry - L) % gap; if (carry < 0) carry += gap;
  }
  return out;
};
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 16): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const d = (pts: Pt[], close = true) => pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + (close ? ' Z' : '');

/**
 * The hide itself: dyed leather is never an even colour. A slow mottle darkens the dye in patches, a fine grain runs
 * along the skin, the cut edge throws a soft shadow on the cloth (wider the further the puppet is from it), and a puppet
 * pulled back to the lamp goes soft.
 */
const Hide: React.FC<{ id: string; blur: number; gap: number; mottle?: number }> = ({ id, blur, gap, mottle = 1 }) => (
  <filter id={id} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves={3} seed={11} result="n" />
    <feColorMatrix in="n" type="matrix" values={`0 0 0 0 0.24  0 0 0 0 0.09  0 0 0 0 0.03  ${1.5 * mottle} 0 0 0 ${-0.64 * mottle - (1 - mottle) * 0.5}`} result="mott" />
    <feTurbulence type="fractalNoise" baseFrequency="0.9 0.06" numOctaves={1} seed={4} result="g" />
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.07  0 0 0 0 0.02  0 0 0.8 0 -0.34" result="grain" />
    <feMerge result="marks"><feMergeNode in="mott" /><feMergeNode in="grain" /></feMerge>
    <feComposite in="marks" in2="SourceGraphic" operator="atop" result="dyed" />
    <feGaussianBlur in="SourceAlpha" stdDeviation={3 + gap * 0.5} result="sb" />
    <feOffset in="sb" dx={gap} dy={gap * 0.8} result="so" />
    <feColorMatrix in="so" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.1  0 0 0 0 0.02  0 0 0 0.42 0" result="shadow" />
    <feMerge result="all"><feMergeNode in="shadow" /><feMergeNode in="dyed" /></feMerge>
    <feGaussianBlur in="all" stdDeviation={Math.max(0, blur)} />
  </filter>
);
/** A flower of punched holes: a centre, a ring of petals and an outer ring, the motif cut into chests, hems and shields. */
const rosette = (cx: number, cy: number, r: number, key: string) => (
  <g key={key}>
    <circle cx={cx} cy={cy} r={r * 0.22} fill={HOLE} />
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <ellipse key={i} cx={cx + Math.cos(a) * r * 0.55} cy={cy + Math.sin(a) * r * 0.55} rx={r * 0.2} ry={r * 0.09} transform={`rotate(${(a * 180) / Math.PI} ${cx + Math.cos(a) * r * 0.55} ${cy + Math.sin(a) * r * 0.55})`} fill={HOLE} />; })}
    {holes(arc(cx, cy, r, r, 0, Math.PI * 2, 24), (Math.PI * 2 * r) / 14, r * 0.07, `${key}o`)}
  </g>
);

type Kind = 'hero' | 'giant' | 'sage';
const DYES: Record<Kind, { skin: string; cloth: string; cloth2: string; crown: string }> = {
  hero: { skin: '#3a9c86', cloth: '#f1b52e', cloth2: '#c8331f', crown: '#eaa52b' },
  giant: { skin: '#9c2430', cloth: '#3f8c3a', cloth2: '#e0a12e', crown: '#d9922a' },
  sage: { skin: '#c98a4a', cloth: '#e9d9a8', cloth2: '#c8331f', crown: '#7a4a2a' },
};
export type Pose = { arm?: number; elbow?: number; back?: number; backElbow?: number; step?: number; lean?: number; prop?: 'bow' | 'mace' | 'none' };
/**
 * One jointed leather puppet standing on (x, y), `face` 1 to the right or -1 to the left, about 680 px tall at s = 1.
 * `depth` 0 is pressed to the cloth (sharp, full colour); towards 1 it is pulled back to the lamp: bigger, softer, greyer.
 */
const Puppet: React.FC<{ id: string; kind?: Kind; x: number; y: number; s?: number; face?: 1 | -1; depth?: number; pose?: Pose; rods?: boolean }> = ({ id, kind = 'hero', x, y, s = 1, face = 1, depth = 0, pose = {}, rods = true }) => {
  const c = DYES[kind], { arm = 0.25, elbow = 0.5, back: bk = -0.15, backElbow = 0.6, step = 0, lean = 0, prop = kind === 'hero' ? 'bow' : kind === 'giant' ? 'mace' : 'none' } = pose;
  const k = 1 + depth * 0.9, blur = depth * 16, fade = 1 - depth * 0.3;
  const leg = (a: number, key: string, shade: string) => {
    // thigh on the hip pin, shin on a knee pin: the shin folds back as the leg swings behind, so a walk reads as a walk
    const knee = (Math.max(0, -a) * 1.5 + 0.04) * 180 / Math.PI;
    return (
      <g key={key} transform={`translate(0 -262) rotate(${(a * 180) / Math.PI})`}>
        <path d={d([[-24, -6], [24, -6], [21, 126], [-20, 126]])} fill={shade} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
        {holes([[0, 22], [0, 110]], 22, 3, `${key}h`)}
        <g transform={`translate(0 120) rotate(${knee})`}>
          <path d={d([[-20, -4], [21, -4], [18, 112], [52, 126], [50, 142], [-20, 142], [-16, 112]])} fill={shade} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
          {holes([[0, 14], [0, 76]], 20, 3, `${key}s`)}
          <rect x={-20} y={86} width={40} height={16} fill={c.crown} stroke={OUT} strokeWidth={3} />{holes([[-14, 94], [16, 94]], 10, 2.6, `${key}a`)}
          <circle cx={0} cy={0} r={6} fill={OUT} />
        </g>
        <path d="M -20 0 L 20 0 L 18 40 L -18 40 Z" fill={c.cloth} stroke={OUT} strokeWidth={4} />
      </g>
    );
  };
  const armPiece = (a: number, el: number, key: string, shade: string, hold: boolean) => {
    const ua = (a * 180) / Math.PI, fa = (el * 180) / Math.PI;
    return (
      <g key={key} transform={`translate(${key === 'front' ? 34 : -20} -452) rotate(${-ua})`}>
        <path d={d([[-16, -6], [16, -6], [13, 118], [-13, 118]])} fill={shade} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
        <rect x={-17} y={22} width={34} height={14} fill={c.crown} stroke={OUT} strokeWidth={3} />{holes([[-10, 29], [10, 29]], 7, 2.4, `${key}u`)}
        <g transform={`translate(0 116) rotate(${-fa})`}>
          <path d={d([[-13, -4], [13, -4], [11, 108], [24, 118], [16, 136], [-10, 132], [-12, 112]])} fill={shade} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
          {holes([[-9, 92], [9, 92]], 6, 2.2, `${key}b`)}
          <circle cx={0} cy={0} r={6} fill={OUT} />
          {hold && prop === 'bow' && <g transform="translate(6 124)"><path d="M -10 -170 Q 70 0 -10 170" fill="none" stroke={OUT} strokeWidth={10} /><path d="M -10 -170 Q 70 0 -10 170" fill="none" stroke={c.cloth2} strokeWidth={5} /><line x1={-10} y1={-170} x2={-10} y2={170} stroke={OUT} strokeWidth={2} /></g>}
          {hold && prop === 'mace' && <g transform="translate(6 124) rotate(-70)"><rect x={-6} y={-10} width={12} height={170} fill={OUT} /><ellipse cx={0} cy={180} rx={34} ry={44} fill={c.crown} stroke={OUT} strokeWidth={6} />{holes(arc(0, 180, 22, 30, 0, Math.PI * 2, 12), 14, 3, 'mc')}</g>}
          {rods && <line x1={6} y1={128} x2={6} y2={1400} stroke={OUT} strokeWidth={3} opacity={0.55} transform={`rotate(${ua + fa} 6 128)`} />}
        </g>
        <circle cx={0} cy={0} r={6} fill={OUT} />
      </g>
    );
  };
  const giant = kind === 'giant';
  return (
    <g transform={`translate(${x} ${y}) scale(${face * s * k} ${s * k}) rotate(${lean * 8})`} opacity={fade} filter={`url(#${id}-hide)`}>
      <defs><Hide id={`${id}-hide`} blur={blur / (s * k)} gap={2 + depth * 26} /></defs>
      {/* back limbs in a deeper dye */}
      {armPiece(bk, backElbow, 'back', giant ? '#6e1620' : '#2c7a68', false)}
      {leg(-step * 0.35, 'lb', giant ? '#6e1620' : '#2c7a68')}
      {leg(step * 0.35, 'lf', c.skin)}
      {/* halo behind the head */}
      {!giant && <g>
        <path d={d(Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 112 : 134; return [Math.cos(a) * r, -600 + Math.sin(a) * r] as Pt; }))} fill={c.crown} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d={d(arc(0, -600, 92, 92, 0, Math.PI * 2, 40))} fill={c.cloth2} stroke={OUT} strokeWidth={3} />
        {holes(arc(0, -600, 112, 112, 0, Math.PI * 2, 40), 14, 3.4, 'halo')}{holes(arc(0, -600, 76, 76, 0, Math.PI * 2, 40), 16, 3, 'halo2')}
      </g>}
      {/* dhoti, torso, belt */}
      <path d={d([[-76, -340], [74, -340], [104, -196], [60, -206], [20, -184], [-30, -204], [-92, -190]])} fill={c.cloth} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -40 -330 L -58 -200 M 0 -330 L 4 -190 M 40 -330 L 70 -204" stroke={OUT} strokeWidth={3} opacity={0.7} />
      {Array.from({ length: 9 }, (_, i) => { const x0 = -84 + i * 20, y0 = -216 + Math.sin(i) * 4; return <path key={`tri${i}`} d={`M ${x0} ${y0} L ${x0 + 10} ${y0 - 22} L ${x0 + 20} ${y0} Z`} fill={c.cloth2} stroke={OUT} strokeWidth={2} />; })}
      {holes([[-88, -206], [-30, -214], [20, -196], [60, -218], [100, -210]], 14, 3, 'hem')}
      {holes([[-60, -300], [70, -300]], 13, 2.6, 'band')}
      {[-276, -252].map((yy, r) => <g key={`lat${r}`}>{holes([[-64 + r * 11, yy], [66, yy]], 22, 4.2, `lat${r}`)}</g>)}
      {holes([[-46, -326], [-62, -232]], 12, 2.4, 'pl1')}{holes([[44, -326], [66, -236]], 12, 2.4, 'pl2')}
      <path d={d([[-20, -340], [0, -340], [-14, -230], [-34, -226]])} fill={c.cloth2} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      <path d={d([[4, -340], [24, -340], [30, -250], [10, -244]])} fill={c.crown} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      <path d={d([[-74, -482], [70, -482], [52, -400], [58, -338], [-60, -338], [-54, -400]])} fill={c.skin} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
      <path d="M -50 -404 Q 0 -388 48 -404" fill="none" stroke={OUT} strokeWidth={3} opacity={0.6} />
      {rosette(-14, -398, 26, 'chest')}{holes([[-60, -470], [-56, -352]], 14, 2.6, 'ribL')}
      <path d={d([[-6, -400], [6, -400], [10, -378], [0, -366], [-10, -378]])} fill={c.cloth2} stroke={OUT} strokeWidth={3} />
      <path d={d([[-74, -360], [74, -360], [76, -330], [-76, -330]])} fill={c.cloth2} stroke={OUT} strokeWidth={4} />
      {holes([[-70, -345], [72, -345]], 12, 3, 'belt')}
      <path d="M -52 -470 Q 0 -400 52 -470" fill="none" stroke={c.crown} strokeWidth={14} /><path d="M -52 -470 Q 0 -400 52 -470" fill="none" stroke={OUT} strokeWidth={3} />
      {holes([[-46, -462], [-24, -432], [0, -424], [24, -432], [46, -462]], 12, 3, 'neck')}
      <path d="M -40 -448 Q 0 -360 40 -448" fill="none" stroke={c.crown} strokeWidth={8} opacity={0.9} />
      {/* head in profile, a big almond eye seen from the front, as the craft draws it */}
      <path d={giant
        ? 'M -40 -478 L -50 -548 Q -46 -592 -6 -598 L 36 -592 L 46 -566 L 68 -544 L 46 -536 L 56 -520 L 40 -506 L 50 -492 L 26 -478 Z'
        : 'M -38 -478 L -42 -548 Q -40 -586 -8 -590 L 30 -584 L 38 -560 L 54 -540 L 38 -532 L 44 -518 L 34 -508 L 40 -496 L 22 -480 Z'} fill={c.skin} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
      <path d="M 2 -556 Q 18 -572 36 -556 Q 18 -544 2 -556 Z" fill={HOLE} stroke={OUT} strokeWidth={3} /><circle cx={20} cy={-556} r={5} fill={OUT} />
      <path d="M 0 -572 Q 18 -584 38 -570" fill="none" stroke={OUT} strokeWidth={4} />
      {giant && <><path d="M 30 -514 Q 70 -500 80 -530 Q 66 -512 40 -520" fill={OUT} /><path d="M 40 -500 L 46 -484 L 52 -500 Z" fill={HOLE} stroke={OUT} strokeWidth={2} /></>}
      <path d="M -36 -540 Q -54 -520 -44 -500" fill="none" stroke={c.crown} strokeWidth={8} /><circle cx={-42} cy={-500} r={9} fill={c.crown} stroke={OUT} strokeWidth={3} />
      {/* crown: a tall cone for heroes and sages, a spiked crown for a giant */}
      {giant
        ? <path d={d([[-60, -590], [44, -590], [62, -650], [40, -630], [30, -700], [12, -640], [0, -730], [-12, -640], [-32, -700], [-40, -630], [-66, -660]])} fill={c.crown} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
        : kind === 'sage'
          ? <path d={d([[-44, -584], [32, -584], [20, -640], [-4, -676], [-30, -640]])} fill={c.crown} stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
          : <><path d={d([[-30, -600], [-96, -640], [-118, -704], [-80, -680], [-60, -720], [-40, -640]])} fill={c.cloth2} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />{holes([[-50, -630], [-96, -680]], 12, 2.8, 'wing')}<path d={d([[-46, -584], [36, -584], [26, -650], [8, -770], [-8, -770], [-30, -650]])} fill={c.crown} stroke={OUT} strokeWidth={6} strokeLinejoin="round" /></>}
      {kind === 'hero' && <><circle cx={0} cy={-782} r={14} fill={c.cloth2} stroke={OUT} strokeWidth={4} />{holes([[-36, -606], [26, -606]], 10, 3, 'c1')}{holes([[-28, -650], [24, -650]], 10, 3, 'c2')}{holes([[-16, -700], [14, -700]], 9, 2.8, 'c3')}{holes([[0, -620], [0, -750]], 16, 3, 'c4')}</>}
      {giant && <>{holes([[-54, -608], [42, -608]], 11, 3.2, 'g1')}{holes([[-20, -630], [-4, -700], [10, -640]], 14, 3, 'g2')}</>}
      {/* front arm over the body */}
      {armPiece(arm, elbow, 'front', c.skin, true)}
      <circle cx={0} cy={-262} r={7} fill={OUT} />
      {/* the main rod up the spine */}
      {rods && <line x1={0} y1={-500} x2={0} y2={1200} stroke={OUT} strokeWidth={6} opacity={0.45} />}
    </g>
  );
};

/**
 * A painted leather puppet from a picture (`images` on the scenes: hero, ally, foe), cut out on a clear ground with its
 * rod. It gets the same hide, cloth shadow and lamp blur as the drawn puppets; being one piece, it acts with the whole
 * body as puppeteers do: it dips, rocks, leans in and bounces along. `native` is the way the picture faces (0 front on).
 */
const PicturePuppet: React.FC<{ id: string; src: string; x: number; y: number; h: number; face?: 1 | -1; native?: -1 | 0 | 1; depth?: number; lean?: number; stride?: number }> = ({ id, src, x, y, h, face = 1, native = 1, depth = 0, lean = 0, stride = 0 }) => {
  const k = 1 + depth * 0.9, flip = native !== 0 && native !== face ? -1 : 1;
  const img = <image href={src} x={-h / 2} y={-h * 0.94} width={h} height={h} preserveAspectRatio="xMidYMax meet" />;
  // `stride` (-1..1): the legs, below the waist rod, swing on their joint as a puppeteer kicks them along
  const hip = h * 0.42, legs = stride ? <>
    <defs><clipPath id={`${id}-up`}><rect x={-h} y={-h * 1.1} width={h * 2} height={h * 1.1 - hip + 8} /></clipPath><clipPath id={`${id}-dn`}><rect x={-h} y={-hip} width={h * 2} height={hip + 40} /></clipPath></defs>
    <g clipPath={`url(#${id}-dn)`}><g transform={`translate(0 ${-hip}) skewX(${stride * 14}) translate(0 ${hip})`}>{img}</g></g>
    <g clipPath={`url(#${id}-up)`}>{img}</g></> : img;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean * 8 * face}) scale(${flip * k} ${k})`} opacity={1 - depth * 0.3} filter={`url(#${id}-hide)`}>
      <defs><Hide id={`${id}-hide`} blur={(depth * 16) / k} gap={2 + depth * 26} mottle={0} /></defs>
      {legs}
    </g>
  );
};
/** Which way each picture in `images` faces: the hero and ally in profile facing right, the foe front on. */
const NATIVE: Array<-1 | 0 | 1> = [1, 1, 0];

// ---------------------------------------------------------------- scenery pieces (also punched leather)

const Tree: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -26 0 L -16 -200 Q -50 -250 -110 -290 L -100 -304 Q -40 -270 -6 -236 L -4 -330 L 10 -330 L 10 -240 Q 50 -290 112 -320 L 120 -306 Q 60 -270 18 -204 L 26 0 Z" fill="#7a4a22" stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
    {holes([[0, -20], [0, -190]], 20, 3.4, 'trunk')}
    {[[-110, -330, 90], [110, -340, 96], [0, -420, 120], [-40, -320, 80], [50, -300, 80]].map(([cx, cy, r], i) => <g key={i}>
      <path d={d(arc(cx, cy, r, r * 0.8, 0, Math.PI * 2, 24))} fill={i % 2 ? '#4a9a3c' : '#3c8a34'} stroke={OUT} strokeWidth={6} />
      {holes(arc(cx, cy, r * 0.62, r * 0.48, 0, Math.PI * 2, 18), 15, 3.6, `t${i}a`)}{holes(arc(cx, cy, r * 0.3, r * 0.24, 0, Math.PI * 2, 10), 13, 3, `t${i}b`)}
    </g>)}
  </g>
);
const Shrine: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={d([[-150, 0], [150, 0], [150, -40], [-150, -40]])} fill="#c06a2a" stroke={OUT} strokeWidth={6} />
    <path d={d([[-110, -40], [110, -40], [110, -200], [-110, -200]])} fill="#e9b04a" stroke={OUT} strokeWidth={6} />
    <path d={d([[-40, -40], [40, -40], [40, -130], [0, -165], [-40, -130]])} fill="#3a1a0a" stroke={OUT} strokeWidth={6} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={d([[-100 + i * 18, -200 - i * 46], [100 - i * 18, -200 - i * 46], [92 - i * 18, -246 - i * 46], [-92 + i * 18, -246 - i * 46]])} fill={i % 2 ? '#c8331f' : '#e9b04a'} stroke={OUT} strokeWidth={6} />)}
    <path d="M -24 -384 Q 0 -440 24 -384 Z" fill="#eaa52b" stroke={OUT} strokeWidth={6} />
    {[0, 1, 2, 3].map((i) => <g key={i}>{holes([[-86 + i * 18, -222 - i * 46], [86 - i * 18, -222 - i * 46]], 14, 3.2, `s${i}`)}</g>)}
    {holes([[-96, -180], [96, -180]], 16, 3.4, 'sb')}{holes([[-140, -20], [140, -20]], 18, 3.4, 'sc')}
  </g>
);
const River: React.FC<{ x: number; y: number; t: number; w?: number }> = ({ x, y, t, w = 520 }) => {
  const wave = (yy: number, ph: number) => Array.from({ length: 27 }, (_, i) => [x - w / 2 + (i * w) / 26, yy + Math.sin(i * 0.9 + t * 3 + ph) * 12] as Pt);
  const fishX = x - w / 2 + ((t * 120) % w);
  return (
    <g>
      <path d={d([...wave(y - 60, 0), [x + w / 2, y], [x - w / 2, y]])} fill="#3d7fb0" stroke={OUT} strokeWidth={6} />
      {holes(wave(y - 30, 1), 18, 3.4, 'rw')}
      <g transform={`translate(${fishX} ${y - 70 - Math.abs(Math.sin(t * 3)) * 50}) rotate(${Math.cos(t * 3) * -25})`}>
        <path d="M 40 0 Q 0 -26 -30 0 Q 0 26 40 0 Z M -30 0 L -54 -16 L -50 0 L -54 16 Z" fill="#f1b52e" stroke={OUT} strokeWidth={4} />{holes([[-10, 0], [26, 0]], 9, 2.6, 'f')}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scenes

/** Lamp up: the lamp catches, the screen warms, and a puppet comes from the lamp's blur to press sharp on the cloth and bless. */
const LampUp: React.FC<SceneProps> = ({ palette, at = 0, title = 'The prince sets out', sub, cast, images }) => {
  const p = usePalette(SHADOW_PUPPET, palette), t = useT(at);
  const on = ramp(t, 0.1, 1.1, inOut), lamp = lampAt(t, on) * (t < 0.6 ? 0.6 + 0.4 * Math.abs(Math.sin(t * 23)) : 1);
  const press = ramp(t, 1.0, 1.5, inOut), depth = 1 - press, bless = ramp(t, 2.7, 0.5, back);
  const bob = Math.sin(t * 2.2) * 4 * press;
  return (
    <Screen id="pl" t={t} lamp={lamp} band={<Band name={title} line={sub} u={ramp(t, 3.1, 0.7)} ink={p.ink} accent={p.accent} />}>
      {images?.[0]
        ? <PicturePuppet id="pl-h" src={images[0]} x={lerp(1180, W / 2 + 40, press)} y={880 + bob - bless * 14} h={800} face={-1} native={NATIVE[0]} depth={depth} lean={bless * 0.35 + Math.sin(t * 1.3) * 0.04} />
        : <Puppet id="pl-h" kind={cast === 'everyday' ? 'sage' : 'hero'} x={lerp(1180, W / 2 + 40, press)} y={860 + bob} s={0.95} face={-1} depth={depth}
        pose={{ prop: 'none', arm: lerp(0.2, 1.75, bless), elbow: lerp(0.5, 0.9, bless), back: -0.12 + Math.sin(t * 1.3) * 0.05, step: Math.sin(t * 1.4) * 0.12 * (1 - press) }} />}
    </Screen>
  );
};

/** Two face each other: a hero and a giant trade lines; whoever speaks leans in and works their arm. */
const TwoFace: React.FC<SceneProps> = ({ palette, at = 0, items = ['The prince|Give back what you took.', 'The giant|Never. It is mine now.', 'The prince|Then we fight at dawn.'], images }) => {
  const p = usePalette(SHADOW_PUPPET, palette), t = useT(at), lamp = lampAt(t);
  const lines = items.slice(0, 4).map((s) => { const [n, l] = s.split('|'); return { n, l: l ?? '' }; });
  const per = 5.4 / Math.max(1, lines.length), cur = Math.min(lines.length - 1, Math.floor(Math.max(0, t - 0.3) / per)), local = t - 0.3 - cur * per;
  const speak = (who: number) => (cur === who % 2 ? Math.max(0, Math.sin(local * 9)) * Math.exp(-local * 0.4) : 0) * (t > 0.3 ? 1 : 0);
  const lean = (who: number) => (cur % 2 === who ? ramp(local, 0, 0.35, easeOut) : 1 - ramp(local, 0, 0.35, easeOut)) * (t > 0.3 ? 1 : 0);
  const L = cur % 2 === 0 ? lean(0) : 1 - lean(1), R = cur % 2 === 1 ? lean(1) : 1 - lean(0);
  const line = lines[cur];
  return (
    <Screen id="pt" t={t} lamp={lamp} hot={[0.5, 0.5]} band={<Band name={line?.n} line={line?.l} u={ramp(local, 0.05, 0.4)} ink={p.ink} accent={p.accent} align={cur % 2 ? 'end' : 'start'} x={cur % 2 ? W - 140 : 140} />}>
      {images?.[0] ? <PicturePuppet id="pt-a" src={images[0]} x={560 + L * 40} y={890 + Math.sin(t * 2) * 3 - speak(0) * 16} h={760} face={1} native={NATIVE[0]} lean={L * 0.25 + speak(0) * 0.08} />
        : <Puppet id="pt-a" kind="hero" x={560 + L * 40} y={865 + Math.sin(t * 2) * 3} s={0.9} face={1} pose={{ arm: 0.5 + speak(0) * 0.9, elbow: 0.6 + speak(0) * 0.6, lean: L * 0.25, back: -0.1 }} />}
      {images?.[2] ? <PicturePuppet id="pt-b" src={images[2]} x={1360 - R * 40} y={890 + Math.sin(t * 2 + 1) * 3 - speak(1) * 16} h={800} face={-1} native={NATIVE[2]} lean={R * 0.25 + speak(1) * 0.08} />
        : <Puppet id="pt-b" kind="giant" x={1360 - R * 40} y={865 + Math.sin(t * 2 + 1) * 3} s={0.98} face={-1} pose={{ arm: 0.7 + speak(1) * 0.8, elbow: 0.5 + speak(1) * 0.7, lean: R * 0.25, back: -0.2 }} />}
    </Screen>
  );
};

/** Shadow grows: a giant rises huge and soft from the lamp, then slams onto the cloth sharp and towering; the hero recoils. */
const ShadowGrow: React.FC<SceneProps> = ({ palette, at = 0, title = 'Then the giant woke', sub, images }) => {
  const p = usePalette(SHADOW_PUPPET, palette), t = useT(at);
  const rise = ramp(t, 0.4, 1.8, inOut), slam = ramp(t, 2.6, 0.35, easeOut), depth = 1 - slam;
  const shake = t > 2.95 && t < 3.4 ? Math.sin(t * 90) * 6 * (3.4 - t) : 0;
  const lamp = lampAt(t) * (1 - 0.25 * rise * (1 - slam)) + (t > 2.95 && t < 3.2 ? 0.08 : 0);
  const recoil = ramp(t, 2.9, 0.4, back);
  return (
    <Screen id="pg" t={t} lamp={lamp} hot={[0.4, 0.55]} band={<Band name={title} line={sub} u={ramp(t, 3.3, 0.6)} ink={p.ink} accent={p.accent} />}>
      <g transform={`translate(${shake} 0)`}>
        {images?.[0] ? <PicturePuppet id="pg-h" src={images[0]} x={430 - recoil * 60} y={890} h={520} face={1} native={NATIVE[0]} lean={-recoil * 0.4} />
          : <Puppet id="pg-h" kind="hero" x={430 - recoil * 60} y={870} s={0.62} face={1} pose={{ arm: 0.4 + recoil * 1.0, elbow: 0.6, lean: -recoil * 0.4, back: -0.2 }} />}
        {images?.[2] ? <PicturePuppet id="pg-g" src={images[2]} x={lerp(1500, 1250, slam)} y={lerp(1600, 960, rise) + Math.sin(t * 1.6) * 6} h={lerp(900, 980, slam)} face={-1} native={NATIVE[2]} depth={depth} lean={-slam * 0.1} />
          : <Puppet id="pg-g" kind="giant" x={lerp(1500, 1250, slam)} y={lerp(1500, 900, rise) + Math.sin(t * 1.6) * 6} s={lerp(1.05, 1.18, slam)} face={-1} depth={depth}
          pose={{ arm: lerp(0.2, 1.4, slam), elbow: lerp(0.4, 1.1, slam), back: 0.3 }} />}
      </g>
    </Screen>
  );
};

/** The long road: a puppet walks on the spot while the places of the story slide past on the cloth, each named. */
const LongRoad: React.FC<SceneProps> = ({ palette, at = 0, items = ['Into the forest', 'Across the river', 'To the temple'], cast, images }) => {
  const p = usePalette(SHADOW_PUPPET, palette), t = useT(at), lamp = lampAt(t);
  const speed = 330, scroll = t * speed, stops = items.slice(0, 3);
  const pieceX = (i: number) => 1500 + i * 760 - scroll;
  const cur = Math.max(0, Math.min(stops.length - 1, Math.floor((scroll - 400) / 760 + 0.5)));
  const local = (scroll - 400 - cur * 760) / speed + 1.15;
  const stepPh = t * 5.2;
  return (
    <Screen id="pr" t={t} lamp={lamp} hot={[0.42, 0.55]} band={<Band name={stops[cur]} u={ramp(local, 0, 0.4) * (1 - ramp(local, 2.1, 0.3))} ink={p.ink} accent={p.accent} />}>
      <defs><Hide id="pr-scen" blur={0} gap={3} /></defs>
      <g filter="url(#pr-scen)">{stops.map((_, i) => {
        const x = pieceX(i);
        if (x < -700 || x > W + 700) return null;
        const kind = i % 3;
        if (kind === 0 && images?.[3]) return null;
        if (kind === 2 && images?.[4]) return null;
        return <g key={i}>{kind === 0 ? <Tree x={x} y={880} s={1.15} /> : kind === 1 ? <River x={x} y={900} t={t} w={640} /> : <Shrine x={x} y={890} s={1.2} />}</g>;
      })}</g>
      {/* scenery from pictures (`images` 3 = a tree, 4 = a temple): punched leather on sticks, swaying a hair */}
      {stops.map((_, i) => { const x = pieceX(i), kind = i % 3, src = kind === 0 ? images?.[3] : kind === 2 ? images?.[4] : undefined;
        return src && x > -700 && x < W + 700 ? <PicturePuppet key={`sc${i}`} id={`pr-sc${i}`} src={src} x={x} y={kind === 0 ? 940 : 920} h={kind === 0 ? 820 : 700} native={0} lean={Math.sin(t * 1.3 + i) * 0.08} /> : null; })}
      {images?.[1] ? <PicturePuppet id="pr-h" src={images[1]} x={620} y={860 - Math.abs(Math.sin(stepPh * 0.5)) * 70} h={640} face={1} native={NATIVE[1]} lean={0.15 + Math.cos(stepPh * 0.5) * 0.12} stride={Math.cos(stepPh * 0.5)} />
        : <Puppet id="pr-h" kind={cast === 'everyday' ? 'sage' : 'hero'} x={620} y={868 - Math.abs(Math.sin(stepPh)) * 10} s={0.82} face={1}
        pose={{ step: Math.sin(stepPh), arm: 0.25 + Math.sin(stepPh) * 0.25, elbow: 0.5, back: -0.25 - Math.sin(stepPh) * 0.2, lean: 0.1 }} />}
    </Screen>
  );
};

export const PUPPET_LOOKS = [SHADOW_PUPPET];
export const PUPPET_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'shadow-puppet/lamp-up': LampUp,
  'shadow-puppet/two-face': TwoFace,
  'shadow-puppet/shadow-grow': ShadowGrow,
  'shadow-puppet/long-road': LongRoad,
};
