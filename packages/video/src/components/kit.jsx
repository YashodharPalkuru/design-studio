import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, Label, M, Rise, fitLine, fitWords, progress, useEnvelope, useMs, useTheme } from './base.jsx';
import { highlight, sliceLines, charCount } from '../core/syntax.js';
import { wrapCaption, langOf } from '../core/captions.js';
import { formatINR, formatCompactINR, formatNumberIN, formatPercent } from '../../../react/src/india.js';

const fmt = (kind, v) => ({ inr: (x) => formatINR(x, { fractionDigits: 0 }), 'inr-compact': formatCompactINR, percent: (x) => formatPercent(x, { digits: 0 }), ms: (x) => `${formatNumberIN(Math.round(x), { decimals: 0 })} ms`, x: (x) => `${x.toFixed(1)}×` }[kind] || ((x) => formatNumberIN(Math.round(x), { decimals: 0 })))(v);

const warned = new Set();

/** ₹ spacing in Space Grotesk is fixed in the font file itself (packages/react/fonts, tools/fonts/patch-rupee.py), which
 *  sync-brands copies here, so no extra margin. A brand whose display face still crowds ₹ can use formatINR's hairSpace option. */
const Rupee = ({ text }) => text;

/** Accent bar that grows from the left: the shared "signal" across components. */
function Bar({ p, width, height, color }) {
  const t = useTheme();
  return <div style={{ width: width ?? t.px(96), height: height ?? Math.max(2, t.px(8)), background: color || t.color.accent, transform: `scaleX(${p})`, transformOrigin: 'left', borderRadius: t.px(4) }} />;
}

/** Intro / section title. 2.4 s envelope by default. */
export function TitleCard({ kicker, title, subtitle, hold }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const env = useEnvelope({ ...M.pattern.intro }, hold ? { hold } : undefined);
  const out = env.exit(f);
  const r = t.safe.content;
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.px(28) }}>
        <Bar p={progress(f, 0, ms(M.duration.slow), EASE.enter)} />
        {kicker && <Rise delay={ms(100)}><Label color={t.color.accentText}>{kicker}</Label></Rise>}
        <Rise delay={ms(200)}><div style={{ ...t.type['display-l'], fontSize: fitWords(title, t.type['display-l'], r.width), color: t.color.ink, maxWidth: r.width }}>{title}</div></Rise>
        {subtitle && <Rise delay={ms(360)}><div style={{ ...t.type.title, color: t.color.ink2, maxWidth: r.width * 0.8 }}>{subtitle}</div></Rise>}
      </div>
    </AbsoluteFill>
  );
}

/** Name + role over footage. Bottom-left, inside title safe; on Shorts above the YouTube UI. */
export function LowerThird({ name, role }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const env = useEnvelope(M.pattern['lower-third']);
  const r = t.safe.content; const p = env.enter(f); const out = env.exit(f);
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y + r.height, transform: `translateY(-100%) translateX(${-(1 - p) * t.px(M.distance.slide) - out * t.px(24)}px)`, opacity: p * (1 - out) }}>
      <div style={{ display: 'flex', alignItems: 'stretch', background: t.color.surface, borderRadius: t.radius.md, overflow: 'hidden', boxShadow: t.dark ? 'none' : `0 ${t.px(8)}px ${t.px(32)}px ${t.color.ink}1f` }}>
        <div style={{ width: t.px(10), background: t.color.accent, transform: `scaleY(${p})`, transformOrigin: 'bottom' }} />
        <div style={{ padding: `${t.px(22)}px ${t.px(36)}px ${t.px(24)}px ${t.px(30)}px` }}>
          <div style={{ ...t.type.heading, color: t.color.ink }}>{name}</div>
          {role && <Label style={{ marginTop: t.px(8) }}>{role}</Label>}
        </div>
      </div>
    </div>
  );
}

