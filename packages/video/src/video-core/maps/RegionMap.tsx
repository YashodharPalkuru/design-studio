// Region map (built in: India and US states; more via registerMap): highlight states, zoom to a region, choropleth values, data-driven markers.
// Geometry: Natural Earth 1:10m (public domain); India drawn with India's official outline (see scripts/maps/build.py).
import React from 'react';
import { useCurrentFrame } from 'remotion';
import tokens, { scriptLang } from '../tokens.ts';
import { useVideo, useEnter, useProgress, useSpring, useStart, type At } from '../context.tsx';
import { useBox, type Box } from '../components/layout.tsx';
import { formatParts, type Currency } from '../data-viz/format.ts';
import { MAPS } from './index.ts';
import { focusBox, project } from './projection.ts';
import type { MapData, MapRegion } from './types.ts';
import { findRegion } from './find.ts';
export { findRegion };

export type MapHighlight = { id: string; tone?: 'accent' | 'ink' | 'soft'; label?: boolean; value?: string; cue?: string };
export type MapMarker = { lon: number; lat: number; label?: string; value?: number; display?: string; tone?: 'accent' | 'ink'; cue?: string };
export type MapZoom = { to: string[] | 'all'; at?: At; pad?: number };
export type RegionMapProps = {
  /** Map id: 'india', 'us' or one added with registerMap(). */
  map: string;
  highlight?: MapHighlight[];
  values?: Record<string, number>;
  legend?: { title?: string; currency?: Currency; compact?: boolean };
  zoom?: MapZoom[];
  markers?: MapMarker[];
  title?: string;
  context?: boolean;
  at?: At;
  box?: Box;
};

/** Small fade + rise for labels (useEnter's rise is the scene-block size). */
function useRise(start: number, px: number) { const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow, 'enter'); return { opacity: p, transform: `translateY(${(1 - p) * t.px(px)}px)` }; }

const hex = (c: string) => { const h = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a: string, b: string, p: number) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * p).toString(16).padStart(2, '0')).join('');

const FADE = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 70%, transparent 100%)';
const ZOOM_MS = tokens.motion.duration.slow + 500;

/** View box at this frame: full map, then each zoom step eases to its regions. */
function useView(map: MapData, zoom: MapZoom[], aspect: number, start: number) {
  const t = useVideo(); const frame = useCurrentFrame();
  const [vx, vy, vw, vh] = map.viewBox;
  const all: [number, number, number, number] = vw / vh > aspect ? [vx, vy - (vw / aspect - vh) / 2, vw, vw / aspect] : [vx - (vh * aspect - vw) / 2, vy, vh * aspect, vh];
  let view = all;
  const ms = ZOOM_MS;
  for (const z of zoom) {
    const s = typeof z.at === 'string' ? t.cues[z.at] ?? start : start + t.ms(typeof z.at === 'number' ? z.at : 0);
    const ids = z.to === 'all' ? [] : z.to.map((k) => findRegion(map, k)?.id).filter(Boolean) as string[];
    const target = z.to === 'all' || !ids.length ? all : focusBox(map, ids, [], z.pad ?? 0.25, aspect);
    const p = t.ease.standard(Math.min(1, Math.max(0, (frame - s) / t.ms(ms))));
    if (frame < s) break;
    view = view.map((v, i) => v + (target[i] - v) * p) as typeof view;
  }
  return view;
}

