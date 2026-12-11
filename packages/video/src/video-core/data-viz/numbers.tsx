// Number pieces: Counter (₹ / $ / plain count-up), BigReveal (slot-roll reveal), UnitConvert, ScaleLadder.
// Numbers use Space Grotesk (tokens numberFace) with Monodot's patched ₹. Unit words (lakh, करोड़, కోట్లు) use the script face.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import tokens, { scriptLang, type TypeName } from '../tokens.ts';
import { useVideo, useEnter, useProgress, useStart, type At } from '../context.tsx';
import { Positioned, useBox, type Box } from '../components/layout.tsx';
import { DrawnArrow } from '../components/Arrow.tsx';
import { formatParts, type Currency, type FormatOpts, type NumSystem, type UnitStyle } from './format.ts';
import { convert, rateOf, sigDecimals, unitLabel } from './units.ts';

type NumOpts = { currency?: Currency; compact?: boolean | UnitStyle; system?: NumSystem; decimals?: number };

/** Decimals + unit a count-up locks to, from its final value (stops the unit flipping K → M mid-count). */
function lockFor(value: number, o: FormatOpts) {
  const f = formatParts(value, o);
  // Same decimals as the final value shows (4.2B, not 4.20B), held fixed while counting.
  const decimals = o.decimals ?? (f.number.split('.')[1]?.length ?? 0);
  return { ...o, unit: f.unitKey, decimals, fixed: true } as FormatOpts;
}

/** Number with its parts styled: symbol and digits in the number face, unit word smaller in the reading face. */
function NumberLine({ parts, size, color, unitColor }: { parts: ReturnType<typeof formatParts>; size: TypeName; color: string; unitColor?: string }) {
  const t = useVideo(); const ns = t.text(size);
  const short = /^\s?(K|M|B|T|L|Cr|L Cr)$/.test(parts.unit); // en abbreviations sit at half height; words smaller
  const unitStyle = { ...(short ? t.text(size) : t.text('h2')), fontSize: ns.fontSize * (short ? 0.5 : 0.36), letterSpacing: '0em', color: unitColor ?? color, marginLeft: short ? '0.06em' : '0.08em' };
  return (
    <span style={{ ...ns, color, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'baseline' }}>
      <span>{parts.sign}{parts.currency}{parts.number}</span>
      {parts.unit && <span style={unitStyle}>{parts.unit.trim() && parts.unit.startsWith(' ') ? ' ' + parts.unit.trim() : parts.unit}</span>}
    </span>
  );
}

export type CounterProps = NumOpts & { value: number; from?: number; label?: string; kicker?: string; accent?: boolean; size?: 'number' | 'numberS'; align?: 'left' | 'center'; ms?: number; at?: At; box?: Box };

/** Count-up for money and counts: ₹12.5 L, $4.2B, 1,40,00,00,000. Unit locks to the final value; digits are tabular. */
export function Counter({ value, from = 0, currency, compact, system, decimals, label, kicker, accent = true, size = 'number', align = 'left', ms = tokens.motion.duration.count, at, box }: CounterProps) {
  const t = useVideo(); const start = useStart(at, 100);
  const p = useProgress(start, ms, 'standard');
  const o = lockFor(value, { lang: t.lang, currency, compact, system, decimals });
  const now = formatParts(from + (value - from) * p, o); const fin = formatParts(value, o);
  const e = useEnter(start); const k = useEnter(start - t.ms(150)); const l = useEnter(start + t.ms(300));
  const color = accent ? t.c.accentText : t.c.ink;
  return (
    <Positioned box={box} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', gap: t.space(3) }}>
      {kicker && <div style={{ ...t.text('label'), color: t.c.ink2, ...k }}>{kicker}</div>}
      {/* The final value sits invisibly underneath so the block never changes width while counting. */}
      <div style={{ display: 'grid', justifyItems: 'end', ...e }}>
        <span style={{ gridArea: '1 / 1', visibility: 'hidden' }}><NumberLine parts={fin} size={size} color={color} /></span>
        <span style={{ gridArea: '1 / 1' }}><NumberLine parts={now} size={size} color={color} unitColor={t.c.ink} /></span>
      </div>
      {label && <div style={{ ...t.text('h3'), color: t.c.ink2, maxWidth: t.px(1300), textAlign: align, ...l }}>{label}</div>}
    </Positioned>
  );
}

