// Scenes that flow into each other. A sequence plays library scenes one after another and joins them with a camera
// move instead of a cut: push through the focus point, a match cut (one shape becomes the next), a whip pan, or a
// plain cut where the edit wants one. sequenceCues lists every hit and transition in seconds for the sound step.
import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp, easeIn, easeOut, inOut, lerp, W, H } from './shared.tsx';
import { JOIN_SECONDS, shotStarts, type Focus, type Join, type SeqShot } from './timing.ts';

export * from './timing.ts';

type Move = { transform?: string; opacity?: number; filter?: string; clip?: string };
const at = (f: Focus | undefined) => ({ x: f?.x ?? W / 2, y: f?.y ?? H / 2, r: f?.r ?? 200 });
const pct = (f: { x: number; y: number }) => `${(f.x / W) * 100}% ${(f.y / H) * 100}%`;

/** The leaving shot over its last `d` seconds (u 0 → 1). */
const leave = (j: Join, u: number, from: Focus | undefined, to: Focus | undefined): Move => {
  const a = at(from), b = at(to);
  if (j === 'push') { const k = easeIn(u); return { transform: `scale(${lerp(1, 3.2, k)})`, opacity: 1 - clamp((u - 0.55) / 0.45), filter: `blur(${(6 * k).toFixed(1)}px)` }; }
  if (j === 'whip') { const k = easeIn(u); return { transform: `translateX(${-k * W * 0.9}px)`, filter: `blur(${(28 * k).toFixed(1)}px)`, opacity: 1 - clamp((u - 0.7) / 0.3) }; }
  if (j === 'match') { const k = inOut(u), s = lerp(1, b.r / a.r, k), px = lerp(a.x, b.x, k) - s * a.x, py = lerp(a.y, b.y, k) - s * a.y; return { transform: `translate(${px}px, ${py}px) scale(${s})`, opacity: 1 - clamp((u - 0.45) / 0.25) }; }
  if (j === 'dissolve') return { opacity: 1 - inOut(u) };
  return {};
};
/** The arriving shot over its first `d` seconds (u 0 → 1). */
const arrive = (j: Join, u: number, from: Focus | undefined, to: Focus | undefined): Move => {
  const a = at(from), b = at(to);
  if (j === 'push') { const k = easeOut(u); return { transform: `scale(${lerp(1.3, 1, k)})`, clip: `circle(${(lerp(0, 120, inOut(u))).toFixed(1)}% at ${pct(a)})`, filter: `blur(${(6 * (1 - k)).toFixed(1)}px)` }; }
  if (j === 'whip') { const k = easeOut(u); return { transform: `translateX(${(1 - k) * W * 0.9}px)`, filter: `blur(${(28 * (1 - k)).toFixed(1)}px)` }; }
  if (j === 'match') { const k = inOut(u), s = lerp(a.r / b.r, 1, k), px = lerp(a.x, b.x, k) - s * b.x, py = lerp(a.y, b.y, k) - s * b.y; return { transform: `translate(${px}px, ${py}px) scale(${s})`, opacity: clamp((u - 0.1) / 0.3) }; }
  if (j === 'dissolve') return { opacity: inOut(u) };
  return {};
};

const ShotFrame: React.FC<{ shot: SeqShot; prev?: SeqShot; next?: SeqShot; last: boolean; render: (s: SeqShot) => React.ReactNode }> = ({ shot, prev, next, last, render }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const inJ = prev?.join ?? 'cut', inD = prev ? JOIN_SECONDS[inJ] : 0;
  const outJ = shot.join ?? 'push', outD = last ? 0 : JOIN_SECONDS[outJ];
  let m: Move = {}, origin = pct(at(shot.enter));
  if (inD && t < inD) m = arrive(inJ, t / inD, prev?.exit, shot.enter);
  else if (outD && t > shot.seconds - outD) { m = leave(outJ, (t - (shot.seconds - outD)) / outD, shot.exit, next?.enter); origin = pct(at(shot.exit)); }
  if (outJ === 'match' && outD && t > shot.seconds - outD) origin = pct(at(shot.exit));
  return <AbsoluteFill style={{ transform: m.transform, transformOrigin: outJ === 'match' || inJ === 'match' ? '0 0' : origin, opacity: m.opacity, filter: m.filter, clipPath: m.clip }}>{render(shot)}</AbsoluteFill>;
};

/**
 * Plays shots in order with their joins. `render` draws one shot (StyleScene from index.tsx); it is a prop so this
 * file stays free of the scene registry. Later shots draw on top, so a join is the next shot arriving over the last.
 */
export const StyleSequence: React.FC<{ shots: SeqShot[]; render: (s: SeqShot) => React.ReactNode; background?: string }> = ({ shots, render, background = '#000' }) => {
  const { fps } = useVideoConfig(), { starts } = shotStarts(shots);
  return (
    <AbsoluteFill style={{ background, overflow: 'hidden' }}>
      {shots.map((s, i) => (
        <Sequence key={i} from={Math.round(starts[i] * fps)} durationInFrames={Math.round(s.seconds * fps)}>
          <ShotFrame shot={s} prev={shots[i - 1]} next={shots[i + 1]} last={i === shots.length - 1} render={render} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
