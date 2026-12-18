// The eight media layouts, one per still, each on the ground it suits. Still ShowcaseLayout (prop layout).
// Sample files in public/showcase/media are generated placeholders, not real photos.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { VideoProvider } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { MediaSplit, FullBleed, PortraitQuote, Callouts, Compare, CardRow, PhotoTimeline, PinBoard } from '../../video-core/layouts/index.tsx';
import type { GroundName } from '../../video-core/grounds.ts';

const P = 'showcase/media/';
const photo = { src: P + 'sample-photo.jpg' }; const obj = { src: P + 'sample-object.jpg' };
const AT = -5000; // stills show the settled frame

export const LAYOUTS: Record<string, { ground: GroundName; el: React.ReactNode }> = {
  split: { ground: 'paper', el: <MediaSplit at={AT} media={{ ...photo, credit: 'Sample · CC0' }} kicker="Where it began" title="A tower on a hill, 1958" accent="1958" body="The first relay station stood alone for twelve years." /> },
  bleed: { ground: 'photo', el: <FullBleed at={AT} media={photo} kicker="Cold open" title="Every signal starts somewhere" accent="somewhere" /> },
  quote: { ground: 'paper', el: <PortraitQuote at={AT} portrait={{ src: P + 'sample-portrait.png' }} quote="We did not know it would work until the lights came on." accent="lights" who="A. Engineer" role="Chief designer, 1961" /> },
  callouts: { ground: 'blueprint', el: <Callouts at={AT} media={{ ...obj, treatment: 'mono' }} title="Inside the receiver" points={[{ x: 40, y: 50, label: 'Antenna dial' }, { x: 70, y: 41, label: 'Display' }, { x: 66, y: 63, label: 'Warning lamp' }, { x: 57, y: 18, label: 'Power feed' }]} /> },
  compare: { ground: 'ink', el: <Compare at={AT} a={{ media: { ...photo, treatment: 'print' }, label: '1958', note: 'One tower, one channel' }} b={{ media: { ...obj, treatment: 'mono' }, label: 'Today', note: 'One box, every channel' }} verdict="Same job, a thousand times smaller" accent="thousand" /> },
  cards: { ground: 'paper', el: <CardRow at={AT} title="Three ways to send it" cards={[{ media: photo, title: 'Radio', body: 'Towers in line of sight.' }, { media: { ...obj, treatment: 'accent' }, title: 'Cable', body: 'Copper, then glass.', highlight: true }, { media: { src: P + 'sample-loop.gif' }, title: 'Satellite', body: 'One hop to anywhere.' }]} /> },
  timeline: { ground: 'paper', el: <PhotoTimeline at={AT} title="Forty years in four steps" events={[{ year: '1958', label: 'First tower', media: { ...photo, treatment: 'print' } }, { year: '1971', label: 'Cable', media: obj }, { year: '1984', label: 'Network', media: { src: P + 'sample-map.png' }, highlight: true }, { year: '1998', label: 'Everywhere', media: photo }]} /> },
  pins: { ground: 'deep', el: <PinBoard at={AT} base={{ src: P + 'sample-map.png' }} pins={[{ x: 30, y: 40, label: 'Relay 1', media: photo }, { x: 62, y: 62, label: 'Plant', media: obj }, { x: 80, y: 30, label: 'Hill' }]} /> },
};

export function LayoutSheet({ layout = 'split' }: { layout?: string }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  const L = LAYOUTS[layout] ?? LAYOUTS.split;
  return <VideoProvider ground={L.ground} lang="en"><Ground drift={false} />{L.el}</VideoProvider>;
}
