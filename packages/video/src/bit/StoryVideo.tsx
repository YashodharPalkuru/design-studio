// Renders a storyboard in one language. calculateMetadata loads that language's voice timing,
// so scene lengths (and the whole video) follow the narration.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, type CalculateMetadataFunction } from 'remotion';
import tokens from './tokens.ts';
import { BitProvider, useBit } from './context.tsx';
import { loadBitFonts } from './fonts.ts';
import * as K from './components/index.ts';
import { Icon } from './icons/Icon.tsx';
import * as D from './diagrams/parts.tsx';
import * as T from './templates/scenes.tsx';
import { NUMBER_MAP_COMPONENTS, NUMBER_MAP_TEXT_PROP } from './data-viz/index.ts';
import { Story, localize, type ComponentName, type LangT, type SceneT, type StoryT } from './storyboard/schema.ts';
import { estimate, type VoiceTiming } from './storyboard/voice.ts';
import { buildPlan, type Plan, type ScenePlan } from './storyboard/plan.ts';
import { Soundtrack } from './audio/Soundtrack.tsx';

export type StoryProps = { story: unknown; lang: LangT; mode?: 'light' | 'dark'; voice?: 'auto' | 'estimate'; plan?: Plan };

const REGISTRY: Record<ComponentName, React.ComponentType<any>> = {
  Title: K.Title, BigNumber: K.BigNumber, LowerThird: K.LowerThird, Chip: K.Chip, Arrow: K.Arrow, Timeline: K.Timeline,
  BarChart: K.BarChart, Diagram: K.Diagram, Avatar: K.Avatar, PointerHand: K.PointerHand, Icon,
  Layers: D.Layers, SignalWave: D.SignalWave, Circuit: D.Circuit, Pipes: D.Pipes, CrossSection: D.CrossSection, Cutaway: D.Cutaway, Split: D.Split, ZoomIn: D.ZoomIn, Lanes: K.Lanes, Rows: K.Rows, Breath: K.Breath, Caption: K.Caption,
  ColdOpen: T.ColdOpen, Hook: T.Hook, Steps: T.Steps, MythFact: T.MythFact, Compare: T.Compare, Recap: T.Recap, Outro: T.Outro,
  ...NUMBER_MAP_COMPONENTS,
};
/** Which prop receives the scene's on-screen `text`. */
const TEXT_PROP: Partial<Record<ComponentName, string>> = { Title: 'text', BigNumber: 'label', LowerThird: 'text', Breath: 'text', Caption: 'text', Chip: 'text', Timeline: 'title', BarChart: 'title', Rows: 'title', ColdOpen: 'text', Hook: 'question', Steps: 'title', Recap: 'title', Outro: 'text', ...NUMBER_MAP_TEXT_PROP };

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
            <BitProvider mode={m} lang={lang} cues={p.cues} words={p.words}>
              <SceneView scene={sc} plan={p} lang={lang} />
            </BitProvider>
          </Sequence>
        );
      })}
      <Soundtrack story={story} plan={plan} />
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

export { AvatarSheet, AvatarReel } from './sheets.tsx';
