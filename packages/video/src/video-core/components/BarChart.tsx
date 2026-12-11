import React from 'react';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useStart, type At } from '../context.tsx';
import { useBox, type Box } from './layout.tsx';

export type Bar = { label: string; value: number; display?: string; highlight?: boolean; cue?: string };

/** Horizontal bars grow in with a stagger. scale 'log' for counts spanning orders of magnitude (axis note shown). */
export function BarChart({ bars, scale = 'linear', title, note, at, box }: { bars: Bar[]; scale?: 'linear' | 'log'; title?: string; note?: string; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box ?? { y: 220, h: 640 });
  const max = Math.max(...bars.map((x) => x.value));
  const min = Math.min(...bars.map((x) => x.value));
  const f = (v: number) => (scale === 'log' ? (Math.log10(v) - Math.log10(min) * 0.9) / (Math.log10(max) - Math.log10(min) * 0.9) : v / max);
  const labelW = t.px(t.lang === 'en' ? 440 : 480); const gap = t.space(3);
  const head = title ? t.px(80) : 0;
  const rowH = (b.h - head - (bars.length - 1) * gap) / bars.length; const barH = Math.min(rowH * 0.62, t.px(84));
  const ttl = useProgress(start, tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      {title && <div style={{ ...t.text('label'), color: t.c.ink2, opacity: ttl, height: head }}>{title}{scale === 'log' ? (note ? ` · ${note}` : '') : ''}</div>}
      <div style={{ position: 'absolute', left: labelW, top: head, bottom: 0, width: Math.max(1, t.px(tokens.stroke.hair)), background: t.c.lineStrong, opacity: ttl }} />
      {bars.map((bar, i) => <BarRow key={i} bar={bar} i={i} f={f(bar.value)} y={head + i * (rowH + gap) + (rowH - barH) / 2} h={barH} labelW={labelW} w={b.w - labelW - t.px(260)} start={bar.cue && t.cues[bar.cue] != null ? t.cues[bar.cue] : start + t.ms(200) + i * t.ms(tokens.motion.stagger * 3)} />)}
    </div>
  );
}

function BarRow({ bar, i, f, y, h, labelW, w, start }: { bar: Bar; i: number; f: number; y: number; h: number; labelW: number; w: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow + 200, 'standard'); const o = useProgress(start, tokens.motion.duration.fast);
  const fill = bar.highlight ? t.c.accent : i % 2 ? t.c.ink2 : t.c.ink;
  return (
    <div style={{ position: 'absolute', top: y, left: 0, right: 0, height: h, display: 'flex', alignItems: 'center' }}>
      <div style={{ width: labelW - t.space(3), paddingRight: t.space(3), textAlign: 'right', ...t.text('h3'), fontSize: t.px(t.lang === 'en' ? 44 : 40), color: bar.highlight ? t.c.accentText : t.c.ink, opacity: o, whiteSpace: 'nowrap' }}>{bar.label}</div>
      <div style={{ marginLeft: t.space(3), height: h, width: Math.max(t.px(6), w * f * p), background: fill, borderRadius: `0 ${t.px(tokens.radius.sm)}px ${t.px(tokens.radius.sm)}px 0` }} />
      <div style={{ marginLeft: t.space(3), ...t.text('label', { latin: true }), fontSize: t.px(40), color: bar.highlight ? t.c.accentText : t.c.ink2, opacity: p > 0.85 ? (p - 0.85) / 0.15 : 0, whiteSpace: 'nowrap' }}>{bar.display ?? bar.value.toLocaleString('en-US')}</div>
    </div>
  );
}
