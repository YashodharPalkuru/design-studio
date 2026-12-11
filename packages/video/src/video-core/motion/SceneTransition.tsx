// Applies a scene's in/out transition halves (transitions.ts) to its content and draws the cover overlays.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo } from '../context.tsx';
import { TRANSITION_SPEC, dotCell, halfFrames, transitionFrame, type TransitionFrame, type TransitionName } from './transitions.ts';

/** Frame-accurate transition state for a scene of `duration` frames. Both halves can be active in a very short scene. */
export function useSceneTransition(enter: TransitionName, exit: TransitionName, duration: number) {
  const frame = useCurrentFrame(); const t = useVideo();
  const inF = Math.min(halfFrames(enter, t.fps), Math.floor(duration / 2));
  const outF = Math.min(halfFrames(exit, t.fps), Math.floor(duration / 2));
  const ease = (name: TransitionName, side: 'in' | 'out', x: number) => t.ease[TRANSITION_SPEC[name][side]](x);
  const a = inF > 0 && frame < inF ? transitionFrame(enter, 'in', ease(enter, 'in', frame / inF)) : null;
  const b = outF > 0 && frame >= duration - outF ? transitionFrame(exit, 'out', ease(exit, 'out', (frame - (duration - outF) + 1) / outF)) : null;
  return { enter: a, exit: b };
}

const style = (f: TransitionFrame | null): React.CSSProperties => (f ? {
  opacity: f.opacity, transform: `translateX(${(f.tx * 100).toFixed(3)}%) scale(${f.scale})`, clipPath: f.clip,
} : {});

/** Wrap a scene's content. Covers render above it (not clipped by it). */
export function SceneTransition({ enter = 'fade', exit = 'fade', duration, children }: { enter?: TransitionName; exit?: TransitionName; duration: number; children: React.ReactNode }) {
  const { enter: a, exit: b } = useSceneTransition(enter, exit, duration);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={style(b)}>
        <AbsoluteFill style={{ ...style(a), transformOrigin: '50% 50%' }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {a?.cover && <Cover f={a} />}
      {b?.cover && <Cover f={b} />}
    </AbsoluteFill>
  );
}

function Cover({ f }: { f: TransitionFrame }) {
  const t = useVideo(); const c = f.cover!;
  if (c.kind === 'line') {
    const w = t.px(tokens.stroke.bold * 1.6);
    return <AbsoluteFill><div style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(${(c.x * 100).toFixed(3)}% - ${w / 2}px)`, width: w, background: t.c.accent }} /></AbsoluteFill>;
  }
  if (c.kind === 'dot') {
    const r = t.px(28) * c.r; if (r <= 0) return null;
    return <AbsoluteFill><div style={{ position: 'absolute', left: t.width / 2 - r, top: t.height / 2 - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: t.c.accent }} /></AbsoluteFill>;
  }
  // dots: one per ground-grid cell (2× the grid spacing so the count stays small), ink colour.
  const sp = t.px(tokens.grid.dot.spacing * 2); const cols = Math.ceil(t.width / sp) + 1; const rows = Math.ceil(t.height / sp) + 1;
  const dots: React.ReactNode[] = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const r = dotCell(c.amount, col, row, cols, rows) * sp; if (r <= 0) continue;
    dots.push(<circle key={`${col}-${row}`} cx={col * sp} cy={row * sp} r={r} />);
  }
  return <AbsoluteFill><svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0 }}><g fill={t.c.ink}>{dots}</g></svg></AbsoluteFill>;
}