export type BigRevealProps = NumOpts & { value: number; kicker?: string; label?: string; compare?: string; style?: 'roll' | 'stamp'; size?: 'number' | 'numberS'; align?: 'left' | 'center'; at?: At; box?: Box };

/** The big moment: digits roll like a slot and land left → right (or stamp in), then an underline draws and a comparison line rises. */
export function BigReveal({ value, currency, compact, system, decimals, kicker, label, compare, style = 'roll', size = 'number', align = 'center', at, box }: BigRevealProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at, 150);
  const parts = formatParts(value, { lang: t.lang, currency, compact, system, decimals });
  const ns = t.text(size); const color = t.c.ink;
  const chars = [...`${parts.sign}${parts.currency}${parts.number}`];
  const digitIdx = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter((i) => i >= 0);
  const per = t.ms(110); const spin = t.ms(900);
  const landed = start + spin + digitIdx.length * per; // last digit lands
  const under = useProgress(landed, tokens.motion.duration.slow, 'draw');
  const kk = useEnter(start - t.ms(200)); const lb = useEnter(landed + t.ms(150)); const cp = useEnter(landed + t.ms(600));
  const stamp = useProgress(start, tokens.motion.duration.slow, 'enter');
  const unitIn = useProgress(landed - t.ms(100), tokens.motion.duration.base, 'enter');
  return (
    <Positioned box={box} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', gap: t.space(4), textAlign: align }}>
      {kicker && <div style={{ ...t.text('label'), color: t.c.accentText, ...kk }}>{kicker}</div>}
      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'baseline', ...(style === 'stamp' ? { transform: `scale(${1.18 - 0.18 * stamp})`, opacity: stamp } : {}) }}>
        <span style={{ ...ns, color, display: 'inline-flex', whiteSpace: 'nowrap', lineHeight: 1 }}>
          {chars.map((c, i) => {
            const di = digitIdx.indexOf(i);
            if (style === 'stamp' || di < 0) {
              const o = style === 'stamp' ? 1 : Math.min(1, Math.max(0, (frame - start) / t.ms(300)));
              return <span key={i} style={{ opacity: o }}>{c}</span>;
            }
            return <RollDigit key={i} digit={Number(c)} start={start + di * per} ms={spin} />;
          })}
        </span>
        {parts.unit && <span style={{ ...t.text('h2'), fontSize: ns.fontSize * 0.36, color: t.c.ink, marginLeft: '0.2em', opacity: unitIn, transform: `translateY(${(1 - unitIn) * t.px(20)}px)` }}>{parts.unit.trim()}</span>}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: -t.px(18), height: t.px(tokens.stroke.bold), background: t.c.accent, transform: `scaleX(${under})`, transformOrigin: align === 'center' ? 'center' : 'left' }} />
      </div>
      {label && <div style={{ ...t.text('h3'), color: t.c.ink, maxWidth: t.px(1400), ...lb }}>{label}</div>}
      {compare && <div style={{ ...t.text('body'), color: t.c.ink2, maxWidth: t.px(1400), ...cp }}>{compare}</div>}
    </Positioned>
  );
}

