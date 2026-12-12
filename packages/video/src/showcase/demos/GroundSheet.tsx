// One ground per still: the same card, number and label on each, so grounds can be compared. Still ShowcaseGround.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { VideoProvider, OnCard, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { Photo } from '../../video-core/media/components.tsx';
import { grounds, canonicalGround, type GroundName } from '../../video-core/grounds.ts';

export function GroundSheet({ ground = 'paper' }: { ground?: GroundName }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  return <VideoProvider ground={ground} lang="en"><Ground drift={false} grain={ground === 'paper'} />{ground === 'photo' && <PhotoBack />}<Body /></VideoProvider>;
}

function Body() {
  const t = useVideo(); const g = t.ground ?? 'light';
  return (
    <>
      <div style={{ position: 'absolute', left: t.safe.x, top: t.px(96), ...t.text('label'), color: t.c.ink2 }}>
        <span style={{ color: t.c.accentText }}>●</span> ground · {g}
      </div>
      <div style={{ position: 'absolute', left: t.safe.x, top: t.px(250), ...t.text('number'), color: t.c.ink }}>
        2<span style={{ color: t.c.accentText }}>0</span>35
      </div>
      <OnCard><Card g={g} /></OnCard>
    </>
  );
}

/** Inside <OnCard>: on the red field this is the white card palette. */
function Card({ g }: { g: GroundName }) {
  const t = useVideo();
  return (
    <div style={{ position: 'absolute', right: t.safe.x, top: t.px(285), width: t.px(700), maxHeight: t.px(660), boxSizing: 'border-box', background: t.c.surface, borderRadius: t.px(28), padding: t.px(40), boxShadow: t.shadow.float }}>
      <div style={{ ...t.text('keyword'), color: t.c.ink }}>Card on {g}</div>
      <div style={{ ...t.text('body'), color: t.c.ink2, marginTop: t.px(16), display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{(grounds[canonicalGround(g) as keyof typeof grounds] as { use: string }).use}</div>
      <div style={{ marginTop: t.px(28), display: 'inline-block', background: t.c.accent, color: t.c.onAccent, borderRadius: 999, padding: `${t.px(10)}px ${t.px(32)}px`, ...t.text('caption') }}>signal</div>
    </div>
  );
}

/** The photo ground is a treated full-bleed image with a scrim on the text side. */
function PhotoBack() {
  const t = useVideo();
  return (
    <>
      <Photo at={-5000} src="showcase/media/sample-photo.jpg" treatment="mono" frame="bleed" kenBurns={false} />
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${t.c.bg}E6 0%, ${t.c.bg}99 45%, ${t.c.bg}00 75%)` }} />
    </>
  );
}
