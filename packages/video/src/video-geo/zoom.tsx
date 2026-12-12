// MapZoom: one continuous move from a wide view (a country, a city) down to a street, with labelled pins that stay
// fixed to their place. The "where is this" beat. Tiles: OpenStreetMap via OpenFreeMap (ODbL), attribution on screen.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useVideo, useStart, type At, tokens } from '../video-core/index.ts';
import { MonoMap, type MapCamera } from './map.tsx';
import { flyCamera, projectToScreen, MONO_DARK_MAP, MONO_PAPER_MAP, OSM_ATTRIBUTION, type MapPalette } from './geo.ts';

export type MapPin = { at: [number, number]; label?: string; cue?: At; accent?: boolean };

export function MapZoom({ from, to, pins = [], at, ms, hold = 0.15, workerPath, mapColors }: {
  from: MapCamera; to: MapCamera; pins?: MapPin[];
  /** When the move starts (cue or ms) and how long it takes (default: the rest of the scene less `hold`). */
  at?: At; ms?: number;
  /** Share of the scene held still on the final view. */
  hold?: number; workerPath?: string; mapColors?: Partial<MapPalette>;
}) {
  const t = useVideo(); const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig(); const start = useStart(at, 0);
  const len = ms != null ? t.ms(ms) : Math.max(1, Math.round((durationInFrames - start) * (1 - hold)));
  const p = t.ease.standard(Math.min(1, Math.max(0, (frame - start) / len)));
  const cam = flyCamera(from, to, p);
  const palette = { ...(t.mode === 'dark' ? MONO_DARK_MAP : MONO_PAPER_MAP), ...mapColors };
  return (
    <AbsoluteFill style={{ background: palette.bg }}>
      <MonoMap width={t.width} height={t.height} camera={{ ...cam, bearing: 0, pitch: 0 }} workerPath={workerPath} colors={palette} />
      {pins.map((pin, i) => <Pin key={i} pin={pin} xy={projectToScreen(pin.at, cam, t.width, t.height)} fallback={start + len} />)}
      <div style={{ position: 'absolute', right: t.px(28), bottom: t.px(20), ...t.text('label', { latin: true }), fontSize: t.px(20), color: t.c.ink3 }}>{OSM_ATTRIBUTION}</div>
    </AbsoluteFill>
  );
}

function Pin({ pin, xy, fallback }: { pin: MapPin; xy: [number, number]; fallback: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const cue = useStart(pin.cue ?? 0);
  const start = pin.cue != null ? cue : fallback;
  const p = t.ease.enter(Math.min(1, Math.max(0, (frame - start) / t.ms(tokens.motion.duration.base))));
  if (p <= 0 || xy[0] < -200 || xy[0] > t.width + 200 || xy[1] < -200 || xy[1] > t.height + 200) return null;
  const r = t.px(14); const col = pin.accent === false ? t.c.ink : t.c.accent;
  return (
    <div style={{ position: 'absolute', left: xy[0], top: xy[1], opacity: p }}>
      <div style={{ position: 'absolute', left: -r * 2.2, top: -r * 2.2, width: r * 4.4, height: r * 4.4, borderRadius: '50%', background: col, opacity: 0.18 * p, transform: `scale(${0.4 + 0.6 * p})` }} />
      <div style={{ position: 'absolute', left: -r, top: -r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: col, border: `${t.px(4)}px solid ${t.c.bg}`, boxSizing: 'border-box', transform: `scale(${0.5 + 0.5 * p})` }} />
      {pin.label && (
        <div style={{ position: 'absolute', left: r * 1.8, top: -t.px(28), whiteSpace: 'nowrap', ...t.text('h3'), fontSize: t.px(40), color: t.c.ink, background: t.c.bg, padding: `${t.px(6)}px ${t.px(16)}px`, borderRadius: t.px(tokens.radius.sm), boxShadow: `0 ${t.px(6)}px ${t.px(18)}px rgba(0,0,0,0.18)`, transform: `translateX(${(1 - p) * t.px(-12)}px)` }}>{pin.label}</div>
      )}
    </div>
  );
}