/** One digit column: spins two full turns and settles on `digit` with an ease-out (no overshoot, so it reads). */
function RollDigit({ digit, start, ms }: { digit: number; start: number; ms: number }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const p = t.ease.standard(Math.min(1, Math.max(0, (frame - start) / ms)));
  const turns = 2; const total = turns * 10 + digit;
  const pos = p * total;
  const strip = Array.from({ length: total + 1 }, (_, i) => i % 10);
  return (
    <span style={{ display: 'inline-block', height: '1em', overflow: 'hidden', position: 'relative', opacity: frame < start ? 0.15 : 1 }}>
      <span style={{ display: 'flex', flexDirection: 'column', transform: `translateY(${-pos}em)` }}>
        {strip.map((d, i) => <span key={i} style={{ height: '1em', lineHeight: 1 }}>{d}</span>)}
      </span>
    </span>
  );
}

export type UnitConvertProps = { value: number; from: string; to: string | string[]; rate?: { value: number; asOf: string; source?: string }; decimals?: number; compact?: boolean | UnitStyle; showRate?: boolean; label?: string; at?: At; box?: Box };

const isMoney = (u: string): u is Currency => u === 'INR' || u === 'USD';
/** Currency uses `rate` (₹ per $1, with its date). Everything else uses units.ts. */
export function convertValue(value: number, from: string, to: string, rate?: { value: number }) {
  if (isMoney(from) || isMoney(to)) {
    if (from === to) return value;
    if (!(isMoney(from) && isMoney(to))) throw new Error(`Cannot convert ${from} to ${to}`);
    if (!rate) throw new Error('Currency conversion needs rate (₹ per $1) with its date');
    return from === 'USD' ? value * rate.value : value / rate.value;
  }
  return convert(value, from, to);
}

/** "5 mi → 8.047 km": source on the left, arrow draws, each target counts up in turn. Rate line underneath (with date for money). */
export function UnitConvert({ value, from, to, rate, decimals, compact, showRate = true, label, at, box }: UnitConvertProps) {
  const t = useVideo(); const start = useStart(at, 100); const b = useBox(box ?? { y: 240, h: 600 });
  const targets = Array.isArray(to) ? to : [to];
  const fmt = (v: number, u: string, d?: number) => {
    const money = isMoney(u);
    const o: FormatOpts = { lang: t.lang, currency: money ? u : undefined, compact, decimals: d ?? decimals ?? (money ? (Math.abs(v) >= 100 || compact ? undefined : 2) : Math.min(sigDecimals(v), 3)) };
    return o;
  };
  const left = formatParts(value, fmt(value, from));
  // The source value is on screen from the scene start; `at` fires the conversion (arrow + targets).
  const lIn = useEnter(t.ms(100));
  const arrowStart = start; const arrow = useProgress(arrowStart, tokens.motion.duration.base + 200, 'draw');
  const colW = b.w * 0.4; const arrowX0 = b.x + colW + t.space(4); const arrowX1 = b.x + b.w - colW - t.space(4);
  const rowH = Math.min(t.px(200), (b.h - t.px(120)) / targets.length); // numberS (160) + air
  const midY = b.y + (b.h - t.px(120)) / 2;
  const rateTxt = showRate ? rateLine(from, targets[0], scriptLang(t.lang), rate) : '';
  const rIn = useEnter(arrowStart + t.ms(600 + 350 * targets.length));
  const unitStyle = { ...t.text('h3', { latin: true }), color: t.c.ink2 };
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {label && <div style={{ position: 'absolute', left: b.x, top: b.y - t.px(90), ...t.text('label'), color: t.c.ink2, ...lIn }}>{label}</div>}
      <div style={{ position: 'absolute', left: b.x, width: colW, top: midY - t.px(110), height: t.px(220), display: 'flex', flexDirection: 'column', justifyContent: 'center', ...lIn }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: t.space(3) }}><NumberLine parts={left} size="numberS" color={t.c.ink} />{!isMoney(from) && <span style={unitStyle}>{unitLabel(from)}</span>}</div>
      </div>
      <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <DrawnArrow from={{ x: arrowX0 / t.s, y: midY / t.s }} to={{ x: arrowX1 / t.s, y: midY / t.s }} progress={arrow} color={t.c.accent} width={t.px(tokens.stroke.base)} />
      </svg>
      {targets.map((u, i) => {
        const v = convertValue(value, from, u, rate);
        const y = midY - (targets.length * rowH) / 2 + i * rowH;
        return <Target key={u} v={v} u={u} opts={fmt(v, u)} x={b.x + b.w - colW} y={y} w={colW} h={rowH} start={arrowStart + t.ms(300) + i * t.ms(350)} first={i === 0} unitStyle={unitStyle} />;
      })}
      {rateTxt && <div style={{ position: 'absolute', left: b.x, right: t.width - b.x - b.w, top: b.y + b.h - t.px(80), textAlign: 'center', ...t.text('label', { latin: true }), color: t.c.ink2, ...rIn }}>{rateTxt}</div>}
    </div>
  );
}

