// The three remaining proof scenes as props-driven components: Lanes, Rows, Breath.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { Positioned, useBox, type Box } from './layout.tsx';

export type Lane = { label: string; items: Array<{ label: string; span?: number; highlight?: boolean; cue?: string }> };

/** Swim lanes: lane rules draw in, blocks slide along their lane (left → right) in sequence. */
export function Lanes({ lanes, at, box }: { lanes: Lane[]; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box ?? { y: 240, h: 600 });
  const labelW = t.px(300); const laneH = b.h / lanes.length; const blockH = Math.min(laneH * 0.56, t.px(96));
  const unit = (b.w - labelW) / Math.max(...lanes.map((l) => l.items.reduce((s, i) => s + (i.span ?? 1), 0)));
  const rule = useProgress(start, tokens.motion.duration.draw, 'draw');
  let k = 0;
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      {lanes.map((lane, li) => {
        let x = 0;
        return (
          <div key={li} style={{ position: 'absolute', top: li * laneH, left: 0, right: 0, height: laneH }}>
            <div style={{ position: 'absolute', left: labelW, right: 0, top: laneH / 2, height: Math.max(1, t.px(2)), background: t.c.line, transform: `scaleX(${rule})`, transformOrigin: 'left' }} />
            <div style={{ position: 'absolute', left: 0, width: labelW - t.space(3), top: 0, height: laneH, display: 'flex', alignItems: 'center', ...t.text('label'), color: t.c.ink2, opacity: rule }}>{lane.label}</div>
            {lane.items.map((it, ii) => {
              const left = labelW + x * unit; x += it.span ?? 1;
              const s = it.cue && t.cues[it.cue] != null ? t.cues[it.cue] : start + t.ms(500) + k++ * t.ms(tokens.motion.stagger * 2.5);
              return <LaneBlock key={ii} it={it} left={left} width={(it.span ?? 1) * unit - t.space(2)} top={(laneH - blockH) / 2} h={blockH} start={s} />;
            })}
          </div>
        );
      })}
    </div>
  );
}
function LaneBlock({ it, left, width, top, h, start }: { it: Lane['items'][number]; left: number; width: number; top: number; h: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter');
  return (
    <div style={{ position: 'absolute', left: left - (1 - p) * t.px(80), top, width, height: h, opacity: p, borderRadius: t.px(tokens.radius.sm), background: it.highlight ? t.c.accent : t.c.surface, border: `${t.px(tokens.stroke.thin)}px solid ${it.highlight ? t.c.accent : t.c.ink}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', ...t.text('h3'), fontSize: t.px(t.lang === 'en' ? 40 : 36), color: it.highlight ? t.c.onAccent : t.c.ink, whiteSpace: 'nowrap', overflow: 'hidden' }}>{it.label}</div>
  );
}

/** Ranked rows: index, label, value; rise in one by one; highlight row in red. */
export function Rows({ rows, title, at, box }: { rows: Array<{ label: string; value?: string; highlight?: boolean; cue?: string }>; title?: string; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box ?? { y: 200, h: 680 });
  const head = title ? t.px(90) : 0; const rowH = (b.h - head) / rows.length;
  const tp = useProgress(start, tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      {title && <div style={{ ...t.text('label'), color: t.c.ink2, opacity: tp }}>{title}</div>}
      {rows.map((r, i) => <Row key={i} r={r} i={i} top={head + i * rowH} h={rowH} start={r.cue && t.cues[r.cue] != null ? t.cues[r.cue] : start + t.ms(200) + i * t.ms(tokens.motion.stagger * 3)} />)}
    </div>
  );
}
function Row({ r, i, top, h, start }: { r: { label: string; value?: string; highlight?: boolean }; i: number; top: number; h: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const line = useProgress(start, tokens.motion.duration.draw, 'draw');
  const col = r.highlight ? t.c.accentText : t.c.ink;
  return (
    <div style={{ position: 'absolute', top, left: 0, right: 0, height: h, display: 'flex', alignItems: 'center', gap: t.space(5) }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(1, t.px(2)), background: t.c.line, transform: `scaleX(${line})`, transformOrigin: 'left' }} />
      <div style={{ ...t.text('label', { latin: true }), color: r.highlight ? t.c.accentText : t.c.ink3, width: t.px(80), opacity: p }}>{String(i + 1).padStart(2, '0')}</div>
      <div style={{ ...t.text('h2'), fontSize: t.px(t.lang === 'en' ? 64 : 56), color: col, flex: 1, opacity: p, transform: `translateY(${(1 - p) * t.px(tokens.motion.rise)}px)` }}>{r.label}</div>
      {r.value && <div style={{ ...t.text('label', { latin: true }), fontSize: t.px(44), color: col, opacity: p }}>{r.value}</div>}
    </div>
  );
}

/** A breath: one statement and a slowly pulsing red dot. Lets a point land before the next idea. */
export function Breath({ text, at, box }: { text: string; at?: At; box?: Box }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at, 150);
  const s = useSpring(start, 'gentle'); const p = useProgress(start + t.ms(350), tokens.motion.duration.slow + 300, 'enter');
  const pulse = 1 + 0.12 * Math.sin(((frame - start) / t.fps) * Math.PI * 2 * 0.3);
  return (
    <Positioned box={box} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: t.space(6) }}>
      <div style={{ width: t.px(56), height: t.px(56), borderRadius: '50%', background: t.c.accent, transform: `scale(${s * pulse})` }} />
      <div style={{ ...t.text('h2'), color: t.c.ink, textAlign: 'center', maxWidth: t.px(1300), opacity: p, filter: `blur(${(1 - p) * t.px(6)}px)` }}>{text}</div>
    </Positioned>
  );
}
