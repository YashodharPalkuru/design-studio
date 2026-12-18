// The "made by a person" layer: marker notes over a picture, paper cutouts that move like puppets, headlines with an
// italic serif accent, and a film grade that ties mixed media into one look.
//   Annotate   a hand-drawn circle, underline, arrow, box, bracket, cross, tick or scribble that draws on at a cue
//   HandLabel  a short note in the marker handwriting face, set at a slight angle (pairs with an Annotate arrow)
//   Puppet     wraps a Cutout/Photo/anything: slides, drops, flips or swings in, casts a paper shadow, and "boils" on twos
//   Headline   words rise in one at a time; *starred* words switch to the italic serif in the accent colour
//   Grade      grain, vignette and a tint over the whole scene (one per scene, above the content)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { boil, handPaths, pathWeight, seedOf, type HandKind, type RBox } from './hand.ts';

type Tone = 'accent' | 'ink' | 'paper';
const useTone = (tone: Tone) => { const t = useVideo(); return tone === 'accent' ? t.c.accentText : tone === 'paper' ? t.c.onAccent : t.c.ink; };

/**
 * A marker mark over the frame. `box` is in 1080-reference px: the thing to circle/underline/box, or for an arrow the
 * line from its top-left to its bottom-right corner (negative w/h point the other way). `seed` (number or any string,
 * e.g. the scene id) fixes the wobble; default is taken from the box, so two marks never match.
 */
export function Annotate({ kind = 'circle', box, at, ms, tone = 'accent', weight = 7, seed, opacity }: { kind?: HandKind; box: RBox; at?: At; ms?: number; tone?: Tone; weight?: number; seed?: number | string; opacity?: number }) {
  const t = useVideo(); const start = useStart(at); const color = useTone(tone);
  const s = typeof seed === 'string' ? seedOf(seed) : seed ?? seedOf(`${kind}${box.x},${box.y},${box.w},${box.h}`);
  const paths = React.useMemo(() => handPaths(kind, box, s), [kind, box.x, box.y, box.w, box.h, s]);
  const total = ms ?? (kind === 'scribble' ? 700 : kind === 'circle' || kind === 'box' ? 620 : 460);
  const p = useProgress(start, total, 'draw');
  const weights = paths.map(pathWeight); const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const scribble = kind === 'scribble';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width={t.width} height={t.height} viewBox={`0 0 ${t.width / t.s} ${t.height / t.s}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {paths.map((d, i) => {
          const from = acc / sum; acc += weights[i]; const to = acc / sum;
          const local = Math.min(1, Math.max(0, (p - from) / (to - from || 1)));
          if (local <= 0) return null;
          return <path key={i} d={d} pathLength={1} fill="none" stroke={color} strokeWidth={scribble ? weight * 4 : weight} strokeLinecap="round" strokeLinejoin="round"
            strokeDasharray="1 1" strokeDashoffset={1 - local} opacity={opacity ?? (scribble ? 0.32 : 1)} style={scribble ? { mixBlendMode: t.mode === 'dark' ? 'screen' : 'multiply' } : undefined} />;
        })}
      </svg>
    </AbsoluteFill>
  );
}

/** A marker note in the handwriting face, a few degrees off level. One red for marks and notes on every ground (accentText). x/y in 1080-reference px (top-left of the text). */
export function HandLabel({ children, x, y, at, size = 54, rotate = -4, tone = 'accent', align = 'left', maxWidth }: { children: React.ReactNode; x: number; y: number; at?: At; size?: number; rotate?: number; tone?: Tone; align?: 'left' | 'center' | 'right'; maxWidth?: number }) {
  const t = useVideo(); const start = useStart(at); const p = useProgress(start, tokens.motion.duration.base, 'enter'); const color = useTone(tone);
  if (p <= 0) return null;
  return (
    <div style={{
      position: 'absolute', left: t.px(x), top: t.px(y), maxWidth: maxWidth ? t.px(maxWidth) : undefined, color, textAlign: align,
      fontFamily: t.font.hand, fontWeight: 600, fontSize: t.px(size * (t.latin ? 1.22 : 0.8)), lineHeight: t.latin ? 0.95 : 1.4, textWrap: 'balance' as never,
      transform: `translate(${align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0'}, ${(1 - p) * t.px(10)}px) rotate(${rotate}deg)`, transformOrigin: align === 'right' ? '100% 50%' : '0 50%', opacity: p,
    }}>{children}</div>
  );
}