function Target({ v, u, opts, x, y, w, h, start, first, unitStyle }: { v: number; u: string; opts: FormatOpts; x: number; y: number; w: number; h: number; start: number; first: boolean; unitStyle: React.CSSProperties }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.count - 400, 'standard'); const e = useEnter(start);
  const lock = lockFor(v, opts);
  const parts = formatParts(v * p, lock);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', flexDirection: 'column', justifyContent: 'center', ...e }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: t.space(3) }}><NumberLine parts={parts} size="numberS" color={first ? t.c.accentText : t.c.ink} unitColor={t.c.ink} />{!isMoney(u) && <span style={unitStyle}>{unitLabel(u)}</span>}</div>
    </div>
  );
}

/** "1 mi = 1.609 km" / "$1 = ₹92.74 · 10 Dec 2026 · Wise". Temperature gets its formula instead. */
export function rateLine(from: string, to: string, lang: 'en' | 'hi' | 'te', rate?: { value: number; asOf: string; source?: string }) {
  if (isMoney(from) || isMoney(to)) {
    if (!rate) return '';
    return [`$1 = ${formatParts(rate.value, { lang, currency: 'INR', decimals: 2 }).text}`, rate.asOf, rate.source].filter(Boolean).join(' · ');
  }
  if (from === 'C' && to === 'F') return '°F = °C × 9/5 + 32';
  if (from === 'F' && to === 'C') return '°C = (°F − 32) × 5/9';
  const r = rateOf(from, to);
  if (r == null) return '';
  return `1 ${unitLabel(from).replace(/s$/, '')} = ${formatParts(r, { lang, decimals: Math.min(sigDecimals(r), 6) }).text} ${unitLabel(to)}`;
}

export type LadderStep = { label: string; value: number; display?: string; sub?: string; highlight?: boolean; cue?: string };
export type ScaleLadderProps = { steps: LadderStep[]; kind?: 'size' | 'time' | 'cost'; layout?: 'stairs' | 'squares'; unit?: string; currency?: Currency; ratios?: boolean; title?: string; stepMs?: number; at?: At; box?: Box };

/**
 * Scale comparison. 'stairs': log-height columns step up left → right with "×1,000" jumps between them (time and cost ladders).
 * 'squares': area-true squares grow from one corner; the view zooms out as each bigger one lands (size ladders, powers of ten).
 */
export function ScaleLadder(props: ScaleLadderProps) {
  return (props.layout ?? (props.kind === 'size' ? 'squares' : 'stairs')) === 'squares' ? <Squares {...props} /> : <Stairs {...props} />;
}

function useStepStarts(steps: LadderStep[], start: number, stepMs: number) {
  const t = useVideo(); const out: number[] = [];
  steps.forEach((s, i) => { const own = s.cue && t.cues[s.cue] != null ? t.cues[s.cue] : start + i * t.ms(stepMs); out.push(i && !(s.cue && t.cues[s.cue] != null) ? Math.max(own, out[i - 1] + t.ms(300)) : own); });
  return out;
}

function stepText(s: LadderStep, lang: 'en' | 'hi' | 'te', unit?: string, currency?: Currency) {
  if (s.display) return s.display;
  const f = formatParts(s.value, { lang, currency, compact: true });
  return f.text + (unit ? ` ${unit}` : '');
}

