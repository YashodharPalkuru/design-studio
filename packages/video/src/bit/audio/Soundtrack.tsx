// Music bed + sound effects for a storyboard. StoryVideo renders it once, over all scenes.
// Without `music` / `sfx` in the storyboard this renders nothing (old storyboards are unchanged).
import React, { useMemo } from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import type { Plan } from '../storyboard/plan.ts';
import type { StoryT } from '../storyboard/schema.ts';
import { buildAudioPlan } from './mix.ts';

const url = (src: string) => (/^https?:/.test(src) ? src : staticFile(src));

export function Soundtrack({ story, plan }: { story: StoryT; plan: Plan }) {
  const a = useMemo(() => buildAudioPlan(story, plan), [story, plan]);
  return (
    <>
      {a.music && (
        <Sequence from={0} durationInFrames={plan.durationInFrames} layout="none" name="Music bed">
          <Audio src={url(a.music.src)} loop volume={(f) => a.music!.volume[Math.min(a.music!.volume.length - 1, Math.max(0, f))]} />
        </Sequence>
      )}
      {a.sfx.map((s, i) => (
        <Sequence key={i} from={s.frame} layout="none" name={`sfx ${s.sound} (${s.scene})`}>
          <Audio src={url(s.src)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}
