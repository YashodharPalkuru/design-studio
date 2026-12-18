// The presenter: a full figure with 12 poses, 6 expressions, 5 outfits, swappable looks (hair, glasses, beard), blink and
// lip flap from the voice. Promoted from the first channel's kit so every channel has a character on day one.
//   built-in  the drawn figure; a channel changes `look` and `outfit`, not the rig
//   sprites   the channel's own illustrated poses: `sprites={{ idle: 'character/idle.png', point: ... }}` (transparent PNGs)
// Storyboards name a pose, not a file, so swapping the drawn figure for illustrated art changes no storyboard.
// Use it in about 1 scene in 10: asking the question, reacting to a surprise, pointing at the thing. Never as filler.
import React from 'react';
import { Img, spring, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useSpring, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { mediaSrc } from '../media/components.tsx';
import {
  FACES, PRESENTER_LOOKS, POSE_DEFS, POSE_FACE, PRESENTER_COLORS, RIG, armPoints, blendPose, blinking, legPoints, mouthOpen, standLegs,
  type ArmPose, type Expression, type Hand, type PresenterLook, type Outfit, type Pose, type PoseName,
} from './poses.ts';

type P = { x: number; y: number };
type Pal = { [K in keyof (typeof PRESENTER_COLORS)['light']]: string } & { paper: string; accent: string; sep: string };
type Step<T> = { at: At } & T;
const list = <T,>(v?: T | T[]): T[] => (Array.isArray(v) ? v : v ? [v] : []);

/**
 * The presenter. `box` (1080-reference px) is where it stands; the figure scales to the box height, feet on the bottom edge.
 * `pose` at the start; `then` switches pose at a cue (limbs glide on a spring). The face follows the pose unless `expression`
 * (or a `then` step's `expression`) names one. `outfit` fits the topic (casual, lab, site, workshop, space); `look` is the
 * channel's face (a PRESENTER_LOOKS name or a PresenterLook). `talk: 'voice'` flaps the mouth on spoken words. `facing: 'left'` mirrors it.
 * `say` puts a short line in a speech bubble (max ~8 words). Sprites: one transparent PNG per pose, same framing.
 */
export function Character({ pose = 'idle', then, expression, outfit = 'casual', look = 'bit', talk = false, badge = true, facing = 'right', box, at, say, sayAt, sprites, seed = 0, ink = false, tint }: {
  pose?: PoseName; then?: Step<{ pose?: PoseName; expression?: Expression }> | Array<Step<{ pose?: PoseName; expression?: Expression }>>; expression?: Expression; outfit?: Outfit; look?: string | PresenterLook;
  talk?: boolean | 'voice'; badge?: boolean; facing?: 'left' | 'right'; box?: Box; at?: At; say?: string; sayAt?: At; sprites?: Partial<Record<PoseName, string>>; seed?: number;
  /** Comic ink pass: a heavy outer contour and halftone shade on the clothes and face, to sit on an inked page. */ ink?: boolean;
  /** Change the figure's colours (skin, body, hair, coat, pants, shoe) to fit a style's palette. */ tint?: Partial<Record<'body' | 'skin' | 'hair' | 'coat' | 'pants' | 'shoe' | 'line', string>>;
}) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at); const b = useBox(box, { x: 1420, y: 360, w: 340, h: 640 });
  const s = useSpring(start, 'gentle');
  const steps = list(then).map((x) => ({ ...x, f: typeof x.at === 'string' ? t.cues[x.at] ?? Infinity : t.ms(x.at ?? 0) })).sort((a, c) => a.f - c.f);
  let def: Pose = POSE_DEFS[pose] ?? POSE_DEFS.idle; let cur: PoseName = pose; let expr: Expression | undefined = expression;
  for (const st of steps) {
    if (frame < st.f) break;
    if (st.pose) { def = blendPose(def, POSE_DEFS[st.pose] ?? POSE_DEFS.idle, Math.min(1, Math.max(0, spring({ frame: frame - st.f, fps: t.fps, config: tokens.motion.spring.gentle })))); if (frame - st.f >= t.ms(150)) { cur = st.pose; if (!st.expression) expr = expression; } }
    if (st.expression) expr = st.expression;
  }
  const sayStart = useStart(sayAt ?? at, 0); const sp = t.ease.enter(Math.min(1, Math.max(0, (frame - sayStart - t.ms(150)) / t.ms(tokens.motion.duration.base))));
  if (frame < start) return null;
  const h = b.h, wpx = (h * 400) / 820; const x = b.x + (b.w - wpx) / 2;
  const sprite = sprites?.[cur] ?? sprites?.idle;
  const L = typeof look === 'string' ? PRESENTER_LOOKS[look] ?? PRESENTER_LOOKS.bit : look;
  const sec = frame / t.fps; const breath = Math.sin(sec * Math.PI * 2 * 0.25); const wave = def.wave ? Math.sin(sec * Math.PI * 2 * 1.6) * 16 : 0;
  const bubbleLeft = x + wpx / 2 > t.width / 2; // the bubble opens toward the middle of the frame
  return (
    <div style={{ position: 'absolute', left: x, top: b.y, width: wpx, height: h, transform: `translateY(${(1 - Math.min(1, s)) * t.px(80)}px)`, opacity: Math.min(1, s * 1.6) }}>
      <div style={{ position: 'absolute', inset: 0, transform: facing === 'left' ? 'scaleX(-1)' : undefined }}>
        {sprite
          ? <Img src={mediaSrc(sprite)} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%' }} />
          : <Figure pose={def} wave={wave} breath={breath} badge={badge} expr={expr ?? POSE_FACE[cur]} look={L} outfit={outfit} blink={blinking(frame, t.fps, seed)} open={mouthOpen(frame, t.fps, talk, t.words)} ink={ink} tint={tint} />}
      </div>
      {say && sp > 0 && (
        <div style={{
          position: 'absolute', bottom: '101%', ...(bubbleLeft ? { right: '50%' } : { left: '50%' }), width: 'max-content', maxWidth: t.px(440), padding: `${t.px(18)}px ${t.px(28)}px`, background: '#FFFFFF', color: '#000000',
          border: `${t.px(4)}px solid #000000`, borderRadius: t.px(26), fontFamily: t.font.serif, fontStyle: t.latin ? 'italic' : 'normal', fontSize: t.px(t.latin ? 52 : 40), lineHeight: 1.08,
          opacity: sp, transform: `scale(${0.8 + 0.2 * sp})`, transformOrigin: bubbleLeft ? '100% 100%' : '0 100%', filter: `drop-shadow(0 ${t.px(6)}px ${t.px(10)}px rgba(0,0,0,0.2))`,
        }}>
          {say}
          {/* Tail: a small skewed square under the bubble on the speaker's side; its top edge hides inside the bubble. */}
          <div style={{ position: 'absolute', bottom: -t.px(15), ...(bubbleLeft ? { right: t.px(44) } : { left: t.px(44) }), width: t.px(24), height: t.px(24), background: '#FFFFFF', borderRight: `${t.px(4)}px solid #000000`, borderBottom: `${t.px(4)}px solid #000000`, transform: `skewX(${bubbleLeft ? -24 : 24}deg) rotate(45deg)` }} />
        </div>
      )}
    </div>
  );
}