/** Chapter break: "02 / 05" + title + progress dots. Matches YouTube chapter titles in the description. */
export function ChapterMarker({ index, total, title }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const env = useEnvelope(M.pattern.chapter);
  const r = t.safe.content; const out = env.exit(f);
  const num = (n) => String(n).padStart(2, '0');
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.px(32) }}>
        <Rise><div style={{ display: 'flex', alignItems: 'center', gap: t.px(20) }}>
          {Array.from({ length: total }, (_, i) => {
            const on = progress(f, ms(150) + i * ms(M.duration.stagger), ms(M.duration.quick), EASE.enter);
            const dot = t.px(i + 1 === index ? 22 : 14);
            return <div key={i} style={{ width: dot, height: dot, borderRadius: '50%', background: i + 1 === index ? t.color.accent : i + 1 < index ? t.color.ink2 : t.color.lineStrong, opacity: on, transform: `scale(${0.4 + 0.6 * on})` }} />;
          })}
          <Label style={{ marginLeft: t.px(12) }}>{`Chapter ${num(index)} / ${num(total)}`}</Label>
        </div></Rise>
        <Rise delay={ms(120)}><div style={{ ...t.type['display-l'], fontSize: fitWords(title, t.type['display-l'], r.width) }}>{title}</div></Rise>
      </div>
    </AbsoluteFill>
  );
}

