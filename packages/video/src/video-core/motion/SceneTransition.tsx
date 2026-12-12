// Applies a scene's in/out transition halves (transitions.ts) to its content and draws the cover overlays.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo } from '../context.tsx';
import { tornEdge } from '../rich/hand.ts';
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
  opacity: f.opacity, transform: `translate(${(f.tx * 100).toFixed(3)}%, ${((f.ty ?? 0) * 100).toFixed(3)}%) scale(${f.scale})`, clipPath: f.clip,
  ...(f.blur ? { filter: `url(#whipblur-${Math.round(f.blur * 1000)})` } : {}),
} : {});

/** Wrap a scene's content. Covers render above it (not clipped by it). */
export function SceneTransition({ enter = 'fade', exit = 'fade', duration, children }: { enter?: TransitionName; exit?: TransitionName; duration: number; children: React.ReactNode }) {
  const { enter: a, exit: b } = useSceneTransition(enter, exit, duration);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={style(b)}>
        <AbsoluteFill style={{ ...style(a), transformOrigin: '50% 50%' }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {[a, b].map((f) => f?.blur ? <WhipBlur key={f.blur} amount={f.blur} /> : null)}
      {a?.cover && <Cover f={a} />}
      {b?.cover && <Cover f={b} />}
    </AbsoluteFill>
  );
}

/** Horizontal-only gaussian blur (CSS blur() is round, which reads as out of focus, not as speed). */
function WhipBlur({ amount }: { amount: number }) {
  const t = useVideo();
  return <svg width={0} height={0} style={{ position: 'absolute' }}><filter id={`whipblur-${Math.round(amount * 1000)}`} x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation={`${(amount * t.width).toFixed(1)} 0`} /></filter></svg>;
}

const TEAR_N = 72;
const TEAR_L = tornEdge(TEAR_N, 11), TEAR_R = tornEdge(TEAR_N, 23), TEAR_L2 = tornEdge(TEAR_N, 41), TEAR_R2 = tornEdge(TEAR_N, 57);

function Cover({ f }: { f: TransitionFrame }) {
  const t = useVideo(); const c = f.cover!;
  if (c.kind === 'tear') {
    // A sheet 1.3 frames wide whose right (leading) edge is at c.x; both edges are torn. Paper colour: the card surface.
    const rag = t.px(26); const right = c.x * t.width, left = (c.x - 1.3) * t.width;
    const edge = (x: number, e: number[], rev: boolean) => (rev ? [...e.keys()].reverse() : [...e.keys()]).map((i) => `${(x + e[i] * rag).toFixed(1)},${((i / TEAR_N) * t.height).toFixed(1)}`).join(' ');
    const pts = `${edge(left, TEAR_L, false)} ${edge(right, TEAR_R, true)}`;
    // The torn lip: the paper's rough inner fibre shows as a paler band outside the printed face, with its own ragged line.
    const lip = t.px(16); const fibre = `${edge(left - lip, TEAR_L2, false)} ${edge(right + lip, TEAR_R2, true)}`;
    const paper = t.mode === 'dark' ? '#EDE6D6' : '#FBF7EE';
    return (
      <AbsoluteFill><svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: `drop-shadow(${t.px(-14)}px 0 ${t.px(18)}px rgba(0,0,0,0.28)) drop-shadow(${t.px(14)}px 0 ${t.px(18)}px rgba(0,0,0,0.28))` }}>
        <polygon points={fibre} fill={t.mode === 'dark' ? '#FFFDF6' : '#F1EADB'} />
        <polygon points={pts} fill={paper} />
      </svg></AbsoluteFill>
    );
  }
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
