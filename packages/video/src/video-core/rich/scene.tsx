// Depth and data with a hand-made feel.
//   Parallax   2.5D photo: stacked layers (far to near) that the camera pushes into or pans across
//   LineChart  a line that draws on, a marker dot on the point that matters, plain round axis ticks
//   Pictogram  a grid of icons that fills in one by one ("7 in 10"), numbers a viewer can count
import React from 'react';
import { AbsoluteFill, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { Icon } from '../icons/Icon.tsx';
import type { IconName } from '../icons/library.ts';
import { mediaSrc, useTreatment } from '../media/components.tsx';
import type { Treatment } from '../media/treatments.ts';
import { depthBlur, parallaxLayer, pictogramCells, plotPoints, type CameraMove } from './depth.ts';
import { monotone } from './hand.ts';

export type ParallaxLayer = {
  /** Image in public/ (background: any photo; nearer layers: transparent PNG cutouts). */
  src: string;
  /** 0 = far background, 1 = nearest. Default: spread evenly by order. */
  depth?: number; treatment?: Treatment;
  /** Where the layer sits, 1080-reference px. Default: fills the frame (cover). */
  box?: Required<Box>; fit?: 'cover' | 'contain';
};

function Layer({ l, depth, p, move, amount }: { l: ParallaxLayer; depth: number; p: number; move: CameraMove; amount: number }) {
  const t = useVideo(); const { filter, defs } = useTreatment(l.treatment ?? 'mono');
  const m = parallaxLayer(depth, p, move, amount); const blur = t.px(depthBlur(depth));
  const b = l.box; const pos: React.CSSProperties = b ? { left: t.px(b.x), top: t.px(b.y), width: t.px(b.w), height: t.px(b.h) } : { inset: 0 };
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${(m.tx * 100).toFixed(3)}%, ${(m.ty * 100).toFixed(3)}%) scale(${m.scale.toFixed(4)})`, filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
      {defs}
      <Img src={mediaSrc(l.src)} style={{ position: 'absolute', ...pos, width: b ? undefined : '100%', height: b ? undefined : '100%', objectFit: l.fit ?? (b ? 'contain' : 'cover'), filter, ...(depth > 0.5 && b ? { filter: `${filter ?? ''} drop-shadow(0 ${t.px(18)}px ${t.px(26)}px rgba(0,0,0,0.35))`.trim() } : {}) }} />
    </div>
  );
}

/**
 * 2.5D parallax over the whole scene. Give 2-4 layers, far first. The camera move runs for the scene's full length
 * (linear: a camera does not ease), so a still photo keeps moving under the narration. Use on the `photo` ground.
 */
export function Parallax({ layers, move = 'push', amount = 0.08, scrim = 0 }: { layers: ParallaxLayer[]; move?: CameraMove; amount?: number; scrim?: number }) {
  const frame = useCurrentFrame(); const { durationInFrames } = useVideoConfig(); const t = useVideo();
  const p = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: t.c.bg }}>
      {layers.map((l, i) => <Layer key={i} l={l} depth={l.depth ?? (layers.length === 1 ? 0 : i / (layers.length - 1))} p={p} move={move} amount={amount} />)}
      {scrim > 0 && <AbsoluteFill style={{ background: `linear-gradient(to top, rgba(0,0,0,${scrim}) 0%, rgba(0,0,0,0) 55%)` }} />}
    </AbsoluteFill>
  );
}

export type LinePoint = { x: number; y: number; label?: string; highlight?: boolean };

/** A line chart that draws on from the left. `xLabels` are shown under the first and last point unless points carry labels. */
export function LineChart({ points, title, unit = '', at, box, yFrom, format = (v: number) => v.toLocaleString('en-US'), area = true }: { points: LinePoint[]; title?: string; unit?: string; at?: At; box?: Box; yFrom?: number; format?: (v: number) => string; area?: boolean }) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box, { y: 220, h: 640 });
  const head = title ? t.px(84) : 0; const left = t.px(170), bottom = t.px(76), right = t.px(60);
  const w = b.w - left - right, h = b.h - head - bottom;
  const { pts, ticks } = React.useMemo(() => plotPoints(points, w, h, yFrom), [points, w, h, yFrom]);
  const p = useProgress(start + t.ms(200), 1400, 'standard'); const ttl = useProgress(start, tokens.motion.duration.base);
  const d = monotone(pts); const hi = points.findIndex((x) => x.highlight); const hiAt = hi < 0 ? 1 : hi / Math.max(1, points.length - 1);
  const dot = useProgress(start + t.ms(200 + 1400 * hiAt), tokens.motion.duration.base, 'enter');
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      {title && <div style={{ ...t.text('label'), color: t.c.ink2, opacity: ttl, height: head, paddingLeft: left }}>{title}</div>}
      <svg width={b.w} height={b.h - head} style={{ position: 'absolute', left: 0, top: head, overflow: 'visible' }}>
        <defs><clipPath id={`lc${id}`}><rect x={0} y={-t.px(20)} width={w * p} height={h + t.px(40)} /></clipPath></defs>
        <g transform={`translate(${left}, 0)`}>
          {ticks.map((k) => (
            <g key={k.value} opacity={ttl}>
              <line x1={0} x2={w} y1={k.y} y2={k.y} stroke={t.c.line} strokeWidth={Math.max(1, t.px(tokens.stroke.hair))} />
              <text x={-t.px(20)} y={k.y} textAnchor="end" dominantBaseline="middle" fill={t.c.ink} opacity={0.78} style={{ ...t.text('label', { latin: true }), fontSize: t.px(36) }}>{format(k.value)}{unit}</text>
            </g>
          ))}
          <g clipPath={`url(#lc${id})`}>
            {area && <path d={`${d} L ${w} ${h} L 0 ${h} Z`} fill={t.c.accent} opacity={0.1} />}
            <path d={d} fill="none" stroke={t.c.ink} strokeWidth={t.px(tokens.stroke.bold)} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {points.map((pt, i) => (pt.label || i === 0 || i === points.length - 1) && (
            <text key={i} x={pts[i][0]} y={h + t.px(52)} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} fill={pt.highlight ? t.c.accentText : t.c.ink2} opacity={ttl} style={{ ...t.text('label', { latin: true }), fontSize: t.px(34) }}>{pt.label ?? pt.x}</text>
          ))}
          {p >= 1 && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={t.px(9)} fill={t.c.ink} />}
          {hi >= 0 && dot > 0 && (
            <g opacity={dot}>
              <line x1={pts[hi][0]} x2={pts[hi][0]} y1={pts[hi][1]} y2={h} stroke={t.c.accentText} strokeWidth={t.px(tokens.stroke.thin)} strokeDasharray={`${t.px(6)} ${t.px(8)}`} />
              <circle cx={pts[hi][0]} cy={pts[hi][1]} r={t.px(14) * (0.6 + 0.4 * dot)} fill={t.c.accentText} stroke={t.c.bg} strokeWidth={t.px(4)} />
              {(() => {
                // The value sits on the open side of the line: up-left of a rising line, up-right of a falling one, so it never crosses the stroke.
                const prev = pts[Math.max(0, hi - 1)], next = pts[Math.min(pts.length - 1, hi + 1)]; const rising = next[1] < prev[1]; const edge = hi === 0 ? 1 : hi === pts.length - 1 ? -1 : rising ? -1 : 1;
                return <text x={pts[hi][0] + edge * t.px(26)} y={pts[hi][1] - t.px(30)} textAnchor={edge < 0 ? 'end' : 'start'} fill={t.c.accentText} stroke={t.c.bg} strokeWidth={t.px(10)} paintOrder="stroke" strokeLinejoin="round" style={{ ...t.text('h3'), fontSize: t.px(56) }}>{format(points[hi].y)}{unit}</text>;
              })()}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

/**
 * "7 in 10" as icons a viewer can count. Icons appear in order; the counted share takes the accent colour after the
 * grid is in. `cue` starts the fill (default: right after the grid).
 */
export function Pictogram({ icon = 'person' as IconName, total = 10, filled, perRow = 10, title, caption, at, cue, box }: { icon?: IconName; total?: number; filled: number; perRow?: number; title?: string; caption?: string; at?: At; cue?: At; box?: Box }) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at, 100); const b = useBox(box, { y: 240, h: 600 });
  const cells = pictogramCells(total, filled, perRow); const rows = Math.ceil(total / perRow);
  const head = title ? t.px(84) : 0; const foot = caption ? t.px(110) : 0;
  const size = Math.min(b.w / perRow, (b.h - head - foot) / rows); const gridW = size * perRow; const gridTop = head + (b.h - head - foot - size * rows) / 2;
  const step = Math.max(1, Math.round(t.ms(Math.min(60, 900 / total)))); const cueStart = useStart(cue ?? 0); const fillStart = cue != null ? cueStart : start + total * step + t.ms(200);
  const ttl = useProgress(start, tokens.motion.duration.base); const cap = useProgress(fillStart + filled * step, tokens.motion.duration.slow);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      {title && <div style={{ ...t.text('label'), color: t.c.ink2, opacity: ttl, height: head, position: 'absolute', left: (b.w - gridW) / 2 + size * 0.08, top: gridTop - head }}>{title}</div>}
      <div style={{ position: 'absolute', left: (b.w - gridW) / 2, top: gridTop, width: gridW, height: size * rows }}>
        {cells.map((c, i) => {
          const inP = t.ease.enter(Math.min(1, Math.max(0, (frame - (start + i * step)) / t.ms(tokens.motion.duration.fast))));
          const on = c.on && frame >= fillStart + i * step;
          return (
            <div key={i} style={{ position: 'absolute', left: c.col * size, top: c.row * size, width: size, height: size, display: 'grid', placeItems: 'center', opacity: inP * (frame < fillStart || c.on ? 1 : 0.45), transform: `scale(${0.6 + 0.4 * inP})` }}>
              <Icon name={icon} size={(size * 0.9) / t.s} tone={on ? 'accent' : 'ink'} accent={on} draw={false} at={-99999} inline />
            </div>
          );
        })}
      </div>
      {caption && <div style={{ position: 'absolute', left: (b.w - gridW) / 2 + size * 0.08, width: gridW, top: gridTop + size * rows + t.px(28), textAlign: 'left', ...t.text('h3'), color: t.c.ink, opacity: cap, transform: `translateY(${(1 - cap) * t.px(16)}px)` }}>{(() => { const m = /^(\d[\d.,]*)(\s.*)$/.exec(caption); return m ? <><span style={{ fontFamily: t.font.serif, fontStyle: t.latin ? 'italic' : 'normal', fontSize: '1.7em', lineHeight: 0.8, color: t.c.accentText, marginRight: '0.1em' }}>{m[1]}</span>{m[2]}</> : caption; })()}</div>}
    </div>
  );
}