function ratioText(a: number, b: number, lang: 'en' | 'hi' | 'te') {
  const r = b / a; return `×${formatParts(r, { lang, compact: r >= 1e5, decimals: r < 10 ? 1 : 0 }).text}`;
}

function Stairs({ steps, unit, currency, ratios = true, title, stepMs = 1200, at, box }: ScaleLadderProps) {
  const t = useVideo(); const start = useStart(at, 200); const b = useBox(box ?? { y: 200, h: 700 });
  const starts = useStepStarts(steps, start, stepMs);
  const logs = steps.map((s) => Math.log10(Math.max(s.value, 1e-300)));
  const lo = Math.min(...logs), hi = Math.max(...logs);
  const head = title ? t.px(80) : 0; const top = b.y + head + t.px(150); const base = b.y + b.h - t.px(70);
  const colGap = t.space(5); const colW = (b.w - colGap * (steps.length - 1)) / steps.length;
  const H = (i: number) => (hi === lo ? 1 : 0.12 + 0.88 * ((logs[i] - lo) / (hi - lo))) * (base - top);
  const tt = useProgress(start - t.ms(200), tokens.motion.duration.base);
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {title && <div style={{ position: 'absolute', left: b.x, top: b.y, ...t.text('label'), color: t.c.ink2, opacity: tt }}>{title}</div>}
      <div style={{ position: 'absolute', left: b.x, width: b.w * tt, top: base, height: Math.max(1, t.px(tokens.stroke.hair)), background: t.c.lineStrong }} />
      {steps.map((s, i) => <Stair key={i} s={s} i={i} x={b.x + i * (colW + colGap)} w={colW} base={base} h={H(i)} start={starts[i]} text={stepText(s, scriptLang(t.lang), unit, currency)}
        ratio={ratios && i ? ratioText(steps[i - 1].value, s.value, scriptLang(t.lang)) : ''} prevH={i ? H(i - 1) : 0} gap={colGap} />)}
    </div>
  );
}