export const PUPPET_ENTERS = ['slide', 'drop', 'pop', 'flip', 'swing'] as const;
export type PuppetEnter = (typeof PUPPET_ENTERS)[number];

/**
 * Moves its child like a paper cutout on a desk. `box` (1080-reference px) is where it rests.
 *   slide  comes in from `from` (left/right/top/bottom) and settles with a small overshoot
 *   drop   falls from above, lands with a squash
 *   pop    scales up from its base
 *   flip   turns over like a card (rotateY)
 *   swing  pivots in from a pin at its top
 * `boil` keeps it alive after landing: a 1-2 px shift and under a degree of tilt, changed 12 times a second.
 */
export function Puppet({ children, box, at, enter = 'slide', from = 'left', rotate = 0, shadow = true, boil: boilOn = true, seed, exitAt }: { children: React.ReactNode; box: Required<Box>; at?: At; enter?: PuppetEnter; from?: 'left' | 'right' | 'top' | 'bottom'; rotate?: number; shadow?: boolean; boil?: boolean; seed?: number | string; exitAt?: At }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at); const b = useBox(box);
  const s = useSpring(start, enter === 'drop' ? 'pop' : enter === 'swing' ? 'gentle' : 'pop');
  const outStart = useStart(exitAt ?? 0); const q = exitAt == null ? 0 : t.ease.exit(Math.min(1, Math.max(0, (frame - outStart) / t.ms(tokens.motion.duration.base))));
  if (frame < start || q >= 1) return null;
  const sd = typeof seed === 'string' ? seedOf(seed) : seed ?? seedOf(`${box.x},${box.y}`);
  const w = boilOn ? boil(frame, t.fps, sd) : { dx: 0, dy: 0, rot: 0 };
  const k = 1 - s; // 1 = off stage, 0 = settled (goes slightly negative on overshoot)
  const dist = { left: [-(b.x + b.w), 0], right: [t.width - b.x, 0], top: [0, -(b.y + b.h)], bottom: [0, t.height - b.y] }[from];
  let tf = ''; let origin = '50% 100%'; let opacity = 1;
  if (enter === 'slide') tf = `translate(${dist[0] * k}px, ${dist[1] * k}px) rotate(${rotate + k * (from === 'left' ? -8 : 8)}deg)`;
  else if (enter === 'drop') { const sq = Math.max(0, -k) * 1.6; tf = `translateY(${-(b.y + b.h) * Math.max(0, k)}px) scale(${1 + sq}, ${1 - sq}) rotate(${rotate}deg)`; }
  else if (enter === 'pop') { tf = `scale(${Math.max(0, s)}) rotate(${rotate + k * -6}deg)`; opacity = Math.min(1, s * 4); }
  else if (enter === 'flip') { tf = `perspective(${t.px(1400)}px) rotateY(${k * 92}deg) rotate(${rotate}deg)`; origin = '50% 50%'; opacity = k > 0.98 ? 0 : 1; }
  else { tf = `rotate(${rotate + k * 70}deg)`; origin = '50% 0%'; opacity = Math.min(1, s * 5); }
  const lift = t.px(10) * (1 + Math.max(0, k) * 2);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, opacity: opacity * (1 - q), transform: `translate(${t.px(w.dx)}px, ${t.px(w.dy) + q * t.px(30)}px) rotate(${w.rot}deg)` }}>
      <div style={{ position: 'absolute', inset: 0, transform: tf, transformOrigin: origin, filter: shadow ? `drop-shadow(${lift * 0.6}px ${lift}px ${lift * 0.9}px rgba(0,0,0,${t.mode === 'dark' ? 0.5 : 0.22}))` : undefined }}>{children}</div>
    </div>
  );
}

/** Split "The *first* computer bug" into plain and accent runs. `\*` is not supported: headlines don't need a literal star. */
export function headlineWords(text: string): Array<{ w: string; accent: boolean }> {
  const out: Array<{ w: string; accent: boolean }> = []; let accent = false;
  for (const part of String(text).split('*')) { for (const w of part.split(/\s+/).filter(Boolean)) out.push({ w, accent }); accent = !accent; }
  return out;
}

/**
 * A headline that arrives word by word. Plain words use the display sans; *starred* words use the accent serif italic
 * in the accent colour (Latin scripts; other scripts keep their face and only take the colour). One accent phrase per
 * headline. `size` is the cap-height-ish font size in 1080-reference px; long headlines shrink to fit `box`.
 */
