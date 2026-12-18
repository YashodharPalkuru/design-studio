// Sources: the claims sheet made visible. Props come from the claims sheet (video-platform `vp facts sources`).
//   variant 'evidence' (default): up to 3 source documents laid on the ground, the supporting sentence highlighted in red.
//   variant 'index': big source count + sources grouped by publisher. Calm, fits any length.
//   variant 'list': numbered list (v1). Compact fallback.
// `Cite` is the in-video tag ("SOURCE · INTEL") shown next to a hero number or chart.
import React from 'react';
import tokens from '../tokens.ts';
import { useVideo, useProgress, useSpring, useStart, OnCard, type At } from '../context.tsx';
import { Positioned, useBox, type Box } from './layout.tsx';

export type SourceItem = { publisher: string; title: string; url?: string; quote?: string; type?: 'primary' | 'secondary' | 'tertiary' };
type Common = { title?: string; note?: string; more?: string; items: SourceItem[]; at?: At; box?: Box };

const host = (url?: string) => { try { return url ? new URL(url).hostname.replace(/^www\./, '') : ''; } catch { return ''; } };
const clamp = (lines: number): React.CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
const one: React.CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

export function Sources(p: Common & { variant?: 'evidence' | 'index' | 'list' }) {
  const v = p.variant ?? 'evidence';
  if (v === 'list') return <SourcesList {...p} />;
  if (v === 'index') return <SourcesIndex {...p} />;
  return <SourcesEvidence {...p} />;
}

/* ---------- heading shared by list + evidence: red dot + title + count ---------- */
function Head({ title, count, start }: { title: string; count: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.base);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: t.space(3), opacity: p }}>
      <div style={{ width: t.px(20), height: t.px(20), borderRadius: '50%', background: t.c.accent }} />
      <div style={{ ...t.text('h3'), color: t.c.ink }}>{title}</div>
      <div style={{ ...t.text('labelS', { latin: true }), color: t.c.ink3, marginLeft: t.space(2) }}>{String(count).padStart(2, '0')}</div>
    </div>
  );
}

/* ---------- evidence: documents with the supporting sentence highlighted ---------- */
function SourcesEvidence({ title = 'Sources', note, more = 'more sources', items, at, box }: Common) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box, { y: 110, h: 880 });
  // Sources with a quote first, then primary; at most 3 documents, the rest are named in the footer.
  const ranked = [...items].sort((a, c) => score(c) - score(a));
  const docs = ranked.slice(0, Math.min(3, items.length)); const rest = ranked.slice(docs.length);
  const gap = t.space(6); const cardW = (b.w - gap * (docs.length - 1)) / docs.length;
  const headH = t.px(110); const footH = t.px(90); const cardH = b.h - headH - footH;
  const tilt = [-1.4, 0.9, -0.6];
  const fp = useProgress(start + t.ms(900 + docs.length * 300), tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <div style={{ height: headH, display: 'flex', alignItems: 'flex-start' }}><Head title={title} count={items.length} start={start} /></div>
      {docs.map((it, i) => (
        <OnCard key={i}><Doc it={it} left={i * (cardW + gap)} top={headH} w={cardW} h={cardH} tilt={tilt[i] ?? 0} start={start + t.ms(250) + i * t.ms(300)} /></OnCard>
      ))}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: footH, display: 'flex', alignItems: 'flex-end', gap: t.space(4), opacity: fp }}>
        {rest.length > 0 && <span style={{ ...t.text('labelS', { latin: true }), color: t.c.ink2, flex: 'none' }}>+{rest.length} {more}</span>}
        {note && <span style={{ ...t.text('labelS'), color: t.c.ink3, flex: 'none' }}>· {note}</span>}
      </div>
    </div>
  );
}
const score = (s: SourceItem) => (s.quote ? 2 : 0) + (s.type === 'primary' ? 1 : 0);

