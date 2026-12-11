// Renders a storyboard in one language. calculateMetadata loads that language's voice timing,
// so scene lengths (and the whole video) follow the narration.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, type CalculateMetadataFunction } from 'remotion';
import tokens from '../video-core/tokens.ts';
import { BitProvider, useBit } from '../video-core/context.tsx';
import { loadBitFonts } from '../video-core/fonts.ts';
import * as K from '../video-core/components/index.ts';
import * as Av from './avatar/Avatar.tsx';
import { Icon } from '../video-core/icons/Icon.tsx';
import * as D from '../video-core/diagrams/parts.tsx';
import * as T from './templates/scenes.tsx';
import { BigReveal, Counter, ScaleLadder, UnitConvert, RegionMap } from '../video-core/data-viz/index.ts';
import { NUMBER_MAP_TEXT_PROP } from './storyboard/number-map-schema.ts';
const NUMBER_MAP_COMPONENTS = { Counter, BigReveal, UnitConvert, ScaleLadder, Map: RegionMap };
import { MATH_COMPONENTS, MATH_TEXT_PROP } from './storyboard/math-scenes.tsx';
import { Story, localize, type ComponentName, type LangT, type SceneT, type StoryT } from './storyboard/schema.ts';
import { estimate, type VoiceTiming } from './storyboard/voice.ts';
import { buildPlan, type Plan, type ScenePlan } from './storyboard/plan.ts';
import { Soundtrack } from './audio/Soundtrack.tsx';
import { SceneTransition, type TransitionName } from '../video-core/motion/index.ts';
import { Captions, defaultStyle } from '../video-core/captions/index.ts';

export type StoryProps = { story: unknown; lang: LangT; mode?: 'light' | 'dark'; voice?: 'auto' | 'estimate'; plan?: Plan };

const REGISTRY: Record<ComponentName, React.ComponentType<any>> = {
  Title: K.Title, BigNumber: K.BigNumber, LowerThird: K.LowerThird, Chip: K.Chip, Arrow: K.Arrow, Timeline: K.Timeline,
  BarChart: K.BarChart, Diagram: K.Diagram, Avatar: Av.Avatar, PointerHand: Av.PointerHand, Icon,
  Layers: D.Layers, SignalWave: D.SignalWave, Circuit: D.Circuit, Pipes: D.Pipes, CrossSection: D.CrossSection, Cutaway: D.Cutaway, Split: D.Split, ZoomIn: D.ZoomIn, Lanes: K.Lanes, Rows: K.Rows, Breath: K.Breath, Caption: K.Caption,
  ColdOpen: T.ColdOpen, Hook: T.Hook, Steps: T.Steps, MythFact: T.MythFact, Compare: T.Compare, Recap: T.Recap, Outro: T.Outro,
  Sources: K.Sources, Cite: K.Cite,
  ...NUMBER_MAP_COMPONENTS,
  ...MATH_COMPONENTS,
};
/** Which prop receives the scene's on-screen `text`. */
const TEXT_PROP: Partial<Record<ComponentName, string>> = { Title: 'text', BigNumber: 'label', LowerThird: 'text', Breath: 'text', Caption: 'text', Chip: 'text', Timeline: 'title', BarChart: 'title', Rows: 'title', ColdOpen: 'text', Hook: 'question', Steps: 'title', Recap: 'title', Outro: 'text', Sources: 'title', Cite: 'text', ...NUMBER_MAP_TEXT_PROP, ...MATH_TEXT_PROP };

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
              <SceneView scene={sc} plan={p} lang={lang} prev={story.scenes[i - 1]?.motion.transition} format={story.format} />
            </BitProvider>
          </Sequence>
        );
      })}
      <Soundtrack story={story} plan={plan} />
    </BitProvider>
  );
}

function SceneView({ scene, plan, lang, prev, format }: { scene: SceneT; plan: ScenePlan; lang: LangT; prev?: TransitionName; format: StoryT['format'] }) {
  const t = useBit(); const frame = useCurrentFrame();
  const Comp = REGISTRY[scene.component];
  const tp = TEXT_PROP[scene.component];
  const props = localize({ ...(scene.props as object), ...(scene.text && tp ? { [tp]: scene.text } : {}) }, lang);
  // Transitions (motion/transitions.ts): the previous scene's `transition` sets this scene's entry; ours sets the exit.
  const enter: TransitionName = prev ?? (scene.motion.enter === 'cut' ? 'cut' : 'fade');
  const exit: TransitionName = scene.motion.transition ?? (scene.motion.exit === 'cut' ? 'cut' : 'fade');
  const riseP = scene.motion.enter === 'rise' && !prev ? interpolate(frame, [0, t.ms(tokens.motion.duration.base)], [0, 1], { extrapolateRight: 'clamp' }) : 1;
  const rise = (1 - t.ease.enter(riseP)) * t.px(tokens.motion.rise);
  const push = scene.motion.camera === 'push' ? 1 + tokens.motion.push * t.ease.standard(frame / plan.duration) : 1;
  const capStyle = scene.captions === true ? defaultStyle(format) : scene.captions || null;
  return (
    <AbsoluteFill>
      <SceneTransition enter={enter} exit={exit} duration={plan.duration}>
        <AbsoluteFill style={{ transform: `translateY(${rise}px) scale(${push})`, transformOrigin: '50% 50%' }}>
          <Comp {...props} />
          {scene.layers.map((l, i) => { const L = REGISTRY[l.component]; return <L key={i} {...localize(l.props as object, lang)} />; })}
        </AbsoluteFill>
      </SceneTransition>
      {capStyle && <Captions words={plan.words} style={capStyle} />}
      {plan.audio && (
        <Sequence from={plan.lead} layout="none">
          <Audio src={staticFile(plan.audio.src)} trimBefore={plan.audio.startFrom} durationInFrames={Math.max(1, plan.audio.endAt - plan.audio.startFrom)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
}

export { AvatarSheet, AvatarReel } from './sheets.tsx';
