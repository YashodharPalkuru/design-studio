// Burned-in captions driven by word timestamps. Styles: karaoke | build | standard (style.ts).
import React, { useMemo } from 'react';
import { AbsoluteFill, spring, useCurrentFrame } from 'remotion';
import tokens, { scriptLang } from '../tokens.ts';
import { useVideo } from '../context.tsx';
import { CAPTION_STYLE, captionBox, captionPalette, fontPx, type CaptionStyleName } from './style.ts';
import { activeIndex, pageOptions, paginate, type Word } from './paginate.ts';

/** words: seconds from the start of the enclosing Sequence (plan.words for a scene). */
export function Captions({ words, style: name = 'karaoke' }: { words: Word[]; style?: CaptionStyleName }) {
  const t = useVideo(); const frame = useCurrentFrame(); const sec = frame / t.fps;
  const format = t.vertical ? 'vertical' : 'landscape';
  const st = CAPTION_STYLE[name];
  const pages = useMemo(() => paginate(words, pageOptions(name, t.lang, format, t.width, t.height)), [words, name, t.lang, format, t.width, t.height]);
  const page = pages.find((p) => sec >= p.start && sec < p.end);
  if (!page) return null;
  const pal = captionPalette(t.mode); const box = captionBox(format, t.width, t.height);
  const size = fontPx(name, t.lang, t.s); const sc = tokens.script[scriptLang(t.lang)];
  const lh = t.lang === 'en' ? 1.25 : sc.bodyLineHeight;
  const k = activeIndex(page, sec);
  // build: lines are left-aligned in a box sized for the whole page, so words land in place and nothing re-centres.
  // Page enters with a short rise (fast token); the active word pops on the snappy spring.
  const pf = Math.round(page.start * t.fps); const enter = t.ease.enter(Math.min(1, (frame - pf) / t.ms(tokens.motion.duration.fast)));
  const flat = page.lines.flat(); let idx = 0;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: box.x, width: box.w, bottom: t.height - box.bottom, display: 'flex', justifyContent: 'center', opacity: enter, transform: `translateY(${(1 - enter) * t.px(16)}px)` }}>
        <div style={{
          background: pal.box, borderRadius: t.px(tokens.radius.md), padding: `${t.px(tokens.space[1] + 4)}px ${t.px(tokens.space[3])}px`, maxWidth: '100%',
          fontFamily: t.font.sans, fontSize: size, fontWeight: st.weight, lineHeight: lh, letterSpacing: t.lang === 'en' ? '-0.01em' : 0, textAlign: st.upcoming === 'hidden' ? 'left' : 'center', color: pal.ink,
        }}>
          {page.lines.map((line, li) => (
            <div key={li} style={{ whiteSpace: 'nowrap' }}>
              {line.map((w, wi) => {
                const i = idx++; const spoken = i <= k; const active = i === k && sec < (flat[i + 1]?.start ?? page.end);
                const wf = Math.round(w.start * t.fps);
                const pop = st.highlight === 'pill' && active ? spring({ frame: frame - wf, fps: t.fps, config: tokens.motion.spring.snappy }) : 1;
                const hidden = st.upcoming === 'hidden' && !spoken;
                const color = st.highlight === 'pill' && active ? pal.onPill : st.highlight === 'text' && active ? pal.activeText : st.upcoming === 'dim' && !spoken ? pal.upcoming : pal.ink;
                const appear = st.upcoming === 'hidden' ? t.ease.enter(Math.min(1, Math.max(0, (frame - wf) / t.ms(tokens.motion.duration.fast)))) : 1;
                return (
                  <React.Fragment key={wi}>
                    {wi > 0 && ' '}
                    <span style={{
                      position: 'relative', display: 'inline-block', color, opacity: hidden ? 0 : appear,
                      transform: st.upcoming === 'hidden' ? `translateY(${(1 - appear) * 0.15}em)` : undefined,
                    }}>
                      {st.highlight === 'pill' && active && (
                        <span style={{ position: 'absolute', inset: '0.02em -0.16em', background: pal.pill, borderRadius: t.px(tokens.radius.sm), transform: `scale(${0.85 + 0.15 * pop})`, zIndex: 0 }} />
                      )}
                      <span style={{ position: 'relative', zIndex: 1 }}>{w.text}</span>
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
}
