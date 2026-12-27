// Scene lint (scripts/lint-scenes.mjs): after a frame is drawn, measure every visible piece of text in it and log the
// boxes, so a script can catch text cut by the frame, labels on top of each other and type under 40 px without a person
// looking. Text inside data-lint="backdrop" (a map sheet under a veil, running off the frame on purpose) is left out.
// Only mounted when the ShowcaseStyle render asks for it (`lint`); it never changes the picture.
import React, { useEffect, useRef, useState } from 'react';
import { continueRender, delayRender } from 'remotion';

export type LintBox = { text: string; x: number; y: number; w: number; h: number; size: number; group: string; rot?: number; /** share of the box inside every clip-path around it (1: not clipped) */ clip?: number; /** letter spacing as a share of the font size */ track?: number; /** the whole string (text is cut to 40 characters) */ full?: string };

/** The share of a text box left showing by the url(#id) clip paths around it: a card that clips its own title cuts it
 *  the same as the frame edge would. A clip's shapes are measured in the space of the element it is set on. */
const clipShare = (t: Element, r: DOMRect) => {
  let share = 1;
  for (let e: Element | null = t; e && e.tagName.toLowerCase() !== 'foreignobject' && e.tagName !== 'BODY'; e = e.parentElement) {
    const ref = /url\(["']?#([^"')]+)["']?\)/.exec(e.getAttribute('clip-path') ?? '')?.[1];
    const cp = ref ? document.getElementById(ref) : null;
    if (!cp || cp.getAttribute('clipPathUnits') === 'objectBoundingBox') continue;
    const m = (e as SVGGraphicsElement).getScreenCTM?.(); if (!m) continue;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    cp.querySelectorAll('rect,circle,ellipse,path,polygon').forEach((g) => {
      const b = (g as SVGGraphicsElement).getBBox(), gm = (g as SVGGraphicsElement).transform?.baseVal?.consolidate()?.matrix;
      for (const [px, py] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
        const lx = gm ? gm.a * px + gm.c * py + gm.e : px, ly = gm ? gm.b * px + gm.d * py + gm.f : py;
        const sx = m.a * lx + m.c * ly + m.e, sy = m.b * lx + m.d * ly + m.f;
        x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
      }
    });
    if (!isFinite(x0)) continue;
    const iw = Math.max(0, Math.min(r.right, x1) - Math.max(r.left, x0)), ih = Math.max(0, Math.min(r.bottom, y1) - Math.max(r.top, y0));
    share = Math.min(share, (iw * ih) / (r.width * r.height || 1));
  }
  return share;
};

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
          const tcs = getComputedStyle(t), fs = parseFloat(tcs.fontSize || '0'), size = fs * Math.hypot(m.b, m.d) * k;
          const track = fs ? (parseFloat(tcs.letterSpacing) || 0) / fs : 0;
          out.push({ text: s.slice(0, 40), x: (r.left - base.left) * k, y: (r.top - base.top) * k, w: r.width * k, h: r.height * k, size, group: t.parentElement?.closest('g[id],svg')?.id ?? '', rot: Math.atan2(m.b, m.a), clip: clipShare(t, r), track, full: s.slice(0, 200) });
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
        // A shape under a filter whose region is set by its own box (the default, objectBoundingBox) draws nothing when
        // that box is flat: a straight horizontal or vertical line with a glow vanishes. Logged as a 'flat' box.
        root.querySelectorAll('[filter]').forEach((el) => {
          const id = /url\(["']?#([^"')]+)["']?\)/.exec(el.getAttribute('filter') ?? '')?.[1], fl = id ? document.getElementById(id) : null;
          if (!fl || fl.getAttribute('filterUnits') === 'userSpaceOnUse' || visible(el) < 0.35 || !el.querySelector('*') && el.tagName.toLowerCase() === 'g') return; // an empty group draws nothing anyway
          const b = (el as SVGGraphicsElement).getBBox?.(); if (!b || (b.width >= 0.5 && b.height >= 0.5)) return;
          out.push({ text: `${el.tagName.toLowerCase()} #${id}`, x: 0, y: 0, w: 0, h: 0, size: 0, group: 'flat' });
        });
      }
      console.log('TEXTLINT ' + JSON.stringify(out));
      continueRender(handle);
    }));
    return () => cancelAnimationFrame(id);
  }, [handle]);
  return <div ref={ref} style={{ position: 'absolute', inset: 0 }}>{children}</div>;
};
