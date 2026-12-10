import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { Label, Stage, fitLine, fitWords, useTheme } from './base.jsx';
import { highlight } from '../core/syntax.js';

export const wordCount = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

/** Words with one accent word. Text never enters the timestamp corner. */
function Words({ words, accent, size, maxWidth }) {
  const t = useTheme();
  const list = words.split(' ');
  const st = t.type['thumb-xl'];
  const fontSize = fitWords(words, st, maxWidth, size ?? st.fontSize);
  return (
    <div style={{ ...st, fontSize, maxWidth, color: t.color.ink }}>
      {list.map((w, i) => <span key={i} style={{ color: w === accent ? t.color.accentText : undefined }}>{w}{i < list.length - 1 ? ' ' : ''}</span>)}
    </div>
  );
}

function Motif({ box }) {
  const t = useTheme(); const c = t.color;
  if (t.motif === 'dot-grid') {
    const n = 7, gap = box.width / n;
    return (
      <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.width, height: box.width }}>
        {Array.from({ length: n * n }, (_, i) => {
          const x = i % n, y = Math.floor(i / n); const d = Math.hypot(x - 3, y - 3);
          const on = d < 3.2; const size = on ? gap * (0.78 - d * 0.1) : gap * 0.14;
          return <div key={i} style={{ position: 'absolute', left: x * gap + (gap - size) / 2, top: y * gap + (gap - size) / 2, width: size, height: size, borderRadius: '50%', background: x === 3 && y === 3 ? c.accent : on ? c.ink : c.lineStrong, opacity: on ? 1 - d * 0.18 : 0.6 }} />;
        })}
      </div>
    );
  }
  const s = box.width;
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: s, height: s }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: t.motif === 'rule' ? s * 0.18 : '50%', background: c.accentSoft }} />
      <div style={{ position: 'absolute', left: s * 0.18, top: s * 0.18, width: s * 0.64, height: s * 0.64, borderRadius: '50%', background: c.accent }} />
      <div style={{ position: 'absolute', left: s * 0.08, right: s * 0.08, top: s * 0.5 - t.px(6), height: t.px(12), background: c.bg }} />
    </div>
  );
}

/**
 * 1280x720 design (render at scale 3 for 3840x2160). variant: words | number | code.
 * words: 2 to 4 words. image: optional cut-out photo (PNG with transparency) on the right.
 */
export function Thumbnail({ variant = 'words', kicker, words, accent, number, code, lang = 'js', image, guides }) {
  const t = useTheme(); const W = t.frame.width, H = t.frame.height; const r = t.safe.title;
  if (words && (wordCount(words) < 2 || wordCount(words) > 4)) console.warn(`Thumbnail: "${words}" has ${wordCount(words)} words; use 2 to 4.`);
  const right = { x: W * 0.58, y: H * 0.14, width: W * 0.34 };
  const leftW = W * 0.54;
  return (
    <Stage guides={guides}>
      <AbsoluteFill>
        <div style={{ position: 'absolute', left: r.x, top: r.y, width: leftW, height: H * 0.84 - r.y, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: t.px(28) }}>
          {kicker && <Label color={t.color.accentText} style={t.type['thumb-label']}>{kicker}</Label>}
          {variant === 'number' && <div style={{ ...t.type['thumb-xl'], fontSize: fitLine(number, t.type['thumb-xl'], leftW, t.px(360)), lineHeight: 0.9, color: t.color.accentText, whiteSpace: 'nowrap' }}>{number}</div>}
          {words && <Words words={words} accent={accent} size={variant === 'number' ? t.type['thumb-xl'].fontSize * 0.72 : undefined} maxWidth={leftW} />}
        </div>
        {variant === 'code' ? (
          <div style={{ position: 'absolute', left: W * 0.6, top: H * 0.16, width: W * 0.36, background: t.color.codeBg, borderRadius: t.radius.lg, padding: t.px(36), border: t.dark ? `${t.px(3)}px solid ${t.color.line}` : 'none', transform: 'rotate(-3deg)' }}>
            {highlight(code, lang).map((line, i, all) => (
              <div key={i} style={{ fontFamily: t.font.mono, fontSize: fitLine(code.split('\n').reduce((a, b) => (b.length > a.length ? b : a), ''), { fontFamily: t.font.mono, fontSize: t.px(54) }, W * 0.36 - t.px(72), t.px(54)), lineHeight: 1.35, whiteSpace: 'pre' }}>
                {line.map((tok, j) => <span key={j} style={{ color: t.color.syntax[tok.type] }}>{tok.text}</span>)}{line.length ? '' : ' '}
              </div>
            ))}
          </div>
        ) : image ? (
          <Img src={image} style={{ position: 'absolute', right: W * 0.02, bottom: 0, height: H * 0.95, objectFit: 'contain' }} />
        ) : <Motif box={right} />}
      </AbsoluteFill>
    </Stage>
  );
}