function Stair({ s, x, w, base, h, start, text, ratio }: { s: LadderStep; i: number; x: number; w: number; base: number; h: number; start: number; text: string; ratio: string; prevH: number; gap: number }) {
  const t = useVideo(); const p = useProgress(start, tokens.motion.duration.slow + 200, 'standard'); const lab = useEnter(start + t.ms(250)); const rp = useProgress(start + t.ms(100), tokens.motion.duration.base, 'enter');
  const hl = s.highlight; const fill = hl ? t.c.accent : t.c.ink;
  return (
    <>
      <div style={{ position: 'absolute', left: x, width: w, top: base - h * p, height: h * p, background: fill, borderRadius: `${t.px(tokens.radius.sm)}px ${t.px(tokens.radius.sm)}px 0 0` }} />
      <div style={{ position: 'absolute', left: x, width: w, top: base - h - t.px(150), height: t.px(140), display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', ...lab }}>
        <div style={{ ...t.text('h3', { latin: true }), fontFamily: t.font.number, fontSize: t.px(56), color: hl ? t.c.accentText : t.c.ink, whiteSpace: 'nowrap' }}>{text}</div>
        <div style={{ ...t.text('labelS'), color: t.c.ink2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.label}</div>
      </div>
      {s.sub && <div style={{ position: 'absolute', left: x, width: w, top: base + t.px(14), ...t.text('labelS'), color: t.c.ink3, ...lab }}>{s.sub}</div>}
      {/* The jump from the previous step, inside the top of this column. */}
      {ratio && <div style={{ position: 'absolute', left: x, width: w, top: base - h * p + t.space(2), textAlign: 'center', ...t.text('labelS', { latin: true }), color: hl ? t.c.onAccent : t.c.bg, opacity: rp * (h * p > t.px(60) ? 1 : 0) }}>{ratio}</div>}
    </>
  );
}

function Squares({ steps, unit, currency, title, stepMs = 1600, at, box }: ScaleLadderProps) {
  const t = useVideo(); const frame = useCurrentFrame(); const start = useStart(at, 200); const b = useBox(box ?? { y: 160, h: 760 });
  const starts = useStepStarts(steps, start, stepMs);
  const sides = steps.map((s) => Math.sqrt(Math.max(s.value, 0))); // area-true: side ∝ √value
  // Zoom: the view fits the largest square landed so far; eases between steps.
  const zoomMs = tokens.motion.duration.slow + 300;
  let fit = sides[0];
  steps.forEach((_, i) => { if (frame >= starts[i] && i) { const q = t.ease.standard(Math.min(1, (frame - starts[i]) / t.ms(zoomMs))); fit = fit + (sides[i] - fit) * q; } });
  const area = Math.min(b.h - t.px(40), b.w * 0.55); const k = area / fit; // px per unit side
  const ox = b.x; const oy = b.y + b.h; // bottom-left anchor
  const tt = useProgress(start - t.ms(200), tokens.motion.duration.base);
  const cur = steps.reduce((c, _, i) => (frame >= starts[i] ? i : c), 0);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {title && <div style={{ position: 'absolute', left: b.x, top: b.y - t.px(60), ...t.text('label'), color: t.c.ink2, opacity: tt }}>{title}</div>}
      {/* Biggest at the back so every smaller square stays visible inside it. */}
      {steps.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => <Square key={i} side={sides[i] * k} x={ox} y={oy} start={starts[i]} current={i === cur} highlight={!!s.highlight} />)}
      {/* Readout for the current step (and the one before, for scale). */}
      <div style={{ position: 'absolute', left: b.x + area + t.space(6), top: b.y, width: b.w - area - t.space(6), height: b.h, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.space(4) }}>
        {steps.map((s, i) => {
          const vis = frame >= starts[i] && i >= cur - 1;
          if (!vis) return null;
          return <SquareReadout key={i} s={s} start={starts[i]} current={i === cur} text={stepText(s, scriptLang(t.lang), unit, currency)} ratio={i ? ratioText(steps[i - 1].value, s.value, scriptLang(t.lang)) : ''} />;
        })}
      </div>
    </div>
  );
}

function Square({ side, x, y, start, current, highlight }: { side: number; x: number; y: number; start: number; current: boolean; highlight: boolean }) {
  const t = useVideo(); const frame = useCurrentFrame(); const p = useProgress(start, tokens.motion.duration.slow, 'enter');
  const sz = side * (0.6 + 0.4 * p);
  if (sz < 0.5 || frame < start) return null;
  const hl = highlight || current;
  return <div style={{ position: 'absolute', left: x, top: y - sz, width: sz, height: sz, boxSizing: 'border-box', border: `${Math.max(1, Math.min(t.px(tokens.stroke.thin), sz / 6))}px solid ${hl ? t.c.accent : t.c.ink}`, background: current ? t.c.accentSoft : t.c.surface, opacity: p }} />;
}

function SquareReadout({ s, start, current, text, ratio }: { s: LadderStep; start: number; current: boolean; text: string; ratio: string }) {
  const t = useVideo(); const e = useEnter(start + t.ms(200));
  return (
    <div style={{ ...e, opacity: e.opacity * (current ? 1 : 0.45) }}>
      <div style={{ ...t.text('numberS'), fontSize: t.px(current ? 120 : 64), color: current ? t.c.accentText : t.c.ink, whiteSpace: 'nowrap' }}>{text}</div>
      <div style={{ ...t.text('h3'), color: t.c.ink }}>{s.label}{current && ratio ? <span style={{ ...t.text('label', { latin: true }), color: t.c.accentText, marginLeft: t.space(3) }}>{ratio}</span> : null}</div>
      {s.sub && current && <div style={{ ...t.text('body'), fontSize: t.px(44), color: t.c.ink2 }}>{s.sub}</div>}
    </div>
  );
}
