import React from 'react';
import { useVideo } from '../context.tsx';

/** Box in 1080-reference px from the frame's top-left. Omit to fill the safe area. */
export type Box = { x?: number; y?: number; w?: number; h?: number };

/**
 * Where a component draws. `box` (the caller's) wins; else `landscape` (the component's own 16:9 default) in landscape
 * frames; else the safe area. Vertical frames (Shorts) always fall back to the safe area: a 16:9 box would sit under the
 * Shorts UI at the top.
 */
export function useBox(box?: Box, landscape?: Box) {
  const t = useVideo();
  box = box ?? (t.vertical ? undefined : landscape);
  const x = box?.x != null ? t.px(box.x) : t.safe.x;
  const y = box?.y != null ? t.px(box.y) : t.safe.y;
  const w = box?.w != null ? t.px(box.w) : t.safe.x + t.safe.w - x;
  const h = box?.h != null ? t.px(box.h) : t.safe.y + t.safe.h - y;
  return { x, y, w, h };
}

export function Positioned({ box, children, style }: { box?: Box; children: React.ReactNode; style?: React.CSSProperties }) {
  const b = useBox(box);
  return <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, ...style }}>{children}</div>;
}

/** Split text into words, keeping the accent word(s) marked. Works for Latin, Devanagari and Telugu (space-separated). */
export function words(text: string, accent?: string | string[]) {
  const acc = new Set((Array.isArray(accent) ? accent : accent ? [accent] : []).flatMap((a) => a.split(/\s+/)));
  return String(text).split(/\s+/).filter(Boolean).map((w) => ({ w, accent: acc.has(w) || acc.has(w.replace(/[.,!?:;।]+$/u, '')) }));
}
