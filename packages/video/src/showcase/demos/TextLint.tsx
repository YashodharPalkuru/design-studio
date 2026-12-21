// Scene lint (scripts/lint-scenes.mjs): after a frame is drawn, measure every visible piece of text in it and log the
// boxes, so a script can catch text cut by the frame, labels on top of each other and type under 40 px without a person
// looking. Text inside data-lint="backdrop" (a map sheet under a veil, running off the frame on purpose) is left out.
// Only mounted when the ShowcaseStyle render asks for it (`lint`); it never changes the picture.
import React, { useEffect, useRef, useState } from 'react';
import { continueRender, delayRender } from 'remotion';

export type LintBox = { text: string; x: number; y: number; w: number; h: number; size: number; group: string; rot?: number };

const visible = (el: Element) => {
  let op = 1;
  for (let e: Element | null = el; e && e.tagName !== 'BODY'; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
    op *= Number(cs.opacity || 1) * Number(e.getAttribute('opacity') ?? 1) * Number(e.getAttribute('fill-opacity') ?? 1);
  }
  return op;
};

export const TextLint: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [handle] = useState(() => delayRender('text lint'));
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => {
      const root = ref.current, out: LintBox[] = [];
      if (root) {
        const base = root.getBoundingClientRect();
        const k = 1920 / (base.width || 1920);
        // SVG text: one box per <text>; its size is the font size times the on-screen scale. Mirrored copies (a reflection) are skipped.
        root.querySelectorAll('text').forEach((t) => {
          const s = (t.textContent ?? '').trim(); if (!s || visible(t) < 0.35 || t.closest('[data-lint="backdrop"]')) return;
          const m = (t as SVGGraphicsElement).getScreenCTM(); if (!m || m.d < 0) return;
          const r = t.getBoundingClientRect(); if (!r.width || !r.height) return;
          const size = parseFloat(getComputedStyle(t).fontSize || '0') * Math.hypot(m.b, m.d) * k;
          out.push({ text: s.slice(0, 40), x: (r.left - base.left) * k, y: (r.top - base.top) * k, w: r.width * k, h: r.height * k, size, group: t.parentElement?.closest('g[id],svg')?.id ?? '', rot: Math.atan2(m.b, m.a) });
        });
        // HTML text inside foreignObject: the innermost elements that hold text directly.
        root.querySelectorAll('foreignObject div, foreignObject span').forEach((d) => {
          const own = Array.from(d.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? '').join('').trim();
          if (!own || visible(d) < 0.35) return;
          const r = d.getBoundingClientRect(); if (!r.width || !r.height) return;
          const fo = d.closest('foreignObject') as SVGGraphicsElement | null, m = fo?.getScreenCTM();
          const size = parseFloat(getComputedStyle(d).fontSize || '0') * (m ? Math.hypot(m.b, m.d) : 1) * k;
          out.push({ text: own.slice(0, 40), x: (r.left - base.left) * k, y: (r.top - base.top) * k, w: r.width * k, h: r.height * k, size, group: 'html' });
        });
      }
      console.log('TEXTLINT ' + JSON.stringify(out));
      continueRender(handle);
    }));
    return () => cancelAnimationFrame(id);
  }, [handle]);
  return <div ref={ref} style={{ position: 'absolute', inset: 0 }}>{children}</div>;
};
