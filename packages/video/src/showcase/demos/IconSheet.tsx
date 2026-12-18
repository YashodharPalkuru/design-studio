import type { GroundName } from '../../video-core/grounds.ts';
// Contact sheet: every icon in the library, grouped by category. Still composition ShowcaseIcons.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { VideoProvider, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { CATEGORIES, ICONS } from '../../video-core/icons/library.ts';
import { Icon } from '../../video-core/icons/Icon.tsx';

export function IconSheet({ ground = 'light', page = 0 }: { ground?: GroundName; page?: number }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  return <VideoProvider ground={ground} lang="en"><Ground drift={false} /><Body page={page} /></VideoProvider>;
}

const PAGES: (typeof CATEGORIES[number])[][] = [['electronics', 'computing'], ['mechanical', 'civil'], ['energy', 'transport', 'science'], ['data']];

function Body({ page }: { page: number }) {
  const t = useVideo(); const cats = PAGES[page] ?? PAGES[0];
  const total = Object.keys(ICONS).length;
  const cols = 14, cw = 128, ch = 118, x0 = 70; let y = 110;
  const blocks = cats.map((cat) => {
    const names = Object.keys(ICONS).filter((n) => ICONS[n].cat === cat);
    const top = y; const rows = Math.ceil(names.length / cols); y += 46 + rows * ch;
    return { cat, names, top };
  });
  return (
    <>
      <div style={{ position: 'absolute', left: t.px(70), top: t.px(36), ...t.text('labelS'), color: t.c.ink2 }}>Icons · {total} · 48 grid · stroke 3 · one red part · {page + 1}/{PAGES.length} · {t.ground}</div>
      {blocks.map(({ cat, names, top }) => (
        <React.Fragment key={cat}>
          <div style={{ position: 'absolute', left: t.px(x0), top: t.px(top), ...t.text('labelS'), fontSize: t.px(24), color: t.c.accentText }}>{cat} · {names.length}</div>
          {names.map((n, i) => {
            const cx = x0 + (i % cols) * cw + cw / 2, cy = top + 40 + Math.floor(i / cols) * ch + 44;
            return (
              <React.Fragment key={n}>
                <Icon name={n} x={cx} y={cy} size={64} draw={false} at={-5000} />
                <div style={{ position: 'absolute', left: t.px(cx - cw / 2), width: t.px(cw), top: t.px(cy + 38), textAlign: 'center', fontFamily: t.font.mono, fontSize: t.px(15), color: t.c.ink2, whiteSpace: 'nowrap', overflow: 'hidden' }}>{n}</div>
              </React.Fragment>
            );
          })}
        </React.Fragment>
      ))}
    </>
  );
}