/** Code panel with file tab, line numbers, type-on and line highlight. Max ~14 lines at 1080p. */
export function CodeBlock({ code, lang = 'js', file, highlightLines = [], typeOn = true, startAt = 0, maxTypeMs = 3500 }) {
  const t = useTheme(); const f = useCurrentFrame(); const { fps } = useVideoConfig(); const ms = useMs();
  const lines = useMemo(() => highlight(code.replace(/\n$/, ''), lang), [code, lang]);
  const total = charCount(lines);
  // Type at the token pace, but never longer than maxTypeMs: viewers need the rest of the scene to read.
  const cps = Math.max(M.pattern['type-on']['chars-per-second'], total / (maxTypeMs / 1000));
  const shown = typeOn ? Math.floor(Math.max(0, f - startAt) / fps * cps) : total;
  const vis = sliceLines(lines, shown);
  const done = shown >= total;
  const hp = done ? progress(f, startAt + Math.ceil(total / cps * fps) + ms(300), ms(M.duration.base), EASE.enter) : 0;
  const c = t.color; const r = t.safe.content;
  // Shrink to fit the longest line, but never below the code floor: past that, shorten the snippet.
  const longest = code.split('\n').reduce((a, b) => (b.length > a.length ? b : a), '');
  const fitted = fitLine(longest, t.type.code, r.width - t.px(80 + 104), t.type.code.fontSize);
  const floor = t.px(t.tokens['type-min'].code);
  if (fitted < floor && !warned.has(longest) && warned.add(longest)) console.warn(`CodeBlock: "${longest.trim()}" is too long for this frame at ${floor}px; break the line.`);
  const s = { ...t.type.code, fontSize: Math.max(floor, fitted) };
  const lh = s.fontSize * s.lineHeight;
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', alignItems: 'center' }}>
      <Rise style={{ width: '100%' }}>
        <div style={{ background: c.codeBg, borderRadius: t.radius.lg, padding: `${t.px(28)}px ${t.px(40)}px ${t.px(40)}px`, border: t.dark ? `${Math.max(1, t.px(2))}px solid ${c.line}` : 'none' }}>
          {file && <Label style={{ marginBottom: t.px(20), color: c.ink2 }}>{file}</Label>}
          <div style={{ fontFamily: s.fontFamily, fontSize: s.fontSize, lineHeight: `${lh}px`, position: 'relative', minHeight: lh * lines.length }}>
            {lines.map((_, i) => highlightLines.includes(i + 1) && <div key={`h${i}`} style={{ position: 'absolute', left: -t.px(40), right: -t.px(40), top: i * lh, height: lh, background: c.codeHighlight, opacity: hp, borderLeft: `${t.px(6)}px solid ${c.accent}` }} />)}
            {lines.map((_, i) => (
              <div key={i} style={{ display: 'flex', position: 'relative', height: lh, whiteSpace: 'pre' }}>
                <span style={{ width: t.px(72), color: c.syntax.comment, opacity: 0.8, flex: 'none', textAlign: 'right', marginRight: t.px(32) }}>{i + 1}</span>
                <span>{(vis[i] || []).map((tok, j) => <span key={j} style={{ color: c.syntax[tok.type] }}>{tok.text}</span>)}
                  {!done && i === vis.length - 1 && <span style={{ display: 'inline-block', width: '0.55em', height: '1.1em', verticalAlign: 'text-bottom', background: c.accent, opacity: Math.floor(f / (fps / 4)) % 2 ? 0.2 : 1 }} />}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Rise>
    </div>
  );
}

/** Terminal: commands type on, output appears line by line. lines: [{cmd}] or [{out}]. */
export function Terminal({ lines, title = 'terminal', startAt = 0 }) {
  const t = useTheme(); const f = useCurrentFrame(); const { fps } = useVideoConfig(); const ms = useMs();
  const c = t.color; const s = t.type.code; const r = t.safe.content;
  const cps = M.pattern['type-on']['chars-per-second'];
  let clock = startAt + ms(300); const rows = [];
  for (const l of lines) {
    if (l.cmd != null) { const n = Math.max(0, Math.floor((f - clock) / fps * cps)); rows.push({ ...l, text: l.cmd.slice(0, n), on: f >= clock, typing: n < l.cmd.length && f >= clock }); clock += Math.ceil(l.cmd.length / cps * fps) + ms(250); }
    else { rows.push({ ...l, text: l.out, on: f >= clock }); clock += ms(120); }
  }
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', alignItems: 'center' }}>
      <Rise style={{ width: '100%' }}>
        <div style={{ background: t.dark ? '#00000066' : c.inverse, borderRadius: t.radius.lg, overflow: 'hidden', border: `${Math.max(1, t.px(2))}px solid ${t.dark ? c.line : c.inverse}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: t.px(12), padding: `${t.px(18)}px ${t.px(28)}px`, borderBottom: `${Math.max(1, t.px(2))}px solid ${t.dark ? c.line : '#ffffff22'}` }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ width: t.px(16), height: t.px(16), borderRadius: '50%', background: t.dark ? c.lineStrong : '#ffffff55' }} />)}
            <Label style={{ marginLeft: t.px(16), color: t.dark ? c.ink2 : '#ffffffb3', fontSize: t.px(32) }}>{title}</Label>
          </div>
          <div style={{ padding: `${t.px(28)}px ${t.px(36)}px ${t.px(36)}px`, fontFamily: s.fontFamily, fontSize: s.fontSize, lineHeight: s.lineHeight, whiteSpace: 'pre-wrap', minHeight: lines.length * s.fontSize * s.lineHeight }}>
            {rows.map((row, i) => (
              <div key={i} style={{ opacity: row.on ? 1 : 0, color: row.cmd != null ? (t.dark ? c.ink : c.onInverse) : (t.dark ? c.ink2 : c.onInverse + 'c0') }}>
                {row.cmd != null && <span style={{ color: t.dark ? c.accentText : c.onInverse, opacity: t.dark ? 1 : 0.6 }}>$ </span>}{row.text}
                {row.typing && <span style={{ display: 'inline-block', width: '0.55em', height: '1.1em', verticalAlign: 'text-bottom', background: c.accent }} />}
              </div>
            ))}
          </div>
        </div>
      </Rise>
    </div>
  );
}

/** Pull quote. Words reveal in order (reading pace), attribution last. */
export function Quote({ text, by }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const words = text.split(' '); const r = t.safe.content;
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.px(40) }}>
      <div style={{ ...t.type['display-l'], fontFamily: t.font.sans, fontWeight: 500, color: t.color.accent, lineHeight: 0.8, height: t.px(64), opacity: progress(f, 0, ms(M.duration.base), EASE.enter) }}>“</div>
      <div style={{ ...t.type.title, fontSize: t.px(t.frame.vertical ? 84 : 88), color: t.color.ink, maxWidth: r.width * (t.frame.vertical ? 1 : 0.85) }}>
        {words.map((w, i) => { const p = progress(f, ms(150) + i * ms(M.duration.stagger * 1.5), ms(M.duration.base), EASE.enter); return <span key={i} style={{ opacity: 0.12 + 0.88 * p }}>{w} </span>; })}
      </div>
      {by && <Rise delay={ms(150) + words.length * ms(M.duration.stagger * 1.5)}><Label>— {by}</Label></Rise>}
    </div>
  );
}

/** Big number that counts up. format: inr | inr-compact | percent | ms | x | number. */
export function StatReveal({ value, from = 0, format = 'number', label, note, align = 'left' }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const p = progress(f, ms(200), ms(M.pattern.stat.count), EASE.count);
  const v = from + (value - from) * p; const r = t.safe.content;
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start', textAlign: align, gap: t.px(24) }}>
      {label && <Rise><Label color={t.color.accentText}>{label}</Label></Rise>}
      <div style={{ ...t.type.stat, fontSize: fitLine(fmt(format, Math.max(value, from)), t.type.stat, r.width), color: t.color.ink, whiteSpace: 'nowrap' }}><Rupee text={fmt(format, v)} /></div>
      {note && <Rise delay={ms(M.pattern.stat.count)}><div style={{ ...t.type.body, color: t.color.ink2, maxWidth: r.width * 0.8 }}>{note}</div></Rise>}
    </div>
  );
}

/** Horizontal bars (labels stay readable on phones). One highlighted bar in accent, the rest mono. */
export function ChartReveal({ title, data, highlight: hi, format = 'number', unit }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const r = t.safe.content; const c = t.color; const ch = c.chart;
  const max = Math.max(...data.map((d) => d.value));
  const rowH = Math.min(t.px(120), (r.height - t.px(180)) / data.length);
  const labelW = t.frame.vertical ? 0 : r.width * 0.26;
  const barMax = r.width - labelW - t.px(260);
  return (
    <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <Rise><div style={{ ...t.type.heading, marginBottom: t.px(48) }}>{title}</div></Rise>
      {data.map((d, i) => {
        const p = progress(f, ms(300) + i * ms(M.pattern.chart.stagger), ms(M.pattern.chart.bar), EASE.enter);
        const isHi = i === hi; const w = Math.max(t.px(4), (d.value / max) * barMax * p);
        return (
          <div key={d.label} style={{ display: 'flex', flexDirection: t.frame.vertical ? 'column' : 'row', alignItems: t.frame.vertical ? 'flex-start' : 'center', height: t.frame.vertical ? undefined : rowH, marginBottom: t.frame.vertical ? t.px(28) : 0 }}>
            <div style={{ ...t.type.body, fontSize: t.px(48), width: labelW || undefined, color: isHi ? c.ink : c.ink2, flex: 'none' }}>{d.label}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: t.px(20) }}>
              <div style={{ width: w, height: rowH * 0.5, maxHeight: t.px(56), background: isHi ? ch.highlight : ch.mono['3'], borderRadius: t.px(6) }} />
              <div style={{ ...t.type.label, textTransform: 'none', letterSpacing: 0, fontSize: t.px(44), color: isHi ? c.accentText : c.ink2, opacity: p, whiteSpace: 'nowrap' }}>{fmt(format, d.value * p)}{unit ? ` ${unit}` : ''}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Outro for YouTube end screens: keeps the two video slots and the subscribe slot clear. */
export function EndScreen({ title = 'Watch next', line, handle }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const W = t.frame.width, H = t.frame.height; const e = t.tokens.safe['end-screen'];
  const slot = (k) => ({ position: 'absolute', left: e[k][0] * W, top: e[k][1] * H, width: e[k][2] * W, height: e[k][3] * H });
  const p = progress(f, 0, ms(M.pattern['end-screen'].in), EASE.enter);
  return (
    <AbsoluteFill style={{ opacity: p }}>
      <div style={{ position: 'absolute', left: t.safe.title.x, top: t.safe.title.y + t.px(20), right: t.safe.title.x }}>
        <Label color={t.color.accentText}>{title}</Label>
        {line && <div style={{ ...t.type.heading, marginTop: t.px(16) }}>{line}</div>}
      </div>
      {['video-1', 'video-2'].map((k, i) => <div key={k} style={{ ...slot(k), borderRadius: t.radius.md, border: `${Math.max(2, t.px(3))}px dashed ${t.color.lineStrong}`, opacity: progress(f, ms(200) + i * ms(120), ms(300), EASE.enter) }} />)}
      <div style={{ ...slot('subscribe'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: e.subscribe[3] * H * 0.9, height: e.subscribe[3] * H * 0.9, borderRadius: '50%', border: `${Math.max(2, t.px(3))}px solid ${t.color.accent}`, transform: `scale(${0.9 + 0.1 * Math.sin(f / 12)})` }} />
      </div>
      {handle && <Label style={{ position: 'absolute', left: t.safe.title.x, bottom: t.safe.title.y }}>{handle}</Label>}
    </AbsoluteFill>
  );
}

/** Burned-in captions (use on Shorts; for long videos upload the .srt instead). cues: [{start, end, text}] in ms. */
export function Captions({ cues }) {
  const t = useTheme(); const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const now = (f / fps) * 1000; const cue = cues.find((c) => now >= c.start && now < c.end);
  if (!cue) return null;
  const cap = t.tokens.caption; const hi = langOf(cue.text) === 'hi';
  const r = t.frame.vertical ? t.safe.content : t.safe.title;
  // 42 chars on 16:9; fewer where the frame is narrow (Shorts), from the caption size.
  const maxChars = Math.min(cap['max-chars-per-line'], Math.floor((r.width - t.px(cap['box-padding'][1] * 2)) / (t.type.caption.fontSize * (hi ? 0.62 : 0.52))));
  const lines = wrapCaption(cue.text, { maxChars, maxLines: cap['max-lines'] }) || [cue.text];
  const bottom = t.frame.vertical ? t.frame.height - (r.y + r.height) + t.px(24) : t.frame.height * cap.bottom;
  return (
    <div style={{ position: 'absolute', left: r.x, width: r.width, bottom, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: t.px(6) }} lang={hi ? 'hi' : 'en'}>
      {lines.map((l, i) => (
        <span key={i} style={{ ...t.type.caption, fontFamily: hi ? `'Noto Sans Devanagari', ${t.font.sans}` : t.font.sans, lineHeight: hi ? t.tokens['type-min']['devanagari-line-height'] : t.type.caption.lineHeight, letterSpacing: 0, whiteSpace: 'nowrap', color: t.color.captionInk, background: t.color.captionBg, padding: `${t.px(cap['box-padding'][0])}px ${t.px(cap['box-padding'][1])}px`, borderRadius: t.px(cap['box-radius']) }}>{l}</span>
      ))}
    </div>
  );
}

/** Dip to background between scenes (cut is the default; use this to mark a change of topic). */
export function Dip({ at }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const o = ms(M.pattern['transition-dip'].out), i = ms(M.pattern['transition-dip'].in);
  const v = f < at ? progress(f, at - o, o, EASE.exit) : 1 - progress(f, at, i, EASE.enter);
  return v > 0 ? <AbsoluteFill style={{ background: t.color.bg, opacity: v }} /> : null;
}

/** Accent wipe across the frame, centred on `at`. */
export function Wipe({ at }) {
  const t = useTheme(); const f = useCurrentFrame(); const ms = useMs();
  const half = ms(M.pattern['transition-wipe'].total / 2);
  const p = progress(f, at - half, half * 2, EASE.move);
  if (p <= 0 || p >= 1) return null;
  const W = t.frame.width;
  const x = -W + p * 2 * W;
  return <AbsoluteFill style={{ background: t.color.accent, transform: `translateX(${x}px)` }} />;
}
