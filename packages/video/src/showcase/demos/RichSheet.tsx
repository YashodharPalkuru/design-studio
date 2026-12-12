// The "made by a person" layer on one reel per demo: marker notes, cutout puppets, kinetic headline, film grade and the
// whip / push / tear transitions. Composition ShowcaseRich (prop demo). Sample media are generated placeholders.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { VideoProvider } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground, Title } from '../../video-core/components/basics.tsx';
import { Photo, Cutout } from '../../video-core/media/components.tsx';
import { FullBleed, MediaSplit } from '../../video-core/layouts/index.tsx';
import { SceneTransition } from '../../video-core/motion/SceneTransition.tsx';
import { Annotate, HandLabel, Puppet, Headline, Grade } from '../../video-core/rich/components.tsx';
import { Parallax, LineChart, Pictogram } from '../../video-core/rich/scene.tsx';
import { Character } from '../../video-core/rich/character.tsx';
import { POSES, COSTUMES } from '../../video-core/rich/poses.ts';
import { Object3D } from '../../video-geo/object.tsx';
import type { GroundName } from '../../video-core/grounds.ts';
import type { TransitionName } from '../../video-core/motion/transitions.ts';

const P = 'showcase/media/';
export const RICH_FRAMES = 90;

const Scene = ({ ground, children }: { ground: GroundName; children: React.ReactNode }) => <VideoProvider ground={ground} lang="en"><Ground drift={false} />{children}</VideoProvider>;

const notes = (
  <Scene ground="paper">
    <Photo src={P + 'sample-object.jpg'} treatment="mono" frame="card" box={{ x: 150, y: 170, w: 980, h: 700 }} rotate={-1.5} at={0} />
    <Annotate kind="circle" box={{ x: 520, y: 430, w: 250, h: 190 }} at={500} />
    <Annotate kind="arrow" box={{ x: 1230, y: 330, w: -430, h: 150 }} at={1000} />
    <HandLabel x={1250} y={240} at={1100} size={72}>this dial<br />did all the work</HandLabel>
    <Headline text="One part *nobody* noticed" at={300} box={{ x: 1230, y: 520, w: 560, h: 300 }} size={84} />
    <Annotate kind="underline" box={{ x: 1236, y: 690, w: 300, h: 86 }} at={1500} tone="ink" weight={5} />
    <Annotate kind="tick" box={{ x: 1240, y: 868, w: 56, h: 50 }} at={1700} />
    <HandLabel x={1322} y={862} at={1750} size={50} rotate={-2} tone="ink">checked against the patent</HandLabel>
  </Scene>
);

const puppets = (
  <Scene ground="ink">
    <Headline text="Two people, *one* bad idea" at={0} box={{ x: 150, y: 110, w: 1500, h: 200 }} size={104} />
    <Puppet box={{ x: 180, y: 360, w: 460, h: 620 }} at={200} enter="slide" from="left" rotate={-4}><Cutout src={P + 'sample-portrait.png'} box={{ x: 0, y: 0, w: 460, h: 620 }} at={-5000} /></Puppet>
    <Puppet box={{ x: 1250, y: 380, w: 460, h: 600 }} at={500} enter="swing" rotate={5}><Cutout src={P + 'sample-portrait.png'} treatment="accent" box={{ x: 0, y: 0, w: 460, h: 600 }} at={-5000} /></Puppet>
    <Puppet box={{ x: 760, y: 470, w: 400, h: 400 }} at={900} enter="drop" rotate={3}><Cutout src={P + 'sample-cutout.png'} box={{ x: 0, y: 0, w: 400, h: 400 }} at={-5000} /></Puppet>
    <Annotate kind="cross" box={{ x: 820, y: 520, w: 280, h: 280 }} at={1700} weight={12} />
    <HandLabel x={960} y={900} at={1900} align="center" size={64} tone="paper">never shipped</HandLabel>
  </Scene>
);

const headline = (
  <Scene ground="accent">
    <Headline text="The whole internet ran through *one* room" at={100} box={{ x: 180, y: 300, w: 1560, h: 500 }} size={170} align="center" tone="paper" />
  </Scene>
);

const grade = (look: 'sepia' | 'warm' | 'cool' | 'noir') => (
  <Scene ground="photo">
    <FullBleed at={-5000} media={{ src: P + 'sample-photo.jpg', treatment: 'none' }} kicker={`Grade: ${look}`} title="Same photo, a different year" accent="year" />
    <Grade look={look} grain={0.6} vignette={0.5} />
  </Scene>
);

