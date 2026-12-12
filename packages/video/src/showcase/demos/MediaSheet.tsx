// Media in the brand: one photo under each treatment, a sticker cutout and a GIF, on a chosen ground. Still/clip
// ShowcaseMedia. The sample files in public/showcase/media are generated placeholders, not real photos.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { VideoProvider, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { Photo, Cutout, Gif } from '../../video-core/media/components.tsx';
import type { GroundName } from '../../video-core/grounds.ts';
import type { Treatment } from '../../video-core/media/treatments.ts';

export function MediaSheet({ ground = 'paper' }: { ground?: GroundName }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  return <VideoProvider ground={ground} lang="en"><Ground drift={false} /><Body /></VideoProvider>;
}

const ROW: Treatment[] = ['none', 'mono', 'duotone', 'accent', 'print'];

function Body() {
  const t = useVideo();
  const w = 300, gap = 36, x0 = 120;
  return (
    <>
      <div style={{ position: 'absolute', left: t.safe.x, top: t.px(70), ...t.text('label'), color: t.c.ink2 }}>
        <span style={{ color: t.c.accentText }}>●</span> media · {t.ground}
      </div>
      {ROW.map((tr, i) => (
        <React.Fragment key={tr}>
          <Photo at={-5000} src="showcase/media/sample-photo.jpg" treatment={tr} frame="card" kenBurns={false} rotate={0} box={{ x: x0 + i * (w + gap), y: 170, w, h: 220 }} credit={i === 1 ? 'Sample · CC0' : undefined} />
          <div style={{ position: 'absolute', left: t.px(x0 + i * (w + gap)), top: t.px(408), ...t.text('labelS', { latin: true }), color: t.c.ink3 }}>{tr}</div>
        </React.Fragment>
      ))}
      <Photo at={-5000} src="showcase/media/sample-photo.jpg" treatment="duotone" frame="sticker" rotate={-3} kenBurns={false} box={{ x: 120, y: 520, w: 560, h: 380 }} />
      <Cutout at={-5000} src="showcase/media/sample-cutout.png" treatment="mono" box={{ x: 760, y: 500, w: 460, h: 460 }} rotate={4} />
      <Gif at={-5000} src="showcase/media/sample-loop.gif" treatment="mono" frame="card" box={{ x: 1300, y: 540, w: 480, h: 360 }} credit="Loop · sample" />
    </>
  );
}
