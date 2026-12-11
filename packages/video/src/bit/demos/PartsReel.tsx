// Review reel for the diagram parts: one 4 s segment each. Composition BitParts.
import React, { useEffect, useState } from 'react';
import { Sequence, continueRender, delayRender } from 'remotion';
import { BitProvider, useBit } from '../../video-core/context.tsx';
import { loadBitFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { Diagram } from '../../video-core/components/Diagram.tsx';
import { PointerHand } from '../avatar/Avatar.tsx';
import { CrossSection, Circuit, Cutaway, Layers, Pipes, SignalWave, Split, ZoomIn } from '../../video-core/diagrams/parts.tsx';

export const PART_SEGMENTS = ['flowchart', 'layers', 'signal', 'circuit', 'pipes', 'crossSection', 'cutaway', 'split', 'zoomIn'] as const;
export const SEG_FRAMES = 120;

function Title({ text }: { text: string }) {
  const t = useBit();
  return <div style={{ position: 'absolute', left: t.px(96), top: t.px(56), ...t.text('labelS'), color: t.c.ink2 }}>{text} · {t.mode}</div>;
}

function Seg({ name }: { name: (typeof PART_SEGMENTS)[number] }) {
  switch (name) {
    case 'flowchart':
      return (<>
        <Title text="Flowchart · Diagram with diamond + icon nodes" />
        <Diagram box={{ x: 120, y: 160, w: 1680, h: 800 }} nodes={[
          { id: 'in', label: 'Sensor', icon: 'thermometer', x: 0.08, y: 0.5 },
          { id: 'q', label: 'Too hot?', shape: 'diamond', x: 0.42, y: 0.5 },
          { id: 'fan', label: 'Fan on', icon: 'fan', x: 0.8, y: 0.18, highlight: true },
          { id: 'idle', label: 'Wait', icon: 'hourglass', x: 0.8, y: 0.82 },
        ]} edges={[{ from: 'in', to: 'q' }, { from: 'q', to: 'fan', label: 'yes', highlight: true }, { from: 'q', to: 'idle', label: 'no' }]} at={0} />
      </>);
    case 'layers':
      return (<>
        <Title text="Layers · isometric stack, explodes on cue" />
        <Layers x={720} y={820} layers={[{ label: 'Silicon wafer' }, { label: 'Transistors', sub: 'billions of switches' }, { label: 'Copper wiring', highlight: true }, { label: 'Package' }]} explode={2200} at={0} />
      </>);
    case 'signal':
      return (<>
        <Title text="SignalWave · sine vs square, scrolling" />
        <SignalWave kind="sine" compare="square" x={160} y={540} w={1600} amp={170} cycles={3} label="AC vs digital" at={0} />
      </>);
    case 'circuit':
      return (<>
        <Title text="Circuit · wires draw, current flows" />
        <Circuit paths={[{ points: [{ x: 460, y: 300 }, { x: 1460, y: 300 }, { x: 1460, y: 780 }, { x: 460, y: 780 }, { x: 460, y: 300 }] }]}
          parts={[{ icon: 'battery', x: 460, y: 540, label: 'Battery', labelDx: -200, labelDy: 0 }, { icon: 'bulb', x: 1460, y: 540, label: 'Bulb', labelDx: 170, labelDy: 0 }, { icon: 'switch', x: 960, y: 300 }, { icon: 'resistor', x: 960, y: 780 }]} at={0} />
      </>);
    case 'pipes':
      return (<>
        <Title text="Pipes · fluid flows, parts on the line" />
        <Pipes paths={[{ points: [{ x: 320, y: 760 }, { x: 760, y: 760 }, { x: 760, y: 360 }, { x: 1300, y: 360 }, { x: 1300, y: 760 }, { x: 1640, y: 760 }] }]}
          parts={[{ icon: 'tank', x: 240, y: 760, size: 180, label: 'Tank', labelDy: 130 }, { icon: 'pump', x: 760, y: 560, label: 'Pump', labelDx: -170, labelDy: 0 }, { icon: 'valve', x: 1030, y: 360, label: 'Valve' }, { icon: 'gauge', x: 1300, y: 560 }]} at={0} />
      </>);
    case 'crossSection':
      return (<>
        <Title text="CrossSection · concentric layers with leaders" />
        <CrossSection x={600} y={560} r={330} rings={[{ label: 'PVC jacket' }, { label: 'Braided shield' }, { label: 'Insulation' }, { label: 'Copper core', highlight: true }]} at={0} />
      </>);
    case 'cutaway':
      return (<>
        <Title text="Cutaway · casing wipes open to show the inside" />
        <Cutaway title="Inside a phone" parts={[{ icon: 'battery', label: 'Battery' }, { icon: 'cpu', label: 'Processor', highlight: true }, { icon: 'camera', label: 'Camera' }, { icon: 'antenna', label: 'Antenna' }]} open={900} at={0} />
      </>);
    case 'split':
      return (<>
        <Title text="Split · before / after" />
        <Split left={{ title: 'Before · 1971', icon: 'chip', value: '2,300', text: 'transistors' }} right={{ title: 'After · 2024', icon: 'cpu', value: '92 billion', text: 'transistors' }} at={0} />
      </>);
    case 'zoomIn':
      return (<>
        <Title text="ZoomIn · focus ring, connectors, inset + PointerHand" />
        <ZoomIn icon="motherboard" x={560} y={580} size={460} focus={{ dx: -45, dy: -45, r: 70 }} zoomIcon="cpu" to={{ x: 1360, y: 520, r: 260 }} label="The processor" at={0} />
        <PointerHand x={430} y={610} angle={-40} size={150} at={1600} />
      </>);
  }
}

export function PartsReel({ mode = 'light' }: { mode?: 'light' | 'dark' }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadBitFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  return (
    <BitProvider mode={mode} lang="en">
      <Ground />
      {PART_SEGMENTS.map((s, i) => <Sequence key={s} from={i * SEG_FRAMES} durationInFrames={SEG_FRAMES} name={s}><Seg name={s} /></Sequence>)}
    </BitProvider>
  );
}
