// Sources end card: the claims sheet's sources, numbered, publisher first. Props come from `npm run bit:facts -- sources`.
import React from 'react';
import tokens from '../tokens.ts';
import { useBit, useProgress, useStart, type At } from '../context.tsx';
import { useBox, type Box } from './layout.tsx';

export type SourceItem = { publisher: string; title: string; url?: string };

const host = (url?: string) => { try { return url ? new URL(url).hostname.replace(/^www\./, '') : ''; } catch { return ''; } };

/** Numbered list; two columns above 5 items. Full links go in the description: the card shows publisher + title (+ domain in one-column mode). */
export function Sources({ title = 'Sources', note, items, at, box }: { title?: string; note?: string; items: SourceItem[]; at?: At; box?: Box }) {
  const t = useBit(); const start = useStart(at, 100); const b = useBox(box ?? { y: 150, h: 800 });
  const head = t.px(120); const foot = note ? t.px(72) : 0;
  const cols = items.length > 5 ? 2 : 1; const perCol = Math.ceil(items.length / cols);
  const gap = t.space(8); const colW = (b.w - gap * (cols - 1)) / cols;
  const rowH = Math.min((b.h - head - foot) / perCol, t.px(150));
  const tp = useProgress(start, tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: t.space(3), height: head, opacity: tp }}>
        <div style={{ width: t.px(20), height: t.px(20), borderRadius: '50%', background: t.c.accent }} />
        <div style={{ ...t.text('h3'), color: t.c.ink }}>{title}</div>
      </div>
      {items.map((it, i) => {
        const col = Math.floor(i / perCol); const row = i % perCol;
        return <SourceRow key={i} it={it} n={i + 1} domain={cols === 1} left={col * (colW + gap)} top={head + row * rowH} w={colW} h={rowH} start={start + t.ms(250) + i * t.ms(tokens.motion.stagger * 1.5)} />;
      })}
      {note && <div style={{ position: 'absolute', left: 0, bottom: 0, ...t.text('labelS'), color: t.c.ink3, opacity: tp }}>{note}</div>}
    </div>
  );
}

function SourceRow({ it, n, domain, left, top, w, h, start }: { it: SourceItem; n: number; domain: boolean; left: number; top: number; w: number; h: number; start: number }) {
  const t = useBit(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const line = useProgress(start, tokens.motion.duration.draw, 'draw');
  const one: React.CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
  return (
    <div style={{ position: 'absolute', left, top, width: w, height: h, display: 'flex', alignItems: 'center', gap: t.space(4), opacity: p, transform: `translateY(${(1 - p) * t.px(tokens.motion.rise / 2)}px)` }}>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(1, t.px(2)), background: t.c.line, transform: `scaleX(${line})`, transformOrigin: 'left' }} />
      <div style={{ ...t.text('labelS', { latin: true }), color: t.c.ink3, width: t.px(56), flex: 'none' }}>{String(n).padStart(2, '0')}</div>
      <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: t.px(6) }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: t.space(3), minWidth: 0 }}>
          <span style={{ ...t.text('caption', { latin: true }), fontSize: t.px(44), color: t.c.ink, ...one }}>{it.publisher}</span>
          {domain && host(it.url) && <span style={{ ...t.text('labelS', { latin: true }), color: t.c.ink3, flex: 'none' }}>{host(it.url)}</span>}
        </div>
        <div style={{ ...t.text('body', { latin: true }), fontSize: t.px(36), fontWeight: 400, color: t.c.ink2, ...one }}>{it.title}</div>
      </div>
    </div>
  );
}
