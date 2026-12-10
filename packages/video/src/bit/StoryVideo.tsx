// Renders a storyboard in one language. calculateMetadata loads that language's voice timing,
// so scene lengths (and the whole video) follow the narration.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, type CalculateMetadataFunction } from 'remotion';
import tokens from './tokens.ts';
import { BitProvider, useBit } from './context.tsx';
import { loadBitFonts } from './fonts.ts';
import * as K from './components/index.ts';
import { Story, localize, type ComponentName, type LangT, type SceneT, type StoryT } from './storyboard/schema.ts';
import { estimate, type VoiceTiming } from './storyboard/voice.ts';
import { buildPlan, type Plan, type ScenePlan } from './storyboard/plan.ts';

export type StoryProps = { story: unknown; lang: LangT; mode?: 'light' | 'dark'; voice?: 'auto' | 'estimate'; plan?: Plan };

const REGISTRY: Record<ComponentName, React.ComponentType<any>> = {
  Title: K.Title, BigNumber: K.BigNumber, LowerThird: K.LowerThird, Chip: K.Chip, Arrow: K.Arrow, Timeline: K.Timeline,
  BarChart: K.BarChart, Diagram: K.Diagram, Avatar: K.Avatar, Lanes: K.Lanes, Rows: K.Rows, Breath: K.Breath, Caption: K.Caption,
  Sources: K.Sources,
};
/** Which prop receives the scene's on-screen `text`. */
const TEXT_PROP: Partial<Record<ComponentName, string>> = { Title: 'text', BigNumber: 'label', LowerThird: 'text', Breath: 'text', Caption: 'text', Chip: 'text', Timeline: 'title', BarChart: 'title', Rows: 'title', Sources: 'title' };

export const calculateStoryMetadata: CalculateMetadataFunction<StoryProps> = async ({ props, abortSignal }) => {
  const story = Story.parse(props.story);
  const lang = props.lang;
  let timing: VoiceTiming | null = null;
  if (props.voice !== 'estimate') {
    const path = story.voice[lang] ?? `bit/voice/${story.id}.${lang}.json`;
    try { const r = await fetch(staticFile(path), { signal: abortSignal }); if (r.ok) timing = await r.json(); } catch { /* no voice yet */ }
  }
  const plan = buildPlan(story, lang, timing ?? estimate(story, lang));
  const vertical = story.format === 'vertical';
  return { durationInFrames: plan.durationInFrames, fps: story.fps, width: vertical ? 1080 : 1920, height: vertical ? 1920 : 1080, props: { ...props, story, plan } };
};

function useFontsReady() {
  const [h] = useState(() => delayRender('Bit Explorer fonts'));
  useEffect(() => { loadBitFonts().then(() => continueRender(h), (e) => { console.error(e); continueRender(h); }); }, [h]);
}

export function StoryVideo({ story: raw, lang = 'en', mode, plan }: StoryProps) {
  useFontsReady();
  const story = raw as StoryT;
  if (!plan) throw new Error('StoryVideo needs calculateStoryMetadata');
  const m = mode ?? story.mode;
  return (
    <BitProvider mode={m} lang={lang}>
      <K.Ground />
      {story.scenes.map((sc, i) => {
        const p = plan.scenes[i];
        return (
          <Sequence key={sc.id} from={p.from} durationInFrames={p.duration} name={`${i + 1}. ${sc.id} (${sc.component})`}>
            <BitProvider mode={m} lang={lang} cues={p.cues}>
              <SceneView scene={sc} plan={p} lang={lang} />
            </BitProvider>
          </Sequence>
        );
      })}
    </BitProvider>
  );
}

function SceneView({ scene, plan, lang }: { scene: SceneT; plan: ScenePlan; lang: LangT }) {
  const t = useBit(); const frame = useCurrentFrame();
  const Comp = REGISTRY[scene.component];
  const tp = TEXT_PROP[scene.component];
  const props = localize({ ...(scene.props as object), ...(scene.text && tp ? { [tp]: scene.text } : {}) }, lang);
  const fadeF = t.ms(tokens.motion.duration.base);
  const inO = scene.motion.enter === 'cut' ? 1 : interpolate(frame, [0, fadeF], [0, 1], { extrapolateRight: 'clamp' });
  const outO = scene.motion.exit === 'cut' ? 1 : interpolate(frame, [plan.duration - fadeF, plan.duration], [1, 0], { extrapolateLeft: 'clamp' });
  const rise = scene.motion.enter === 'rise' ? (1 - inO) * t.px(tokens.motion.rise) : 0;
  const push = scene.motion.camera === 'push' ? 1 + tokens.motion.push * t.ease.standard(frame / plan.duration) : 1;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: inO * outO, transform: `translateY(${rise}px) scale(${push})`, transformOrigin: '50% 50%' }}>
        <Comp {...props} />
        {scene.layers.map((l, i) => { const L = REGISTRY[l.component]; return <L key={i} {...localize(l.props as object, lang)} />; })}
      </AbsoluteFill>
      {scene.captions && <K.Caption text="" words={plan.words.map((w) => ({ ...w }))} />}
      {plan.audio && (
        <Sequence from={plan.lead} layout="none">
          <Audio src={staticFile(plan.audio.src)} trimBefore={plan.audio.startFrom} durationInFrames={Math.max(1, plan.audio.endAt - plan.audio.startFrom)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
}

/** Still: the five avatar poses + image mode note, for review. */
export function AvatarSheet({ mode = 'light' }: { mode?: 'light' | 'dark' }) {
  useFontsReady();
  const poses = ['idle', 'point', 'think', 'explain', 'cheer'] as const;
  return (
    <BitProvider mode={mode} lang="en">
      <K.Ground drift={false} />
      <SheetBody poses={poses} />
    </BitProvider>
  );
}
function SheetBody({ poses }: { poses: readonly ('idle' | 'point' | 'think' | 'explain' | 'cheer')[] }) {
  const t = useBit();
  return (
    <>
      <div style={{ position: 'absolute', left: t.px(128), top: t.px(80), ...t.text('label'), color: t.c.ink2 }}>Avatar · 5 poses · SVG · {t.mode}</div>
      {poses.map((p, i) => (
        <React.Fragment key={p}>
          <K.Avatar pose={p} x={260 + i * 350} y={900} height={600} facing="right" at={-5000} />
          <div style={{ position: 'absolute', left: t.px(260 + i * 350) - t.px(150), width: t.px(300), top: t.px(940), textAlign: 'center', ...t.text('label'), color: p === 'point' ? t.c.accentText : t.c.ink }}>{p}</div>
        </React.Fragment>
      ))}
    </>
  );
}
