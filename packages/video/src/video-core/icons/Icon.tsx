import React from 'react';
import tokens from '../tokens.ts';
import { useBit, useProgress, useStart, type At } from '../context.tsx';
import { ICONS, parsePart } from './library.ts';

export type IconTone = 'ink' | 'muted' | 'accent' | 'inverse';

/**
 * Line-art object from the Bit Explorer library. x, y = centre in 1080-reference px; size = box edge in the same units.
 * draw: strokes draw themselves over `ms`, then dots and fills fade in. accent: false turns the red part to ink.
 */
export function Icon({ name, x, y, size = 160, tone = 'ink', accent = true, draw = true, at, ms = tokens.motion.duration.draw, inline }: { name: string; x?: number; y?: number; size?: number; tone?: IconTone; accent?: boolean; draw?: boolean; at?: At; ms?: number; inline?: boolean }) {
  const t = useBit(); const start = useStart(at, 0);
  const p = useProgress(start, draw ? ms : tokens.motion.duration.base, draw ? 'draw' : 'enter');
  const def = ICONS[name];
  if (!def) throw new Error(`Icon "${name}" is not in the library`);
  const ink = tone === 'muted' ? t.c.ink2 : tone === 'accent' ? t.c.accent : tone === 'inverse' ? t.c.bg : t.c.ink;
  const red = accent ? t.c.accentText : ink;
  const S = t.px(size);
  // Stroke 3 at 48 units; keep it near Monodot's 4–6 px video stroke at common sizes.
  const sw = Math.max(2.2, Math.min(4, (t.px(tokens.stroke.base) * 48) / S));
  const parts = def.parts.map(parsePart);
  const svg = (
    <svg viewBox="0 0 48 48" width={S} height={S} style={{ overflow: 'visible', display: 'block' }} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {parts.map((pt, i) => {
        const col = pt.accent ? red : ink; const Tag = pt.tag as any;
        const solid = pt.filled;
        const stroke = solid && pt.dot ? 'none' : col;
        const drawn = draw && !solid ? { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - Math.min(1, p * 1.05) } : {};
        const fade = solid || !draw ? Math.min(1, Math.max(0, draw ? (p - 0.6) / 0.4 : p)) : 1;
        return <Tag key={i} {...pt.attrs} {...drawn} transform={pt.transform} fill={solid ? col : 'none'} stroke={stroke} opacity={fade} />;
      })}
    </svg>
  );
  if (inline) return svg;
  return <div style={{ position: 'absolute', left: t.px(x ?? 960) - S / 2, top: t.px(y ?? 540) - S / 2, width: S, height: S }}>{svg}</div>;
}