function Doc({ it, left, top, w, h, tilt, start }: { it: SourceItem; left: number; top: number; w: number; h: number; tilt: number; start: number }) {
  const t = useVideo(); const s = useSpring(start, 'gentle'); const p = useProgress(start, tokens.motion.duration.slow, 'enter');
  const hl = useProgress(start + t.ms(700), tokens.motion.duration.draw, 'draw');
  const pad = t.space(6);
  const bar = (f: number, i: number) => <div key={i} style={{ height: t.px(10), width: `${f * 100}%`, borderRadius: t.px(5), background: t.c.surface2 }} />;
  return (
    <div style={{
      position: 'absolute', left, top, width: w, height: h, boxSizing: 'border-box', padding: pad,
      background: t.c.surface, borderRadius: t.px(tokens.radius.sm), boxShadow: t.shadow.float,
      opacity: p, transform: `translateY(${(1 - s) * t.px(60)}px) rotate(${tilt * s}deg)`, display: 'flex', flexDirection: 'column', gap: t.space(4),
    }}>
      {/* masthead: publisher + domain, like the top of a printed page */}
      <div style={{ flex: 'none', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: t.space(3), paddingBottom: t.space(3), borderBottom: `${Math.max(1, t.px(tokens.stroke.hair))}px solid ${t.c.ink}` }}>
        <span style={{ ...t.text('label', { latin: true }), color: t.c.ink, ...one }}>{it.publisher}</span>
        <span style={{ ...t.text('labelS', { latin: true }), textTransform: 'none', letterSpacing: 0, color: t.c.ink3, flex: 'none' }}>{host(it.url)}</span>
      </div>
      <div style={{ ...t.text('h3', { latin: true }), fontSize: t.px(44), lineHeight: 1.15, color: t.c.ink, flex: 'none', ...clamp(3) }}>{it.title}</div>
      {/* grey lines stand for the rest of the page, so the card reads as a document, not a tile */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: t.space(2), marginTop: t.space(1) }}>{[0.92, 0.78].map(bar)}</div>
      {it.quote && (
        // Highlighter: a soft accent wash sweeps across the supporting sentence; the text stays ink, so the card keeps one red element.
        <div style={{ ...t.text('body', { latin: true }), fontSize: t.px(36), lineHeight: 1.5, fontWeight: 500, color: t.c.ink, flex: 'none' }}>
          <span style={{
            backgroundImage: `linear-gradient(${t.c.accent}40, ${t.c.accent}40)`, backgroundRepeat: 'no-repeat',
            backgroundSize: `${hl * 100}% 100%`, padding: `${t.px(2)}px ${t.px(6)}px`,
            boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
          }}>“{it.quote}”</span>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: t.space(2), marginTop: 'auto', overflow: 'hidden', minHeight: 0 }}>{[1, 0.86, 0.64].map(bar)}</div>
    </div>
  );
}

