// Meaning-driven motion prototype on four quantum scenes (review only, not channel content): mech-05 + mech-06 (the
// wall that turns into a ramp) and mech-21 + mech-22 (two locks). Composition ShowcaseMeaning, prop run: wall | lock | media | gallery (every move, one scene each).
// Voice files are local only (public/showcase/meaning-local/, git-ignored); without them it renders silent.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, getStaticFiles, staticFile } from 'remotion';
import { loadFonts } from '../../video-core/fonts.ts';
import { MeaningStage, stageFrames, type StageScene } from '../../video-core/meaning/Stage.tsx';
import type { CastMember } from '../../video-core/meaning/actors.tsx';
import story from '../stories/meaning-quantum.json';
import { galleryRun } from '../stories/meaning-gallery.ts';

type Run = { cast: Record<string, CastMember>; scenes: StageScene[] };
export const MEANING_RUNS = { wall: story.wall as unknown as Run, lock: story.lock as unknown as Run, media: (story as any).media as Run, gallery: galleryRun() as Run };
export const meaningFrames = (run: keyof typeof MEANING_RUNS, fps = 30) => stageFrames(MEANING_RUNS[run].scenes, fps);

export function MeaningDemo({ run = 'wall', voice = true }: { run?: keyof typeof MEANING_RUNS; voice?: boolean }) {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  const r = MEANING_RUNS[run];
  const have = new Set(getStaticFiles().map((f) => f.name));
  const scenes = React.useMemo(() => r.scenes.map((s) => ({ ...s, audio: voice && s.audio && have.has(s.audio) ? staticFile(s.audio) : undefined })), [r, voice]);
  const props = React.useMemo(() => ({ cast: r.cast, scenes }), [r, scenes]);
  return <MeaningStage {...props} />;
}