const parallax = (
  <Scene ground="photo">
    <Parallax move="push" amount={0.14} scrim={0.6} layers={[{ src: P + 'sample-photo.jpg', treatment: 'duotone' }, { src: P + 'sample-object.jpg', depth: 0.55, box: { x: 1050, y: 330, w: 760, h: 560 }, treatment: 'mono' }, { src: P + 'sample-portrait.png', depth: 1, box: { x: 120, y: 300, w: 620, h: 820 }, treatment: 'mono' }]} />
    <Headline text="He built it in a *shed*" at={200} box={{ x: 760, y: 900, w: 1000, h: 140 }} size={96} tone="paper" />
  </Scene>
);
const line = (
  <Scene ground="paper">
    <LineChart at={0} title="Transistors on one chip" box={{ x: 150, y: 150, w: 1620, h: 760 }} points={[{ x: 1971, y: 2.3 }, { x: 1980, y: 30 }, { x: 1990, y: 1200 }, { x: 2000, y: 42000, label: '2000', highlight: true }, { x: 2010, y: 60000 }, { x: 2020, y: 110000 }]} unit="k" />
    <Annotate kind="arrow" box={{ x: 880, y: 465, w: 130, h: 50 }} at={1700} />
    <HandLabel x={520} y={360} at={1800} size={64}>this is where it<br />stopped being cheap</HandLabel>
  </Scene>
);
const picto = (
  <Scene ground="ink">
    <Pictogram at={0} title="Out of every 10 phones" total={10} filled={7} caption="7 use a chip designed by one company" box={{ x: 240, y: 260, w: 1440, h: 560 }} />
  </Scene>
);

const poses = (
  <Scene ground="paper">
    {POSES.map((p, i) => (
      <React.Fragment key={p}>
        <Character pose={p} costume={COSTUMES[i]} seed={p} at={-5000} box={{ x: 110 + (i % 4) * 440, y: 90 + Math.floor(i / 4) * 490, w: 380, h: 400 }} />
        <HandLabel x={300 + (i % 4) * 440} y={500 + Math.floor(i / 4) * 490} at={-5000} size={40} rotate={0} align="center" tone="ink">{p} · {COSTUMES[i]}</HandLabel>
      </React.Fragment>
    ))}
  </Scene>
);
const presenter = (
  <Scene ground="ink">
    <Photo src={P + 'sample-object.jpg'} treatment="mono" frame="card" box={{ x: 150, y: 190, w: 900, h: 640 }} rotate={-1.5} at={0} />
    <Annotate kind="circle" box={{ x: 500, y: 430, w: 230, h: 180 }} at={900} />
    <Character pose="think" then={{ at: 900, pose: 'point' }} facing="left" costume="hardhat" at={200} box={{ x: 1250, y: 380, w: 420, h: 620 }} say="Wait. Who turned this dial?" sayAt={300} />
  </Scene>
);

const object3d = (
  <Scene ground="blueprint">
    <Object3D shape="gear" look="edges" turns={0.25} from={-40} lean={62} box={{ x: 760, y: 120, w: 1000, h: 840 }} />
    <Headline text="One gear set the *pace*" at={0} box={{ x: 150, y: 380, w: 640, h: 300 }} size={96} />
    <Annotate kind="arrow" box={{ x: 640, y: 760, w: 300, h: -120 }} at={600} />
    <HandLabel x={260} y={770} at={700} size={56}>12 teeth, no more</HandLabel>
  </Scene>
);

const A = <Scene ground="paper"><MediaSplit at={-5000} media={{ src: P + 'sample-photo.jpg' }} kicker="Scene A" title="A tower on a hill, 1958" accent="1958" body="The outgoing scene." /></Scene>;
const B = <Scene ground="ink"><Title at={-5000} text="Scene B arrives" kicker="Next" /></Scene>;
/** Out half over the first frames (the scene is `out` frames long), in half after: shows both sides of one cut. */
const cut = (name: TransitionName, frame: number, half: number) => frame < half
  ? <SceneTransition enter="cut" exit={name} duration={half}>{A}</SceneTransition>
  : <ShiftFrames by={half}><SceneTransition enter={name} exit="cut" duration={RICH_FRAMES}>{B}</SceneTransition></ShiftFrames>;

import { Sequence, useCurrentFrame } from 'remotion';
const ShiftFrames = ({ by, children }: { by: number; children: React.ReactNode }) => <Sequence from={by}>{children}</Sequence>;
function Cut({ name }: { name: TransitionName }) { const f = useCurrentFrame(); const half = 20; return <VideoProvider ground="ink" lang="en"><AbsoluteFill style={{ background: '#111' }}>{cut(name, f, half)}</AbsoluteFill></VideoProvider>; }

export const RICH_DEMOS = ['notes', 'puppets', 'headline', 'grade-sepia', 'grade-cool', 'whip', 'push', 'tear'] as const;

export function RichSheet({ demo = 'notes' }: { demo?: string }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  if (demo === 'notes') return notes;
  if (demo === 'puppets') return puppets;
  if (demo === 'headline') return headline;
  if (demo === 'parallax') return parallax;
  if (demo === 'object3d') return object3d;
  if (demo === 'poses') return poses;
  if (demo === 'presenter') return presenter;
  if (demo === 'line') return line;
  if (demo === 'picto') return picto;
  if (demo.startsWith('grade-')) return grade(demo.slice(6) as 'sepia');
  return <Cut name={demo as TransitionName} />;
}