/* ---------- index: big count + publishers ---------- */
function SourcesIndex({ title = 'Sources', note, items, at, box }: Common) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box, { y: 170, h: 760 });
  const groups = [...items.reduce((m, it) => m.set(it.publisher, [...(m.get(it.publisher) ?? []), it]), new Map<string, SourceItem[]>())];
  const leftW = t.px(560); const rightX = leftW + t.px(120); const rightW = b.w - rightX;
  const rowH = Math.min(b.h / groups.length, t.px(170));
  const cp = useProgress(start, tokens.motion.duration.count, 'standard');
  const np = useProgress(start + t.ms(300), tokens.motion.duration.base);
  const primary = items.filter((i) => i.type === 'primary').length;
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: leftW }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: t.space(3), ...t.text('label'), color: t.c.ink2, opacity: np }}>
          <div style={{ width: t.px(18), height: t.px(18), borderRadius: '50%', background: t.c.accent }} />{title}
        </div>
        <div style={{ ...t.text('number'), color: t.c.ink, marginTop: t.space(4) }}>{Math.round(items.length * cp)}</div>
        <div style={{ ...t.text('body', { latin: true }), fontSize: t.px(40), color: t.c.ink2, opacity: np, marginTop: t.space(4) }}>
          {primary} primary · {groups.length} publishers
        </div>
        {note && <div style={{ ...t.text('labelS'), color: t.c.ink3, marginTop: t.space(8), opacity: np }}>{note}</div>}
      </div>
      {groups.map(([pub, list], i) => (
        <IndexRow key={pub} pub={pub} list={list} left={rightX} top={i * rowH} w={rightW} h={rowH} start={start + t.ms(350) + i * t.ms(tokens.motion.stagger * 2)} />
      ))}
    </div>
  );
}
function IndexRow({ pub, list, left, top, w, h, start }: { pub: string; list: SourceItem[]; left: number; top: number; w: number; h: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const line = useProgress(start, tokens.motion.duration.draw, 'draw');
  const primary = list.some((s) => s.type === 'primary');
  return (
    <div style={{ position: 'absolute', left, top, width: w, height: h, display: 'flex', alignItems: 'center', gap: t.space(5) }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(1, t.px(2)), background: t.c.line, transform: `scaleX(${line})`, transformOrigin: 'left' }} />
      <div style={{ flex: 1, minWidth: 0, opacity: p, transform: `translateY(${(1 - p) * t.px(20)}px)` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: t.space(3) }}>
          <span style={{ ...t.text('h3', { latin: true }), fontSize: t.px(52), color: t.c.ink, ...one }}>{pub}</span>
          {primary && <span style={{ ...t.text('labelS', { latin: true }), color: t.c.ink3, flex: 'none' }}>primary</span>}
        </div>
        <div style={{ ...t.text('body', { latin: true }), fontSize: t.px(32), fontWeight: 400, color: t.c.ink2, ...one }}>{list.map((s) => s.title).join('  ·  ')}</div>
      </div>
      <div style={{ ...t.text('label', { latin: true }), color: t.c.ink3, flex: 'none', opacity: p }}>{String(list.length).padStart(2, '0')}</div>
    </div>
  );
}

/* ---------- list: v1 numbered list ---------- */
function SourcesList({ title = 'Sources', note, items, at, box }: Common) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box, { y: 150, h: 800 });
  const head = t.px(120); const foot = note ? t.px(72) : 0;
  const cols = items.length > 5 ? 2 : 1; const perCol = Math.ceil(items.length / cols);
  const gap = t.space(8); const colW = (b.w - gap * (cols - 1)) / cols;
  const rowH = Math.min((b.h - head - foot) / perCol, t.px(150));
  const tp = useProgress(start, tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }}>
      <div style={{ height: head, display: 'flex', alignItems: 'center' }}><Head title={title} count={items.length} start={start} /></div>
      {items.map((it, i) => {
        const col = Math.floor(i / perCol); const row = i % perCol;
        return <ListRow key={i} it={it} n={i + 1} domain={cols === 1} left={col * (colW + gap)} top={head + row * rowH} w={colW} h={rowH} start={start + t.ms(250) + i * t.ms(tokens.motion.stagger * 1.5)} />;
      })}
      {note && <div style={{ position: 'absolute', left: 0, bottom: 0, ...t.text('labelS'), color: t.c.ink3, opacity: tp }}>{note}</div>}
    </div>
  );
}
function ListRow({ it, n, domain, left, top, w, h, start }: { it: SourceItem; n: number; domain: boolean; left: number; top: number; w: number; h: number; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); const line = useProgress(start, tokens.motion.duration.draw, 'draw');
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

/** In-video citation tag for a hero number or chart ("Source: Intel" → SOURCE  INTEL). Bottom-left of the safe area by default. Text = the claim's `onScreenCite`. */
export function Cite({ text, at, box }: { text: string; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 400); const p = useProgress(start, tokens.motion.duration.base, 'enter');
  const [label, ...rest] = String(text).split(/:\s*/); const value = rest.join(': ');
  return (
    <Positioned box={box ?? { x: 128, y: 950, h: 60 }} style={{ display: 'flex', alignItems: 'center', gap: t.space(3), opacity: p, transform: `translateX(${(1 - p) * -t.px(16)}px)` }}>
      <div style={{ width: t.px(28), height: Math.max(1, t.px(tokens.stroke.hair)), background: t.c.ink3 }} />
      <span style={{ ...t.text('labelS'), color: t.c.ink3 }}>{value ? label : 'Source'}</span>
      <span style={{ ...t.text('labelS'), color: t.c.ink }}>{value || label}</span>
    </Positioned>
  );
}
