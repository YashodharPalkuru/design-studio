// A presenter character with poses, moods and costumes. Two ways to draw it behind one API:
//   built-in  a simple line figure ("the explainer") drawn in the kit's stroke, so every channel has a character on day one
//   sprites   the channel's own illustrated poses: pass `sprites={{ idle: 'character/idle.png', point: ... }}` (transparent PNGs)
// Storyboards name a pose, not a file, so swapping the built-in figure for illustrated art changes no storyboard.
// Use it in about 1 scene in 10: asking the question, reacting to a surprise, pointing at the thing. Never as filler.
import React from 'react';
import { Img, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useSpring, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { mediaSrc } from '../media/components.tsx';
import { boil, seedOf, type Pt } from './hand.ts';

import { POSE_DEFS, blendPose, blinking, type Costume, type Pose, type PoseDef } from './poses.ts';

const SHOULDER_L: Pt = [62, 168], SHOULDER_R: Pt = [138, 168];
const arm = (s: Pt, e: Pt, h: Pt) => `M ${s[0]} ${s[1]} Q ${e[0]} ${e[1]} ${h[0]} ${h[1]}`;

function Figure({ p, blink, costume, ink, accent, paper, sw }: { p: PoseDef; blink: boolean; costume: Costume; ink: string; accent: string; paper: string; sw: number }) {
  const eyes = blink ? 'closed' : p.eyes; const ex = eyes === 'side' ? 5 : 0; const ey = eyes === 'up' ? -5 : 0;
  const eye = (cx: number) => eyes === 'closed' ? <path d={`M ${cx - 7} 70 h 14`} /> : eyes === 'happy' ? <path d={`M ${cx - 7} 73 q 7 -9 14 0`} />
    : <circle cx={cx + ex} cy={70 + ey} r={eyes === 'wide' ? 7.5 : 5} fill={ink} stroke="none" />;
  const mouth = { flat: 'M 88 96 h 24', smile: 'M 86 93 q 14 12 28 0', grin: 'M 84 91 q 16 20 32 0 z', wavy: 'M 84 96 q 6 -6 12 0 t 12 0 t 8 0', o: '' }[p.mouth];
  const common = { fill: 'none', stroke: ink, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g {...common} transform={`translate(0 ${p.lift})`}>
      {/* legs + feet */}
      <path d="M 84 262 V 306 h -14 M 116 262 V 306 h 14" />
      {/* arms behind the body */}
      <path d={arm(SHOULDER_L, p.le, p.lh)} /><circle cx={p.lh[0]} cy={p.lh[1]} r={7} fill={paper} />
      {!p.front && <><path d={arm(SHOULDER_R, p.re, p.rh)} /><circle cx={p.rh[0]} cy={p.rh[1]} r={7} fill={paper} /></>}
      {/* body */}
      <path d="M 66 150 h 68 a 12 12 0 0 1 12 12 v 88 a 12 12 0 0 1 -12 12 h -68 a 12 12 0 0 1 -12 -12 v -88 a 12 12 0 0 1 12 -12 z" fill={paper} />
      {costume === 'labcoat' && <path d="M 100 150 V 262 M 100 176 l -22 -26 M 100 176 l 22 -26 M 112 214 h 18" />}
      {costume === 'tie' && <path d="M 100 152 l -8 12 l 8 44 l 8 -44 z" fill={accent} stroke={accent} />}
      {costume !== 'tie' && costume !== 'labcoat' && <circle cx={100} cy={184} r={6} fill={accent} stroke="none" />}
      {/* head */}
      <g transform={`rotate(${p.tilt} 100 132)`}>
        <path d="M 100 132 v 18" />
        <rect x={52} y={36} width={96} height={96} rx={30} fill={paper} />
        {eye(80)}{eye(120)}
        {p.mouth === 'o' ? <ellipse cx={100} cy={100} rx={8} ry={10} /> : <path d={mouth} fill={p.mouth === 'grin' ? ink : 'none'} />}
        {costume === 'glasses' && <path d="M 66 70 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0 M 106 70 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0 M 94 70 h 12" />}
        {costume === 'cap' && <path d="M 56 54 q 44 -44 88 0 z M 144 54 h 30" fill={accent} stroke={accent} />}
        {costume === 'hardhat' && <path d="M 50 56 h 100 M 58 56 q 0 -40 42 -40 q 42 0 42 40 M 100 16 v 40" fill="none" stroke={accent} strokeWidth={sw * 1.3} />}
        {costume === 'crown' && <path d="M 62 40 l -4 -30 l 22 16 l 20 -22 l 20 22 l 22 -16 l -4 30 z" fill={accent} stroke={accent} />}
        {costume === 'headphones' && <path d="M 48 84 v -14 a 52 52 0 0 1 104 0 v 14 M 40 70 v 30 M 160 70 v 30" strokeWidth={sw * 1.4} />}
      </g>
      {p.front && <><path d={arm(SHOULDER_R, p.re, p.rh)} /><circle cx={p.rh[0]} cy={p.rh[1]} r={8} fill={paper} /></>}
    </g>
  );
}

/**
 * The presenter. `box` (1080-reference px) is where it stands; it scales to the box height. `pose` at the start, and
 * `then` switches pose at a cue (joints glide over 300 ms). `facing: 'left'` mirrors it (point at something on its left).
 * `say` puts a short line in a speech bubble (max ~8 words). Sprites: one transparent PNG per pose, same framing.
 */
export function Character({ pose = 'idle', then, costume = 'none', facing = 'right', box, at, say, sayAt, sprites, seed = 'presenter', boil: boilOn = true }: {
  pose?: Pose; then?: { at: At; pose: Pose } | Array<{ at: At; pose: Pose }>; costume?: Costume; facing?: 'left' | 'right'; box?: Box; at?: At; say?: string; sayAt?: At;
  sprites?: Partial<Record<Pose, string>>; seed?: string | number; boil?: boolean;
}) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at); const b = useBox(box, { x: 1420, y: 420, w: 340, h: 560 });
  const s = useSpring(start, 'pop'); const sd = typeof seed === 'string' ? seedOf(seed) : seed;
  const steps = (Array.isArray(then) ? then : then ? [then] : []).map((x) => ({ pose: x.pose, f: typeof x.at === 'string' ? t.cues[x.at] ?? Infinity : t.ms(x.at ?? 0) })).sort((a, c) => a.f - c.f);
  let cur: Pose = pose, def = POSE_DEFS[pose];
  for (const st of steps) { if (frame < st.f) break; def = blendPose(def, POSE_DEFS[st.pose], t.ease.standard(Math.min(1, (frame - st.f) / t.ms(300)))); cur = frame - st.f >= t.ms(150) ? st.pose : cur; }
  const sayStart = useStart(sayAt ?? at, 0); const sp = t.ease.enter(Math.min(1, Math.max(0, (frame - sayStart - t.ms(150)) / t.ms(tokens.motion.duration.base))));
  if (frame < start) return null;
  const w = boilOn ? boil(frame, t.fps, sd, { shift: 1, tilt: 0.35 }) : { dx: 0, dy: 0, rot: 0 };
  const h = b.h, wpx = (h * 200) / 320; const x = b.x + (b.w - wpx) / 2;
  const sprite = sprites?.[cur] ?? sprites?.idle;
  const bubbleLeft = x + wpx / 2 > t.width / 2; // the bubble opens toward the middle of the frame
  const paper = t.mode === 'dark' ? t.c.surface2 : '#FFFFFF';
  return (
    <div style={{ position: 'absolute', left: x, top: b.y, width: wpx, height: h, transform: `translate(${t.px(w.dx)}px, ${t.px(w.dy) + (1 - Math.min(1, s)) * t.px(60)}px) rotate(${w.rot}deg) scale(${0.85 + 0.15 * s})`, transformOrigin: '50% 100%', opacity: Math.min(1, s * 3) }}>
      <div style={{ position: 'absolute', inset: 0, transform: facing === 'left' ? 'scaleX(-1)' : undefined, filter: `drop-shadow(0 ${t.px(10)}px ${t.px(14)}px rgba(0,0,0,${t.mode === 'dark' ? 0.45 : 0.16}))` }}>
        {sprite
          ? <Img src={mediaSrc(sprite)} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%' }} />
          : <svg viewBox="0 0 200 320" width="100%" height="100%" style={{ overflow: 'visible' }}><Figure p={def} blink={blinking(frame, t.fps, sd)} costume={costume} ink={t.c.ink} accent={t.c.accent} paper={paper} sw={5.5} /></svg>}
      </div>
      {say && sp > 0 && (
        <div style={{
          position: 'absolute', bottom: '90%', ...(bubbleLeft ? { right: '62%' } : { left: '62%' }), width: 'max-content', maxWidth: t.px(520), padding: `${t.px(18)}px ${t.px(26)}px`, background: paper, color: t.mode === 'dark' ? t.c.ink : '#000',
          border: `${t.px(4)}px solid ${t.c.ink}`, borderRadius: t.px(28), borderBottomRightRadius: bubbleLeft ? t.px(4) : t.px(28), borderBottomLeftRadius: bubbleLeft ? t.px(28) : t.px(4),
          fontFamily: t.font.serif, fontStyle: t.latin ? 'italic' : 'normal', fontSize: t.px(t.latin ? 50 : 40), lineHeight: 1.1, opacity: sp, transform: `scale(${0.8 + 0.2 * sp}) rotate(${bubbleLeft ? -2 : 2}deg)`, transformOrigin: bubbleLeft ? '100% 100%' : '0 100%',
        }}>{say}</div>
      )}
    </div>
  );
}
