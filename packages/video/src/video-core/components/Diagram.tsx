import React from 'react';
import tokens from '../tokens.ts';
import { exitPoint } from '../geometry.ts';
import { useVideo, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { DrawnArrow } from './Arrow.tsx';
import { useBox, type Box } from './layout.tsx';
import { Icon } from '../icons/Icon.tsx';

export type DNode = { id: string; label: string; sub?: string; x: number; y: number; w?: number; h?: number; shape?: 'box' | 'circle' | 'pill' | 'diamond'; icon?: string; highlight?: boolean; cue?: string };
export type DEdge = { from: string; to: string; label?: string; bend?: number; highlight?: boolean; dashed?: boolean; cue?: string };

/**
 * Nodes (x, y = 0..1 inside the box) pop in on a spring; each edge draws once both its ends are visible.
 * Edges start/end on node borders, not centres.
 */
export function Diagram({ nodes, edges = [], at, box }: { nodes: DNode[]; edges?: DEdge[]; at?: At; box?: Box }) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box);
  const ref = (n: DNode) => ({ cx: (b.x + n.x * b.w) / t.s, cy: (b.y + n.y * b.h) / t.s, w: n.w ?? (n.shape === 'circle' ? 170 : n.shape === 'diamond' ? Math.max(300, n.label.length * 30 + 160) : Math.max(240, n.label.length * 30 + 96)), h: n.h ?? (n.shape === 'circle' ? 170 : n.shape === 'diamond' ? 200 : (n.sub ? 150 : 120) + (n.icon ? 90 : 0)) });
  const nodeStart = (n: DNode, i: number) => (n.cue && t.cues[n.cue] != null ? t.cues[n.cue] : start + i * t.ms(tokens.motion.stagger * 3));
  const starts = new Map(nodes.map((n, i) => [n.id, nodeStart(n, i)]));
  const geo = new Map(nodes.map((n) => [n.id, ref(n)]));
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {edges.map((e, i) => {
          const A = geo.get(e.from), B = geo.get(e.to); if (!A || !B) return null;
          const es = e.cue && t.cues[e.cue] != null ? t.cues[e.cue] : Math.max(starts.get(e.from)!, starts.get(e.to)!) + t.ms(250);
          const pad = 14;
          const a = exitPoint({ x: A.cx, y: A.cy }, { x: B.cx, y: B.cy }, A.w + pad * 2, A.h + pad * 2, nodes.find((n) => n.id === e.from)?.shape === 'circle', nodes.find((n) => n.id === e.from)?.shape === 'diamond');
          const z = exitPoint({ x: B.cx, y: B.cy }, { x: A.cx, y: A.cy }, B.w + pad * 2, B.h + pad * 2, nodes.find((n) => n.id === e.to)?.shape === 'circle', nodes.find((n) => n.id === e.to)?.shape === 'diamond');
          return <EdgeDraw key={i} e={e} a={a} z={z} start={es} />;
        })}
      </svg>
      {edges.map((e, i) => {
        if (!e.label) return null; const A = geo.get(e.from), B = geo.get(e.to); if (!A || !B) return null;
        const es = e.cue && t.cues[e.cue] != null ? t.cues[e.cue] : Math.max(starts.get(e.from)!, starts.get(e.to)!) + t.ms(250);
        return <EdgeLabel key={i} text={e.label} x={t.px((A.cx + B.cx) / 2)} y={t.px((A.cy + B.cy) / 2)} start={es + t.ms(500)} highlight={e.highlight} />;
      })}
      {nodes.map((n) => { const g = geo.get(n.id)!; return <Node key={n.id} n={n} x={t.px(g.cx)} y={t.px(g.cy)} w={t.px(g.w)} h={t.px(g.h)} start={starts.get(n.id)!} />; })}
    </div>
  );
}

function EdgeDraw({ e, a, z, start }: { e: DEdge; a: { x: number; y: number }; z: { x: number; y: number }; start: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.draw, 'draw');
  return <DrawnArrow from={a} to={z} bend={e.bend ?? 0} progress={p} color={e.highlight ? t.c.accent : t.c.ink2} width={t.px(tokens.stroke.thin)} dashed={e.dashed} />;
}

function EdgeLabel({ text, x, y, start, highlight }: { text: string; x: number; y: number; start: number; highlight?: boolean }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.base);
  return <div style={{ position: 'absolute', left: x - t.px(200), width: t.px(400), top: y - t.px(64), textAlign: 'center', ...t.text('labelS'), color: highlight ? t.c.accentText : t.c.ink2, opacity: p }}><span style={{ background: t.c.bg, padding: `0 ${t.space(1)}px` }}>{text}</span></div>;
}

function Node({ n, x, y, w, h, start }: { n: DNode; x: number; y: number; w: number; h: number; start: number }) {
  const t = useVideo(); const s = useSpring(start, 'pop');
  const diamond = n.shape === 'diamond';
  const r = n.shape === 'circle' ? '50%' : n.shape === 'pill' ? t.px(tokens.radius.pill) : t.px(tokens.radius.md);
  const bg = n.highlight ? t.c.accent : t.c.surface; const fg = n.highlight ? t.c.onAccent : t.c.ink; const sw = t.px(tokens.stroke.thin);
  return (
    <div style={{
      position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: diamond ? 0 : r,
      background: diamond ? 'transparent' : bg, color: fg,
      border: diamond ? 'none' : `${sw}px solid ${n.highlight ? t.c.accent : t.c.ink}`, boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: t.space(1),
      transform: `scale(${s})`, opacity: Math.min(1, s * 2),
    }}>
      {diamond && (
        <svg width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <polygon points={`${w / 2},${sw} ${w - sw},${h / 2} ${w / 2},${h - sw} ${sw},${h / 2}`} fill={bg} stroke={n.highlight ? t.c.accent : t.c.ink} strokeWidth={sw} strokeLinejoin="round" />
        </svg>
      )}
      {n.icon && <div style={{ position: 'relative' }}><Icon name={n.icon} size={80} inline draw={false} tone={n.highlight ? 'inverse' : 'ink'} accent={!n.highlight} at={-5000} /></div>}
      <div style={{ position: 'relative', ...t.text('h3'), fontSize: t.px(t.lang === 'en' ? (diamond ? 40 : 46) : 38), textAlign: 'center', padding: `0 ${t.space(2)}px` }}>{n.label}</div>
      {n.sub && <div style={{ position: 'relative', ...t.text('labelS'), opacity: 0.8 }}>{n.sub}</div>}
    </div>
  );
}