export function RegionMap({ map: id, highlight = [], values, legend, zoom = [], markers = [], title, context = true, at, box }: RegionMapProps) {
  const t = useVideo(); const start = useStart(at, 0);
  const map = MAPS[id];
  if (!map) throw new Error(`RegionMap: unknown map "${id}" (built in: india, us; add more with registerMap)`);
  const outer = useBox(box ?? { y: 80, h: 920 });
  // Title above and legend below get their own bands so they never sit on the map.
  const top = title ? t.px(80) : 0; const bottom = values ? t.px(100) : 0;
  const b = { x: outer.x, y: outer.y + top, w: outer.w, h: outer.h - top - bottom };
  const view = useView(map, zoom, b.w / b.h, start);
  const sc = b.w / view[2];
  const toScreen = (x: number, y: number): [number, number] => [(x - view[0]) * sc, (y - view[1]) * sc];
  const inP = useProgress(start, tokens.motion.duration.slow, 'enter');
  const hl = new Map(highlight.map((h, i) => [findRegion(map, h.id)?.id ?? h.id, { ...h, i }]));
  const hlBase = start + t.ms(500);
  const vals = values ? Object.fromEntries(Object.entries(values).map(([k, v]) => [findRegion(map, k)?.id ?? k, v])) : null;
  const vmin = vals ? Math.min(...Object.values(vals)) : 0; const vmax = vals ? Math.max(...Object.values(vals)) : 1;
  const choro = (v: number) => mix(t.c.accentSoft, t.c.accent, vmax === vmin ? 1 : 0.12 + 0.88 * ((v - vmin) / (vmax - vmin)));
  const stroke = t.px(tokens.stroke.hair) * 0.75;
  const titleIn = useEnter(start);
  // Uncued markers wait for the camera: after the highlights, and after the last zoom has landed.
  const zoomEnd = Math.max(0, ...zoom.map((z) => (typeof z.at === 'string' ? t.cues[z.at] ?? start : start + t.ms(typeof z.at === 'number' ? z.at : 0)) + t.ms(ZOOM_MS)));
  const mStart = Math.max(hlBase + t.ms(tokens.motion.stagger * 3 * highlight.length + 300), zoomEnd);
  const maxV = Math.max(1, ...markers.map((m) => m.value ?? 0));
  const markerPts = markers.map((m) => { const [mx, my] = project(map, m.lon, m.lat); return toScreen(mx, my); });
  return (
    <>
    {title && <div style={{ position: 'absolute', left: outer.x, top: outer.y, ...t.text('label'), color: t.c.ink2, ...titleIn }}>{title}</div>}
    <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, overflow: 'hidden', opacity: inP }}>
      {/* Neighbours in their own layer, faded out towards the frame so the box edge never shows. */}
      {context && map.context.length > 0 && (
        <svg width={b.w} height={b.h} viewBox={view.join(' ')} preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, WebkitMaskImage: FADE, maskImage: FADE }}>
          {map.context.map((c) => <path key={c.id} d={c.d} fill={t.c.surface2} stroke={t.c.bg} strokeWidth={stroke} vectorEffect="non-scaling-stroke" />)}
        </svg>
      )}
      <svg width={b.w} height={b.h} viewBox={view.join(' ')} preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0 }}>
        {map.regions.map((r) => <Region key={r.id} r={r} h={hl.get(r.id)} base={hlBase} fill={vals && vals[r.id] != null ? choro(vals[r.id]) : t.c.surface} stroke={stroke} />)}
        {map.outline && <path d={map.outline} fill="none" stroke={t.c.ink} strokeWidth={t.px(tokens.stroke.hair)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
      </svg>
      {highlight.filter((h) => h.label !== false).map((h, i) => {
        const r = findRegion(map, h.id); if (!r) return null;
        const [x, y0] = toScreen(r.label[0], r.label[1]);
        // A marker near the label point (a capital in its state) pushes the label up out of its way.
        const y = markerPts.some(([mx, my]) => Math.abs(mx - x) < t.px(220) && Math.abs(my - y0) < t.px(70)) ? y0 - t.px(h.value ? 110 : 70) : y0;
        return <RegionLabel key={r.id} x={x} y={y} name={r.name[t.lang] ?? r.name[scriptLang(t.lang)] ?? r.name.en} value={h.value} start={h.cue && t.cues[h.cue] != null ? t.cues[h.cue] : hlBase + i * t.ms(tokens.motion.stagger * 3)} />;
      })}
      {markers.map((m, i) => {
        const [mx, my] = project(map, m.lon, m.lat); const [x, y] = toScreen(mx, my);
        const r = t.px(12) + (m.value != null ? Math.sqrt(m.value / maxV) * t.px(48) : 0);
        return <Marker key={i} m={m} x={x} y={y} r={r} start={m.cue && t.cues[m.cue] != null ? t.cues[m.cue] : mStart + i * t.ms(tokens.motion.stagger * 2)} />;
      })}
    </div>
    {vals && <div style={{ position: 'absolute', left: outer.x, top: outer.y + outer.h - bottom + t.space(2), width: outer.w, height: bottom }}><Legend min={vmin} max={vmax} lo={choro(vmin)} hi={choro(vmax)} title={legend?.title} currency={legend?.currency} compact={legend?.compact} /></div>}
    </>
  );
}