export function Headline({ text, at, box, size = 120, align = 'left', step = 70, tone = 'ink' }: { text: string; at?: At; box?: Box; size?: number; align?: 'left' | 'center'; step?: number; tone?: 'ink' | 'paper' }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at); const b = useBox(box);
  const ws = headlineWords(text); const base = t.text('h1');
  // Fit: rough advance 0.52 em per character, up to 3 lines.
  const chars = ws.reduce((n, w) => n + w.w.length + 1, 0); const fit = Math.sqrt((b.w * 3) / (chars * 0.52 * 1.1 * t.px(size))) * t.px(size);
  const fs = Math.min(t.px(size), Math.max(t.px(56), fit));
  const color = tone === 'paper' ? t.c.onAccent : t.c.ink;
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, textAlign: align, ...base, fontSize: fs, lineHeight: t.latin ? 1.02 : 1.35, color, textWrap: 'balance' as never }}>
      {ws.map((w, i) => {
        const s0 = start + t.ms(i * step); const d = t.ms(tokens.motion.duration.slow);
        const p = t.ease.enter(Math.min(1, Math.max(0, (frame - s0) / d)));
        const serif = w.accent && t.latin;
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', paddingBottom: '0.14em', marginBottom: '-0.14em', paddingRight: serif ? '0.06em' : 0, marginRight: '0.24em' }}>
            <span style={{
              display: 'inline-block', transform: `translateY(${(1 - p) * 105}%) rotate(${(1 - p) * (w.accent ? -3 : 0)}deg)`, transformOrigin: '0 100%',
              ...(w.accent ? { color: t.c.accentText } : {}), ...(serif ? { fontFamily: t.font.serif, fontStyle: 'italic', fontWeight: 400, fontSize: '1.22em', letterSpacing: '-0.005em', lineHeight: 0.9, WebkitTextStroke: `${t.ground === 'accent' ? 0.03 : 0.014}em currentColor` } : {}),
            }}>{w.w}</span>
          </span>
        );
      })}
    </div>
  );
}

export const LOOKS = {
  none: { tint: null, blend: 'normal', strength: 0, about: 'Grain and vignette only.' },
  warm: { tint: '#FFB36B', blend: 'soft-light', strength: 0.22, about: 'Lamp-lit: history, people, paper.' },
  cool: { tint: '#6BA8FF', blend: 'soft-light', strength: 0.2, about: 'Screen-lit: computing, night, space.' },
  sepia: { tint: '#C8A46E', blend: 'color', strength: 0.5, about: 'Old print: archive photos, early history.' },
  noir: { tint: '#000000', blend: 'saturation', strength: 1, about: 'Black and white: a flashback or a serious beat.' },
} as const;
export type Look = keyof typeof LOOKS;

/**
 * Film grade. Wrap the media in it (`<Grade look="sepia"><Photo .../></Grade>`) and put type after it, so text and the
 * accent keep their colours. Without children it grades everything below it (footage-only scenes). `grain` and `vignette` are 0..1. Grain is redrawn 12 times
 * a second so it shimmers like film without boiling every frame; `still` freezes it (thumbnails, stills).
 */
export function Grade({ look = 'none', grain = 0.35, vignette = 0.3, still = false, children }: { look?: Look; grain?: number; vignette?: number; still?: boolean; children?: React.ReactNode }) {
  // With children: grade only what is inside (the photo, the footage), so type and the red accent placed after it keep their exact colours.
  if (children) return <AbsoluteFill style={{ isolation: 'isolate' }}>{children}<Grade look={look} grain={grain} vignette={vignette} still={still} /></AbsoluteFill>;
  const t = useVideo(); const frame = useCurrentFrame(); const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const l = LOOKS[look]; const seed = still ? 3 : 3 + Math.floor((frame / t.fps) * 12);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {l.tint && <AbsoluteFill style={{ background: l.tint, opacity: l.strength, mixBlendMode: l.blend as React.CSSProperties['mixBlendMode'] }} />}
      {vignette > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${(vignette * 0.55).toFixed(3)}) 100%)` }} />}
      {grain > 0 && (
        <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: Math.min(1, grain) * 0.55 }}>
          <filter id={`gr${id}`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency={0.8 / t.s} numOctaves={2} seed={seed} stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#gr${id})`} />
        </svg>
      )}
    </AbsoluteFill>
  );
}
