// Camera over a larger "world": children are laid out in world px (1080 reference); keys move/zoom the view.
// Each key starts at `at` and settles over `ms` with the smooth rate. Between keys the camera holds still.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { useVideo, useStart } from '../video-core/index.ts';
import type { At } from '../video-core/index.ts';
import { cameraAt } from './camera-math.ts';
export { cameraAt, type CamState } from './camera-math.ts';

export type CamKey = { at: At; ms?: number; x: number; y: number; zoom?: number };
export function Camera({ keys, children }: { keys: CamKey[]; children: React.ReactNode }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const starts = keys.map((k) => useStart(k.at)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const s = cameraAt(frame, keys.map((k, i) => ({ start: starts[i], dur: t.ms(k.ms ?? 1400), x: t.px(k.x), y: t.px(k.y), zoom: k.zoom ?? 1 })));
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: t.width, height: t.height, transformOrigin: '0 0', transform: `translate(${t.width / 2}px, ${t.height / 2}px) scale(${s.zoom}) translate(${-s.x}px, ${-s.y}px)` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
}