function Region({ r, h, base, fill, stroke }: { r: MapRegion; h?: MapHighlight & { i: number }; base: number; fill: string; stroke: number }) {
  const t = useVideo();
  const s = h ? (h.cue && t.cues[h.cue] != null ? t.cues[h.cue] : base + h.i * t.ms(tokens.motion.stagger * 3)) : 0;
  const p = useProgress(s, tokens.motion.duration.base, 'standard');
  const to = !h ? fill : h.tone === 'ink' ? t.c.ink : h.tone === 'soft' ? t.c.accentSoft : t.c.accent;
  const f = h ? mix(fill, to, p) : fill;
  const sw = h && h.tone === 'soft' ? stroke * 3 * p + stroke : stroke;
  return <path d={r.d} fill={f} stroke={h && h.tone === 'soft' ? t.c.accent : t.c.lineStrong} strokeWidth={sw} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />;
}

function RegionLabel({ x, y, name, value, start }: { x: number; y: number; name: string; value?: string; start: number }) {
  const t = useVideo(); const e = useRise(start + t.ms(200), 16);
  const halo = `0 0 ${t.px(6)}px ${t.c.bg}, 0 0 ${t.px(12)}px ${t.c.bg}, 0 0 ${t.px(3)}px ${t.c.bg}`;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) ${e.transform}`, opacity: e.opacity, textAlign: 'center', whiteSpace: 'nowrap', pointerEvents: 'none' }}>
      <div style={{ ...t.text('h3'), fontSize: t.px(t.lang === 'en' ? 44 : 40), color: t.c.ink, textShadow: halo }}>{name}</div>
      {value && <div style={{ ...t.text('h3', { latin: true }), fontFamily: t.font.number, fontSize: t.px(52), color: t.c.accentText, textShadow: halo }}>{value}</div>}
    </div>
  );
}

function Marker({ m, x, y, r, start }: { m: MapMarker; x: number; y: number; r: number; start: number }) {
  const t = useVideo(); const frame = useCurrentFrame(); const s = useSpring(start, 'pop'); const e = useRise(start + t.ms(200), 12);
  const color = m.tone === 'ink' ? t.c.ink : t.c.accent;
  const ring = Math.min(1, Math.max(0, (frame - start) / t.ms(900)));
  const text = m.display ?? (m.value != null ? formatParts(m.value, { lang: t.lang, compact: true }).text : '');
  return (
    <>
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: color, opacity: m.value != null ? 0.85 : 1, transform: `scale(${Math.max(0, s)})`, border: `${t.px(3)}px solid ${t.c.bg}`, boxSizing: 'border-box' }} />
      {frame >= start && ring < 1 && <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `${t.px(tokens.stroke.thin)}px solid ${color}`, transform: `scale(${1 + ring * 1.6})`, opacity: 1 - ring, boxSizing: 'border-box' }} />}
      {(m.label || text) && (
        <div style={{ position: 'absolute', left: x + r + t.space(2), top: y, transform: `translateY(-50%) ${e.transform}`, opacity: e.opacity, whiteSpace: 'nowrap', textShadow: `0 0 ${t.px(8)}px ${t.c.bg}, 0 0 ${t.px(4)}px ${t.c.bg}` }}>
          {m.label && <div style={{ ...t.text('labelS'), color: t.c.ink }}>{m.label}</div>}
          {text && <div style={{ ...t.text('h3', { latin: true }), fontFamily: t.font.number, fontSize: t.px(48), color: m.tone === 'ink' ? t.c.ink : t.c.accentText }}>{text}</div>}
        </div>
      )}
    </>
  );
}

function Legend({ min, max, lo, hi, title, currency, compact }: { min: number; max: number; lo: string; hi: string; title?: string; currency?: Currency; compact?: boolean }) {
  const t = useVideo(); const e = useEnter(useStart(800));
  const f = (v: number) => formatParts(v, { lang: t.lang, currency, compact: compact ?? true }).text;
  return (
    <div style={{ position: 'absolute', right: 0, top: 0, width: t.px(480), ...e }}>
      {title && <div style={{ ...t.text('labelS'), color: t.c.ink2, marginBottom: t.space(1) }}>{title}</div>}
      <div style={{ height: t.px(20), borderRadius: t.px(tokens.radius.sm), background: `linear-gradient(90deg, ${lo}, ${hi})` }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', ...t.text('labelS', { latin: true }), color: t.c.ink2, marginTop: t.space(1) }}><span>{f(min)}</span><span>{f(max)}</span></div>
    </div>
  );
}
