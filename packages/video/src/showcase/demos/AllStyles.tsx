// One showreel of every style in the library: one signature scene per style, a few seconds each, named on screen.
// Composition ShowcaseAllStyles. Scenes start part-way in (`at`) so each shot shows its key moment.
import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from 'remotion';
import { StyleScene, StyleSequence, shotStarts, type SeqShot } from '../../video-core/styles/index.tsx';
import { PREVIEW_PROPS } from './StyleSheet.tsx';

/** [scene, name, start offset in s]. Order runs titles -> type -> places -> numbers -> machines -> worlds -> drawn. */
export const ALL_STYLES: Array<[string, string, number]> = [
  ['secret-agent/iris-title', 'Spy Opener', 0.6],
  ['swiss-grid/big-number', 'Bold Grid', 1],
  ['word-flash/word-cuts', 'Word Flash', 0.8],
  ['silhouette-beat/line-across-sun', 'Silhouette Beat', 1],
  ['neon-sign/strike-in-sequence', 'Neon Sign', 1.5],
  ['print-scroll/type-in-the-sky', 'Etched Journey', 2.4],
  ['orbit-view/imagery-dive', 'Satellite Zoom', 1.5],
  ['map-story/orbit-dive', '3D Map', 1.2],
  ['metro-map/line-journey', 'Metro Map', 1.2],
  ['scale-zoom/size-ladder', 'Size Zoom', 1.2],
  ['chart-story/line-reveal', 'Living Chart', 1.5],
  ['scope-maths/lissajous', 'Signal Scope', 1],
  ['circuit-flow/power-path', 'Circuit Flow', 1.6],
  ['holo-spec/local-explode', 'Hologram Specs', 1.4],
  ['blueprint-cutaway/cutaway-callouts', 'Inside View', 2],
  ['screen-walkthrough/state-takeover', 'App Walkthrough', 1],
  ['heat-vision/heat-reveal', 'Heat Vision', 1.2],
  ['laser-scan/photo-to-points', '3D Scan', 1.2],
  ['archive-table/negative-develops', 'Archive Desk', 1.2],
  ['dark-report/radar-find', 'Radar Discovery', 1.2],
  ['lowpoly-world/island-orbit', 'Tiny World', 1],
  ['pixel-diorama/lights-one-by-one', 'Pixel Quest', 1.2],
  ['painted/reveal-by-light', 'Painted Pictures', 1.2],
  ['line-art/draw-on', 'Line Art', 1.2],
  ['comic/reading-row', 'Comic Book', 3.4],
  ['history-comic/pin-on-the-map', 'Cartoon History', 1.2],
  ['manga-action/speed-lines-hit', 'Manga Action', 0.8],
];
export const SHOT_SECONDS = 2.8;
const JOINS: SeqShot['join'][] = ['cut', 'whip', 'cut', 'dissolve'];

export const ALL_SHOTS: SeqShot[] = ALL_STYLES.map(([scene, , at], i) => ({
  scene, seconds: SHOT_SECONDS, join: JOINS[i % JOINS.length], props: { ...PREVIEW_PROPS[scene]?.(), at: -at },
}));
export const ALL_FRAMES = Math.round(shotStarts(ALL_SHOTS).total * 30);

/** The style's name, bottom left, with its number: in on the cut, out before the next. */
const Name: React.FC<{ n: number; name: string; frames: number }> = ({ n, name, frames }) => {
  const f = useCurrentFrame(), o = interpolate(f, [4, 10, frames - 10, frames - 4], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <div style={{ position: 'absolute', left: 56, bottom: 52, opacity: o, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 22px', borderRadius: 14, background: 'rgba(10,12,16,0.72)', color: '#fff', fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 34 }}>
    <span style={{ color: '#ff6a3d', fontFamily: '"Space Mono", monospace', fontSize: 28 }}>{String(n).padStart(2, '0')}</span>{name}</div>;
};

export const AllStyles: React.FC = () => {
  const { starts } = shotStarts(ALL_SHOTS);
  return <AbsoluteFill>
    <StyleSequence shots={ALL_SHOTS} render={(s) => <StyleScene scene={s.scene} props={s.props} finish={s.finish} />} />
    {ALL_STYLES.map(([, name], i) => { const from = Math.round(starts[i] * 30), to = i < ALL_STYLES.length - 1 ? Math.round(starts[i + 1] * 30) : ALL_FRAMES;
      return <Sequence key={i} from={from} durationInFrames={to - from}><Name n={i + 1} name={name} frames={to - from} /></Sequence>; })}
  </AbsoluteFill>;
};
