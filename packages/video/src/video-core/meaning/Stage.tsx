// One continuous stage for a run of scenes: the cast is drawn once and moved by the grammar, so objects carry across
// scene cuts. Each scene keeps its own voice (Audio per scene, optional) and ground.
import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProvider, useVideo } from '../context.tsx';
import { Ground } from '../components/basics.tsx';
import type { GroundName } from '../grounds.ts';
import { planRun, sample, sceneOffsets, PROP_DEFAULTS, type Props, type SceneSpec } from './grammar.ts';
import { Actor, type CastMember } from './actors.tsx';

export type StageScene = SceneSpec & { ground?: GroundName; audio?: string };
export type StageProps = { cast: Record<string, CastMember>; scenes: StageScene[]; pad?: { before: number; after: number } };

/** Frames for a stage (Composition durationInFrames). */
export const stageFrames = (scenes: { duration: number }[], fps: number, pad?: { before: number; after: number }) => Math.ceil(sceneOffsets(scenes.map((s) => s.duration), pad).total * fps);

/** Plan once per stage: absolute act times, crowding report and keyframes. */
export const planStage = (p: StageProps) => planRun(p);

export function MeaningStage(props: StageProps) {
  const { fps } = useVideoConfig(); const frame = useCurrentFrame();
  const plan = useMemo(() => planStage(props), [props]);
  const t = frame / fps;
  let i = 0; while (i < plan.offsets.length - 1 && t >= plan.offsets[i + 1] - (props.pad?.before ?? 0.12)) i++;
  const ground = props.scenes[i].ground ?? 'paper';
  const now: Record<string, Props> = {};
  for (const [id, m] of Object.entries(props.cast)) {
    const tr = plan.tracks[id] ?? {}; const p: Props = {};
    for (const k of new Set([...Object.keys(PROP_DEFAULTS), ...Object.keys(m.props), ...Object.keys(tr)])) p[k] = sample(tr[k], t, m.props[k] ?? PROP_DEFAULTS[k] ?? 0);
    now[id] = p;
  }
  const order = Object.entries(props.cast).sort((a, b) => (a[1].z ?? 0) - (b[1].z ?? 0));
  return (
    <VideoProvider ground={ground} lang="en">
      <Ground drift={false} />
      <StageSvg>{order.map(([id, m]) => <Actor key={id} id={id} m={m} p={now[id]} t={t} all={now} />)}</StageSvg>
      {props.scenes.map((s, k) => s.audio ? (
        <Sequence key={s.id} from={Math.round(plan.offsets[k] * fps)} durationInFrames={Math.ceil(s.duration * fps) + 1}><Audio src={s.audio} /></Sequence>
      ) : null)}
    </VideoProvider>
  );
}

function StageSvg({ children }: { children: React.ReactNode }) {
  const v = useVideo();
  return (
    <AbsoluteFill>
      <svg width={v.width} height={v.height} viewBox={`0 0 ${v.width / v.s} ${v.height / v.s}`} style={{ position: 'absolute', inset: 0 }}>{children}</svg>
    </AbsoluteFill>
  );
}