const LW = 6; // outline weight, viewBox units
/** Which halftone shades a fill: dark dots on light colours, light dots on dark ones. */
const shadeOn = (hex: string) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 110 ? 'dk' : 'lt'; };

/** A limb drawn as outline + fill strokes so joints stay round. */
function Limb({ pts, w, fill, line }: { pts: P[]; w: number; fill: string; line: string }) {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  return (
    <>
      <path d={d} stroke={line} strokeWidth={w + LW * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={fill} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** Hand at the wrist, oriented along the forearm. Local +y = along the forearm. */
export function HandShape({ at, dir, kind, side, skin, line }: { at: P; dir: P; kind: Hand; side: -1 | 1; skin: string; line: string }) {
  const ang = (Math.atan2(dir.y, dir.x) * 180) / Math.PI - 90;
  const s = { fill: skin, stroke: line, strokeWidth: 5, strokeLinejoin: 'round' as const };
  const digit = (a: P, b: P, inner: boolean) => <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={inner ? skin : line} strokeWidth={inner ? 10 : 20} strokeLinecap="round" />;
  const fist = (<><circle cx={0} cy={18} r={19} {...s} /><path d="M -9 27 Q 0 31 9 27" stroke={line} strokeWidth={3} fill="none" strokeLinecap="round" /></>);
  let body: React.ReactNode;
  if (kind === 'thumb') {
    const m = side < 0 ? -1 : 1;
    return (
      <g transform={`translate(${at.x} ${at.y}) scale(${m} 1)`}>
        <path d="M -12 2 L -12 -26" stroke={line} strokeWidth={21} strokeLinecap="round" />
        <rect x={-20} y={-6} width={42} height={40} rx={13} {...s} />
        <path d="M -12 4 L -12 -26" stroke={skin} strokeWidth={11} strokeLinecap="round" />
        <path d="M 0 6 h 20 M 0 16 h 20 M 0 26 h 18" stroke={line} strokeWidth={3.5} strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'point') body = (<>{digit({ x: -4, y: 26 }, { x: -4, y: 62 }, false)}{fist}{digit({ x: -4, y: 30 }, { x: -4, y: 62 }, true)}<path d="M 8 24 q 6 6 0 12 M 14 14 q 6 6 0 12" stroke={line} strokeWidth={3.5} fill="none" strokeLinecap="round" /></>);
  else if (kind === 'fist') body = fist;
  else if (kind === 'palm') body = (<><ellipse cx={0} cy={24} rx={13} ry={25} {...s} /><path d="M 13 14 q 9 2 8 12" stroke={line} strokeWidth={4} fill="none" strokeLinecap="round" /></>);
  else body = (<>
    <path d="M 12 12 C 25 11 31 21 25 29 C 21 34 15 31 13 26" {...s} />
    <path d="M -15 2 C -21 16 -20 34 -12 42 C -5 49 7 49 13 42 C 20 34 20 16 15 2 Z" {...s} />
    <path d="M -5 36 v 8 M 4 36 v 8" stroke={line} strokeWidth={3} strokeLinecap="round" />
  </>);
  return <g transform={`translate(${at.x} ${at.y}) rotate(${ang}) scale(${side < 0 ? -1 : 1} 1)`}>{body}</g>;
}

function Figure({ pose, wave, breath, badge, expr, look, outfit, blink, open, ink = false, tint }: { pose: Pose; wave: number; breath: number; badge: boolean; expr: Expression; look: PresenterLook; outfit: Outfit; blink: boolean; open: number; ink?: boolean; tint?: Partial<Record<string, string>> }) {
  const t = useVideo(); const uid = React.useId().replace(/:/g, '');
  // sep: the thin gap that keeps an arm readable where it crosses the torso (light on the black top, dark on the light one).
  const c: Pal = { ...PRESENTER_COLORS[t.mode], ...(tint ?? {}), paper: t.c.bg, accent: t.c.accent, sep: t.mode === 'dark' ? '#111111' : '#6E6E6E' };
  const lift = pose.lift ?? 0; const by = breath * 3;
  const withWave = (a: ArmPose, s: 'l' | 'r'): ArmPose => (pose.wave === s ? { ...a, b: a.b + wave } : a);
  const sleeve = outfit === 'lab' ? c.coat : c.body;
  const arm = (side: -1 | 1, front = false) => {
    const ap = withWave(side < 0 ? pose.l : pose.r, side < 0 ? 'l' : 'r');
    const { s, e, h } = armPoints(ap, side, lift);
    const pts = [s, e, h].map((p) => ({ x: p.x, y: p.y + by }));
    return (
      <g key={side}>
        {front && <Limb pts={pts} w={34 + LW} fill={c.sep} line={c.sep} />}
        <Limb pts={pts} w={34} fill={sleeve} line={c.line} />
        <HandShape at={pts[2]} dir={{ x: pts[2].x - pts[1].x, y: pts[2].y - pts[1].y }} kind={ap.hand ?? 'open'} side={side} skin={c.skin} line={c.line} />
      </g>
    );
  };
  const isFront = (a: ArmPose) => a.front ?? a.a1 < 0;
  const legs = pose.legs ?? standLegs;
  const leg = (side: -1 | 1) => {
    const { s, k, a } = legPoints(side < 0 ? legs.l : legs.r, side);
    return (
      <g key={side}>
        <Limb pts={[s, k, a]} w={42} fill={c.pants} line={c.line} />
        <path d={`M ${a.x - side * 16} ${a.y - 4} Q ${a.x - side * 18} ${a.y + 20} ${a.x + side * 4} ${a.y + 20} L ${a.x + side * 34} ${a.y + 20} Q ${a.x + side * 44} ${a.y + 4} ${a.x + side * 18} ${a.y - 6} Z`} fill={c.shoe} stroke={c.line} strokeWidth={LW} strokeLinejoin="round" />
      </g>
    );
  };
  const ty = 268 - lift + by;
  const torso = `M 128 ${ty + 30} Q 130 ${ty} 162 ${ty - 2} L 238 ${ty - 2} Q 270 ${ty} 272 ${ty + 30} L 264 524 Q 200 536 136 524 Z`;
  const hx = RIG.head.x, hy = RIG.head.y + lift * 0.6 + by * 1.2;
  return (
    <svg viewBox="0 0 400 820" width="100%" height="100%" style={{ overflow: 'visible', filter: `drop-shadow(0 ${t.px(8)}px ${t.px(10)}px rgba(0,0,0,${t.mode === 'dark' ? 0.5 : 0.14}))` }}>
      {ink && <defs>
        <filter id={`${uid}-ink`} x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius={5} result="d" /><feFlood floodColor={c.line} /><feComposite in2="d" operator="in" result="o" /><feMerge><feMergeNode in="o" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <pattern id={`${uid}-dk`} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={5.5} cy={5.5} r={2.6} fill={c.line} /></pattern>
        <pattern id={`${uid}-lt`} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={5.5} cy={5.5} r={2.2} fill="#ffffff" /></pattern>
        <clipPath id={`${uid}-torso`}><path d={outfit === 'lab' ? `M 128 ${ty + 30} Q 130 ${ty} 162 ${ty - 2} L 238 ${ty - 2} Q 270 ${ty} 272 ${ty + 30} L 280 610 Q 200 618 120 610 Z` : torso} /></clipPath>
        <clipPath id={`${uid}-head`}><path d={headPath(hx, hy, look.head.rx, look.head.ry, look.head.jaw)} /></clipPath>
      </defs>}
      <g transform={`translate(0 ${-(pose.bounce ?? 0)}) rotate(${pose.lean} 200 780)`} filter={ink ? `url(#${uid}-ink)` : undefined}>
        {leg(-1)}{leg(1)}
        <path d="M 150 500 L 250 500 L 252 548 Q 200 556 148 548 Z" fill={c.pants} stroke={c.line} strokeWidth={LW} strokeLinejoin="round" />
        {!isFront(pose.l) && arm(-1)}
        {!isFront(pose.r) && arm(1)}
        <Torso outfit={outfit} d={torso} ty={ty} c={c} badge={badge} />
        {ink && <g clipPath={`url(#${uid}-torso)`}><rect x={208} y={ty - 10} width={90} height={420} fill={`url(#${uid}-${shadeOn(outfit === 'lab' ? c.coat : c.body)})`} opacity={0.55} /></g>}
        <g transform={`rotate(${pose.head} ${hx} ${hy + 80})`}>
          <Head hx={hx} hy={hy} neckTo={ty + 8} look={look} expr={expr} gaze={pose.look ?? { x: 0, y: 0 }} blink={blink} open={open} outfit={outfit} c={c} badge={badge} />
          {ink && <g clipPath={`url(#${uid}-head)`}><rect x={hx + 22} y={hy - 120} width={80} height={240} fill={`url(#${uid}-${shadeOn(c.skin)})`} opacity={0.4} /></g>}
        </g>
        {isFront(pose.l) && arm(-1, true)}
        {isFront(pose.r) && arm(1, true)}
      </g>
    </svg>
  );
}

function Torso({ outfit, d, ty, c, badge }: { outfit: Outfit; d: string; ty: number; c: Pal; badge: boolean }) {
  const base = <path d={d} fill={c.body} stroke={c.line} strokeWidth={LW} strokeLinejoin="round" />;
  const stroke = { stroke: c.line, strokeWidth: LW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (outfit === 'lab') {
    const coat = `M 128 ${ty + 30} Q 130 ${ty} 162 ${ty - 2} L 238 ${ty - 2} Q 270 ${ty} 272 ${ty + 30} L 280 610 Q 200 618 120 610 Z`;
    return (
      <>
        <path d={coat} fill={c.coat} {...stroke} />
        <path d={`M 172 ${ty - 2} L 200 ${ty + 96} L 228 ${ty - 2} Z`} fill={c.body} {...stroke} />
        <path d={`M 172 ${ty - 2} L 184 ${ty + 58} L 170 ${ty + 74} L 200 ${ty + 130} M 228 ${ty - 2} L 216 ${ty + 58} L 230 ${ty + 74} L 200 ${ty + 130} L 200 612`} fill="none" {...stroke} strokeWidth={4} />
        <rect x={222} y={ty + 96} width={34} height={40} rx={4} fill={c.coat} {...stroke} strokeWidth={4} />
        <line x1={232} y1={ty + 76} x2={232} y2={ty + 104} stroke={c.line} strokeWidth={6} strokeLinecap="round" />
        {badge && <rect x={228} y={ty + 72} width={8} height={12} rx={2} fill={c.accent} />}
        <circle cx={190} cy={ty + 180} r={4} fill={c.line} /><circle cx={190} cy={ty + 240} r={4} fill={c.line} />
      </>
    );
  }
  const collar = <path d={`M 178 ${ty + 8} Q 200 ${ty + 28} 222 ${ty + 8}`} stroke={c.paper} strokeWidth={6} fill="none" strokeLinecap="round" />;
  if (outfit === 'site') {
    const panel = (s: -1 | 1) => {
      const X = (v: number) => 200 + s * v;
      return (
        <g key={s}>
          <path d={`M ${X(64)} ${ty + 22} L ${X(16)} ${ty + 6} L ${X(12)} 522 L ${X(58)} 520 Z`} fill={c.coat} {...stroke} />
          <path d={`M ${X(61)} ${ty + 110} L ${X(14)} ${ty + 110} L ${X(14)} ${ty + 126} L ${X(60)} ${ty + 126} Z M ${X(59)} ${ty + 176} L ${X(13)} ${ty + 176} L ${X(13)} ${ty + 192} L ${X(59)} ${ty + 192} Z`} fill={c.tape} />
        </g>
      );
    };
    return <>{base}{collar}{panel(-1)}{panel(1)}</>;
  }
  if (outfit === 'workshop') {
    return (
      <>
        {base}{collar}
        <path d={`M 160 ${ty + 6} L 156 ${ty + 74} M 240 ${ty + 6} L 244 ${ty + 74}`} stroke={c.coat} strokeWidth={8} strokeLinecap="round" />
        <path d={`M 150 ${ty + 72} L 250 ${ty + 72} L 262 650 Q 200 660 138 650 Z`} fill={c.coat} {...stroke} />
        <path d={`M 166 ${ty + 190} h 68 v 46 h -68 Z`} fill="none" {...stroke} strokeWidth={4} />
        <path d={`M 186 ${ty + 190} v -24 a 8 8 0 0 1 16 0 v 24`} fill="none" stroke={c.line} strokeWidth={5} />
        {badge && <circle cx={200} cy={ty + 120} r={11} fill={c.accent} />}
      </>
    );
  }
  if (outfit === 'space') {
    return (
      <>
        {base}
        <path d={`M 200 ${ty + 30} L 200 520`} stroke={c.paper} strokeWidth={4} strokeDasharray="10 8" />
        <path d={`M 166 ${ty + 2} Q 200 ${ty + 36} 234 ${ty + 2}`} stroke={c.tape} strokeWidth={14} fill="none" strokeLinecap="round" />
        <rect x={146} y={ty + 150} width={40} height={26} rx={4} fill="none" stroke={c.paper} strokeWidth={4} />
        {badge && <><circle cx={236} cy={ty + 84} r={18} fill={c.paper} /><circle cx={236} cy={ty + 84} r={12} fill={c.accent} /></>}
      </>
    );
  }
  return <>{base}{collar}{badge && <circle cx={230} cy={ty + 96} r={11} fill={c.accent} />}</>;
}

function headPath(hx: number, hy: number, rx: number, ry: number, jaw = 0.2) {
  const k = 0.55 + 0.3 * jaw, kx = 0.55 + 0.25 * jaw;
  return `M ${hx - rx} ${hy} A ${rx} ${ry} 0 0 1 ${hx + rx} ${hy} C ${hx + rx} ${hy + ry * k} ${hx + rx * kx} ${hy + ry} ${hx} ${hy + ry} C ${hx - rx * kx} ${hy + ry} ${hx - rx} ${hy + ry * k} ${hx - rx} ${hy} Z`;
}

export function hairPath(style: PresenterLook['hair'], hx: number, hy: number, rx: number, ry: number, hh = 0) {
  switch (style) {
    case 'bald': return '';
    case 'crop':
      return `M ${hx - rx - 3} ${hy - 2} C ${hx - rx - 4} ${hy - ry * 1.36 - 8 - hh} ${hx + rx + 4} ${hy - ry * 1.36 - 8 - hh} ${hx + rx + 3} ${hy - 2} L ${hx + rx - 7} ${hy - 6} C ${hx + rx * 0.5} ${hy - ry * 0.5} ${hx - rx * 0.5} ${hy - ry * 0.5} ${hx - rx + 7} ${hy - 6} Z`;
    case 'side':
      return `M ${hx - rx - 4} ${hy + 10} C ${hx - rx - 8} ${hy - ry * 0.8} ${hx - rx * 0.2} ${hy - ry - 18 - hh} ${hx + rx * 0.4} ${hy - ry - 8 - hh} C ${hx + rx + 6} ${hy - ry * 0.6} ${hx + rx + 5} ${hy - 14} ${hx + rx + 1} ${hy + 6} L ${hx + rx - 8} ${hy + 2} C ${hx + rx - 12} ${hy - ry * 0.42} ${hx + rx * 0.2} ${hy - ry * 0.6} ${hx - rx * 0.4} ${hy - ry * 0.4} C ${hx - rx * 0.7} ${hy - ry * 0.28} ${hx - rx + 6} ${hy - 10} ${hx - rx + 8} ${hy + 8} Z`;
    case 'wavy': {
      // Scalloped outline along the top of the head ellipse.
      const n = 7; let d = `M ${hx - rx - 4} ${hy + 8}`;
      for (let i = 0; i <= n; i++) {
        const a0 = Math.PI + (i / n) * Math.PI; const a1 = Math.PI + ((i + 0.5) / n) * Math.PI;
        const R = (a: number, o: number) => ({ x: hx + Math.cos(a) * (rx + o), y: hy + Math.sin(a) * (ry + o + hh * Math.abs(Math.sin(a))) });
        const p = R(a0, 4), q = R(a1, 18);
        d += i === 0 ? ` L ${p.x} ${p.y}` : ` Q ${q.x - (q.x - p.x) * 0.2} ${q.y} ${p.x} ${p.y}`;
        if (i < n) { const nx = R(Math.PI + ((i + 1) / n) * Math.PI, 4); d += ` Q ${q.x} ${q.y} ${(p.x + nx.x) / 2} ${(p.y + nx.y) / 2}`; }
      }
      return `${d} L ${hx + rx + 4} ${hy + 8} L ${hx + rx - 8} ${hy + 4} C ${hx + rx * 0.6} ${hy - ry * 0.5} ${hx + rx * 0.1} ${hy - ry * 0.35} ${hx - rx * 0.2} ${hy - ry * 0.52} C ${hx - rx * 0.5} ${hy - ry * 0.35} ${hx - rx + 6} ${hy - ry * 0.3} ${hx - rx + 8} ${hy + 4} Z`;
    }
    case 'quiff':
    default:
      // Skull cap a little outside the head, a pointed front flick, and a side-swept fringe (part on the left).
      return `M ${hx - rx - 4} ${hy + 4} C ${hx - rx - 8} ${hy - ry * 0.75} ${hx - rx * 0.45} ${hy - ry - 10} ${hx - rx * 0.05} ${hy - ry - 8}`
        + ` C ${hx + rx * 0.2} ${hy - ry - 24 - hh} ${hx + rx * 0.5} ${hy - ry - 30 - hh} ${hx + rx * 0.72} ${hy - ry - 26 - hh}`
        + ` C ${hx + rx * 0.6} ${hy - ry - 14} ${hx + rx * 0.62} ${hy - ry - 10} ${hx + rx * 0.7} ${hy - ry * 0.9}`
        + ` C ${hx + rx + 6} ${hy - ry * 0.55} ${hx + rx + 6} ${hy - 14} ${hx + rx + 2} ${hy + 2} L ${hx + rx - 9} ${hy - 2}`
        + ` C ${hx + rx - 12} ${hy - ry * 0.42} ${hx + rx * 0.45} ${hy - ry * 0.7} ${hx - rx * 0.05} ${hy - ry * 0.62}`
        + ` C ${hx - rx * 0.35} ${hy - ry * 0.7} ${hx - rx * 0.62} ${hy - ry * 0.55} ${hx - rx * 0.66} ${hy - ry * 0.68}`
        + ` C ${hx - rx * 0.8} ${hy - ry * 0.45} ${hx - rx + 4} ${hy - ry * 0.3} ${hx - rx + 7} ${hy - 2} Z`;
  }
}

function Head({ hx, hy, neckTo, look, expr, gaze, blink, open, outfit, c, badge }: { hx: number; hy: number; neckTo: number; look: PresenterLook; expr: Expression; gaze: P; blink: boolean; open: number; outfit: Outfit; c: Pal; badge: boolean }) {
  const { rx, ry, jaw = 0.2 } = look.head; const f = FACES[expr];
  const ink = { stroke: c.line, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const ex = 30, ey = hy + 10; const gx = gaze.x * 6, gy = gaze.y * 4;
  const eye = (s: -1 | 1) => {
    const x = hx + s * ex + gx, y = ey + gy;
    if (blink && f.eyes !== 'happy') return <path key={s} d={`M ${x - 8} ${y} h 16`} {...ink} strokeWidth={5} />;
    if (f.eyes === 'happy') return <path key={s} d={`M ${x - 9} ${y + 4} Q ${x} ${y - 8} ${x + 9} ${y + 4}`} {...ink} strokeWidth={5} />;
    return <circle key={s} cx={x} cy={y} r={f.eyes === 'wide' ? 9 : 6.5} fill={c.line} />;
  };
  const brow = (s: -1 | 1) => {
    const b = s < 0 ? f.brows.l : f.brows.r; const bx = hx + s * ex, by = hy - (look.glasses === 'none' ? 20 : 28) + b.dy;
    return <path key={s} d={`M ${bx - 14} ${by} h 28`} transform={`rotate(${b.rot} ${bx} ${by})`} {...ink} strokeWidth={6} />;
  };
  const mx = hx + gx * 0.6, my = hy + 50;
  let mouth: React.ReactNode;
  if (open > 0.05 && f.mouth !== 'o') {
    const w = f.mouth === 'grin' || f.mouth === 'smile' ? 15 : 11;
    mouth = <path d={`M ${mx - w} ${my - 2} Q ${mx} ${my - 5} ${mx + w} ${my - 2} Q ${mx + w * 0.8} ${my + 2 + 16 * open} ${mx} ${my + 3 + 16 * open} Q ${mx - w * 0.8} ${my + 2 + 16 * open} ${mx - w} ${my - 2} Z`} fill={c.line} />;
  } else {
    const m = {
      soft: <path d={`M ${mx - 12} ${my} Q ${mx} ${my + 5} ${mx + 12} ${my}`} {...ink} strokeWidth={5} />,
      smile: <path d={`M ${mx - 19} ${my - 4} Q ${mx} ${my + 14} ${mx + 19} ${my - 4}`} {...ink} strokeWidth={5} />,
      grin: <path d={`M ${mx - 21} ${my - 5} Q ${mx} ${my - 1} ${mx + 21} ${my - 5} Q ${mx + 16} ${my + 22} ${mx} ${my + 22} Q ${mx - 16} ${my + 22} ${mx - 21} ${my - 5} Z`} fill={c.line} stroke={c.line} strokeWidth={3} strokeLinejoin="round" />,
      side: <path d={`M ${mx - 10} ${my + 3} Q ${mx + 4} ${my + 3} ${mx + 14} ${my - 4}`} {...ink} strokeWidth={5} />,
      o: <ellipse cx={mx} cy={my + 2} rx={8} ry={10 + 3 * open} fill={c.line} />,
      frown: <path d={`M ${mx - 14} ${my + 6} Q ${mx} ${my - 4} ${mx + 14} ${my + 6}`} {...ink} strokeWidth={5} />,
    } as const;
    mouth = m[f.mouth];
  }
  const head = headPath(hx, hy, rx, ry, jaw);
  // Beard hugs the jaw and stays below the mouth so the mouth reads on skin.
  const beard = look.beard === 'none' ? null : look.beard === 'stubble'
    ? <g fill={c.line} opacity={0.55}>{stubbleDots(hx, hy, rx, ry).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={1.8} />)}</g>
    : <path d={`M ${hx - rx + 1} ${hy + 8} C ${hx - rx} ${hy + ry * 0.9} ${hx - rx * 0.45} ${hy + ry + (look.beard === 'full' ? 22 : 8)} ${hx} ${hy + ry + (look.beard === 'full' ? 22 : 8)} C ${hx + rx * 0.45} ${hy + ry + (look.beard === 'full' ? 22 : 8)} ${hx + rx} ${hy + ry * 0.9} ${hx + rx - 1} ${hy + 8} L ${hx + rx - 12} ${hy + 10} C ${hx + rx - 16} ${hy + 50} ${hx + 32} ${hy + 68} ${hx} ${hy + 68} C ${hx - 32} ${hy + 68} ${hx - rx + 16} ${hy + 50} ${hx - rx + 12} ${hy + 10} Z`} fill={c.hair} stroke={c.line} strokeWidth={4} strokeLinejoin="round" />;
  const hp = hairPath(look.hair, hx, hy, rx, ry, look.hairHeight ?? 0);
  const gl = look.glasses;
  return (
    <>
      <rect x={hx - 15} y={hy + ry - 20} width={30} height={Math.max(20, neckTo - (hy + ry - 20))} fill={c.skin} stroke={c.line} strokeWidth={LW} />
      {outfit === 'space' && <path d={`M ${hx - rx - 14} ${hy + 6} A ${rx + 14} ${ry + 16} 0 0 1 ${hx + rx + 14} ${hy + 6}`} stroke={c.line} strokeWidth={10} fill="none" />}
      {[-1, 1].map((s) => <circle key={s} cx={hx + s * rx} cy={hy + 14} r={14} fill={c.skin} stroke={c.line} strokeWidth={LW} />)}
      <path d={head} fill={c.skin} stroke={c.line} strokeWidth={LW + 1} strokeLinejoin="round" />
      {beard}
      {look.moustache && <path d={`M ${mx - 22} ${my - 6} Q ${mx - 10} ${my - 18} ${mx} ${my - 11} Q ${mx + 10} ${my - 18} ${mx + 22} ${my - 6} Q ${mx} ${my - 9} ${mx - 22} ${my - 6} Z`} fill={c.hair} stroke={c.line} strokeWidth={3} strokeLinejoin="round" />}
      {hp && <path d={hp} fill={c.hair} stroke={c.line} strokeWidth={LW} strokeLinejoin="round" />}
      <path d={`M ${hx + 2} ${hy + 24} q 7 9 -3 13`} {...ink} strokeWidth={4} />
      {eye(-1)}{eye(1)}
      {gl !== 'none' && (
        <g {...ink} strokeWidth={5}>
          {[-1, 1].map((s) => gl === 'round'
            ? <circle key={s} cx={hx + s * ex} cy={ey} r={22} />
            : <rect key={s} x={hx + s * ex - 24} y={ey - 17} width={48} height={34} rx={8} />)}
          <path d={`M ${hx - 8} ${ey - 2} Q ${hx} ${ey - 8} ${hx + 8} ${ey - 2}`} />
          <path d={`M ${hx - ex - (gl === 'round' ? 22 : 24)} ${ey - 4} L ${hx - rx + 2} ${ey - 8} M ${hx + ex + (gl === 'round' ? 22 : 24)} ${ey - 4} L ${hx + rx - 2} ${ey - 8}`} />
        </g>
      )}
      {brow(-1)}{brow(1)}
      {mouth}
      <Headwear outfit={outfit} hx={hx} hy={hy} rx={rx} ry={ry} c={c} badge={badge} />
    </>
  );
}

function stubbleDots(hx: number, hy: number, rx: number, ry: number) {
  const out: P[] = [];
  for (let y = hy + 28; y < hy + ry - 4; y += 9) for (let x = hx - rx + 10; x < hx + rx - 10; x += 9) {
    const ox = ((y / 9) % 2) * 4.5; const px = x + ox;
    const inHead = ((px - hx) / (rx - 8)) ** 2 + ((y - hy) / (ry - 6)) ** 2 < 1;
    const nearMouth = Math.abs(px - hx) < 26 && y > hy + 36 && y < hy + 62;
    const cheek = y < hy + 44 && Math.abs(px - hx) < rx * 0.62;
    if (inHead && !nearMouth && !cheek) out.push({ x: px, y });
  }
  return out;
}

function Headwear({ outfit, hx, hy, rx, ry, c, badge }: { outfit: Outfit; hx: number; hy: number; rx: number; ry: number; c: Pal; badge: boolean }) {
  const s = { stroke: c.line, strokeWidth: LW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (outfit === 'site') {
    const by = hy - ry * 0.32;
    return (
      <>
        <path d={`M ${hx - rx - 4} ${by} C ${hx - rx - 4} ${hy - ry - 40} ${hx + rx + 4} ${hy - ry - 40} ${hx + rx + 4} ${by} Z`} fill={c.coat} {...s} />
        <path d={`M ${hx - 14} ${hy - ry - 16} L ${hx - 10} ${by} M ${hx + 14} ${hy - ry - 16} L ${hx + 10} ${by}`} fill="none" {...s} strokeWidth={4} />
        <rect x={hx - rx - 22} y={by - 4} width={(rx + 22) * 2} height={16} rx={8} fill={c.coat} {...s} />
        {badge && <circle cx={hx + rx * 0.5} cy={hy - ry * 0.62} r={10} fill={c.accent} />}
      </>
    );
  }
  if (outfit === 'workshop') {
    const gy = hy - ry * 0.58;
    return (
      <>
        <path d={`M ${hx - rx - 2} ${gy + 8} Q ${hx} ${gy - 6} ${hx + rx + 2} ${gy + 8}`} stroke={c.line} strokeWidth={10} fill="none" />
        {[-1, 1].map((k) => <rect key={k} x={hx + k * 30 - 24} y={gy - 16} width={48} height={30} rx={12} fill={c.tape} {...s} />)}
      </>
    );
  }
  if (outfit === 'space') {
    return (
      <>
        <rect x={hx - rx - 16} y={hy - 8} width={22} height={42} rx={8} fill={c.line} />
        <rect x={hx + rx - 6} y={hy - 8} width={22} height={42} rx={8} fill={c.line} />
        <path d={`M ${hx + rx} ${hy + 30} Q ${hx + rx - 10} ${hy + 64} ${hx + 34} ${hy + 58}`} stroke={c.line} strokeWidth={5} fill="none" strokeLinecap="round" />
        <circle cx={hx + 30} cy={hy + 58} r={7} fill={c.line} />
      </>
    );
  }
  return null;
}

/**
 * Standalone pointing hand (sleeve + index finger) for diagrams: fingertip sits at x, y.
 * angle: 0 = points right, 90 = down (deg). tap = small push toward the target every 1.2 s.
 */
export function PointerHand({ x, y, angle = 0, size = 220, tap = true, at }: { x: number; y: number; angle?: number; size?: number; tap?: boolean; at?: At }) {
  const t = useVideo(); const frame = useCurrentFrame(); const fps = t.fps;
  const start = useStart(at, 0); const s = useSpring(start, 'pop');
  const c = PRESENTER_COLORS[t.mode];
  const ph = ((frame - start) / fps) * Math.PI * 2 / 1.2;
  const push = tap ? Math.max(0, Math.sin(ph)) ** 3 * 14 : 0;
  const k = size / 90; const back = (1 - Math.min(1, s)) * 60;
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
      <g transform={`translate(${t.px(x)} ${t.px(y)}) rotate(${angle - 90}) scale(${t.s * k}) translate(0 ${-70 - back + push})`} opacity={Math.min(1, s * 2)}>
        <line x1={0} y1={-56} x2={0} y2={-6} stroke={c.line} strokeWidth={46} strokeLinecap="round" />
        <line x1={0} y1={-56} x2={0} y2={-6} stroke={c.body} strokeWidth={34} strokeLinecap="round" />
        <HandShape at={{ x: 0, y: 0 }} dir={{ x: 0, y: 1 }} kind="point" side={1} skin={c.skin} line={c.line} />
      </g>
    </svg>
  );
}
