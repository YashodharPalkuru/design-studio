import type { GroundName } from '../../video-core/grounds.ts';
// Review compositions for caption styles: the demo storyboard's narration on a Short (or a landscape frame),
// timed by the same voice timing as the video (estimate when no voice file exists).
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Sequence, continueRender, delayRender, type CalculateMetadataFunction } from 'remotion';
import { VideoProvider, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { Story, type LangT } from '../storyboard/schema.ts';
import { estimate, type VoiceTiming } from '../storyboard/voice.ts';
import { buildPlan, type Plan } from '../storyboard/plan.ts';
import { Captions } from '../../video-core/captions/Captions.tsx';
import { CAPTION_STYLE, SAFE, type CaptionStyleName } from '../../video-core/captions/style.ts';

export type CaptionPreviewProps = { story: unknown; lang: LangT; style: CaptionStyleName; ground?: GroundName; scenes?: number; guides?: boolean; plan?: Plan };

export const calculateCaptionPreview: CalculateMetadataFunction<CaptionPreviewProps> = async ({ props }) => {
  const story = Story.parse(props.story);
  const full = buildPlan(story, props.lang, estimate(story, props.lang) as VoiceTiming);
  const n = props.scenes ?? 2; const plan = { ...full, scenes: full.scenes.slice(0, n) };
  const frames = plan.scenes.reduce((a, s) => a + s.duration, 0);
  return { durationInFrames: frames, props: { ...props, plan } };
};

export function CaptionPreview({ lang, style, ground = 'light', plan, guides = false }: CaptionPreviewProps) {
  const [h] = useState(() => delayRender('video-core fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
  if (!plan) throw new Error('needs calculateCaptionPreview');
  return (
    <VideoProvider ground={ground} lang={lang}>
      <Ground />
      <Header style={style} />
      {guides && <Guides />}
      {plan.scenes.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.duration}>
          <VideoProvider ground={ground} lang={lang}><Captions words={s.words} style={style} /></VideoProvider>
        </Sequence>
      ))}
    </VideoProvider>
  );
}

function Header({ style }: { style: CaptionStyleName }) {
  const t = useVideo();
  return (
    <div style={{ position: 'absolute', left: t.vertical ? t.width * SAFE.vertical.left : t.px(128), top: t.vertical ? t.height * SAFE.vertical.top : t.px(96), ...t.text('label', { latin: true }), color: t.c.ink2, maxWidth: t.px(780) }}>
      Captions · <span style={{ color: t.c.accentText }}>{style}</span> · {t.lang} · {t.ground}
      <div style={{ ...t.text('labelS', { latin: true }), marginTop: t.space(2), textTransform: 'none', letterSpacing: 0 }}>{CAPTION_STYLE[style].about}</div>
    </div>
  );
}

/** Shorts UI keep-out zones (docs/video.md), for review renders only. */
function Guides() {
  const t = useVideo(); const z = t.vertical ? SAFE.vertical : SAFE.landscape; const W = t.width, H = t.height;
  const fill = 'rgba(208,42,6,0.10)';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H * z.top, background: fill }} />
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: H * z.bottom, background: fill }} />
      <div style={{ position: 'absolute', left: 0, top: H * z.top, width: W * z.left, height: H * (1 - z.top - z.bottom), background: fill }} />
      <div style={{ position: 'absolute', right: 0, top: H * z.top, width: W * z.right, height: H * (1 - z.top - z.bottom), background: fill }} />
    </AbsoluteFill>
  );
}
