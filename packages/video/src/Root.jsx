import React from 'react';
import { Composition, Still } from 'remotion';
import { videoTokens } from './generated/video-tokens.js';
import { SafeZones, SampleShort, SampleSquare, SampleVideo, ThumbnailStill } from './compositions/samples.jsx';
import { StoryVideo, calculateStoryMetadata } from './showcase/StoryVideo.tsx';
import demo from './showcase/stories/demo.json';
import { MotionReel, REEL_FRAMES } from './showcase/demos/MotionReel.tsx';
import { MathDemo, MATH_DEMO_FRAMES } from './showcase/demos/MathDemo.tsx';
import { MathsShort, MATHS_SHORT_FRAMES } from './showcase/demos/maths-short/MathsShort.tsx';
import { MathsBoard, MATHS_BOARD_FRAMES } from './showcase/demos/MathsBoard.tsx';
import { CaptionPreview, calculateCaptionPreview } from './showcase/demos/CaptionsPreview.tsx';
import { IconSheet } from './showcase/demos/IconSheet.tsx';
import { GroundSheet } from './showcase/demos/GroundSheet.tsx';
import { MediaSheet } from './showcase/demos/MediaSheet.tsx';
import { LayoutSheet } from './showcase/demos/LayoutSheet.tsx';
import { RichSheet, RICH_FRAMES } from './showcase/demos/RichSheet.tsx';
import { StyleSheet, STYLE_FRAMES } from './showcase/demos/StyleSheet.tsx';
import { StyleReel, REEL_FRAMES, FLAT_FRAMES } from './showcase/demos/StyleReel.tsx';
import { StyleDemo, demoFrames } from './showcase/demos/StyleDemo.tsx';
import { AllStyles, ALL_FRAMES } from './showcase/demos/AllStyles.tsx';
import { PartsReel } from './showcase/demos/PartsReel.tsx';
import { MeaningDemo, meaningFrames } from './showcase/demos/MeaningDemo.tsx';
import templates from './showcase/stories/templates.json';
import math3d from './showcase/stories/math-3d.json';

const F = videoTokens.format;
const brandProps = { brand: 'monodot', mode: undefined, guides: false };
// Pass another brand at render time: --props='{"brand":"inkfold"}' (or the Studio props panel).

export function Root() {
  return (
    <>
      <Composition id="SampleVideo" component={SampleVideo} width={F['landscape-1080'].width} height={F['landscape-1080'].height} fps={30} durationInFrames={1242} defaultProps={brandProps} />
      <Composition id="SampleVideo4K" component={SampleVideo} width={F['landscape-4k'].width} height={F['landscape-4k'].height} fps={30} durationInFrames={1242} defaultProps={brandProps} />
      <Composition id="SampleVideo24" component={SampleVideo} width={1920} height={1080} fps={24} durationInFrames={994} defaultProps={brandProps} />
      <Composition id="SampleShort" component={SampleShort} width={F.vertical.width} height={F.vertical.height} fps={30} durationInFrames={420} defaultProps={brandProps} />
      <Composition id="SampleSquare" component={SampleSquare} width={F.square.width} height={F.square.height} fps={30} durationInFrames={180} defaultProps={brandProps} />
      <Still id="ThumbWords" component={ThumbnailStill} width={1280} height={720} defaultProps={{ ...brandProps, variant: 'words', kicker: 'System design', words: 'Caching, simply', accent: 'simply' }} />
      <Still id="ThumbNumber" component={ThumbnailStill} width={1280} height={720} defaultProps={{ ...brandProps, variant: 'number', kicker: 'p95 latency', number: '11×', words: 'Faster APIs' }} />
      <Still id="ThumbCode" component={ThumbnailStill} width={1280} height={720} defaultProps={{ ...brandProps, variant: 'code', kicker: 'Redis', words: 'Cache aside, explained', accent: 'aside,', code: 'if (hit) return hit;\nconst row = await db.find(id);\nredis.set(key, row);' }} />
      {['landscape-1080', 'vertical', 'square', 'thumbnail'].map((f) => (
        <Still key={f} id={`Safe-${f}`} component={SafeZones} width={F[f].width} height={F[f].height} defaultProps={{ ...brandProps, format: f }} />
      ))}
      {/* video-core showcase (review only, not channel content): storyboard-driven, voice-synced. --props='{"lang":"te"}' */}
      <Composition id="ShowcaseDemo" component={StoryVideo} calculateMetadata={calculateStoryMetadata} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={{ story: demo, lang: 'en', voice: 'auto' }} />
      <Still id="ShowcaseGround" component={GroundSheet} width={1920} height={1080} defaultProps={{ ground: 'paper' }} />
      <Still id="ShowcaseMedia" component={MediaSheet} width={1920} height={1080} defaultProps={{ ground: 'paper' }} />
      <Still id="ShowcaseLayout" component={LayoutSheet} width={1920} height={1080} defaultProps={{ layout: 'split' }} />
      <Composition id="ShowcaseStyle" component={StyleSheet} width={1920} height={1080} fps={30} durationInFrames={STYLE_FRAMES} defaultProps={{ demo: 'swiss-grid/grid-chapter' }} />
      <Composition id="ShowcaseAllStyles" component={AllStyles} width={1920} height={1080} fps={30} durationInFrames={ALL_FRAMES} defaultProps={{}} />
      <Composition id="ShowcaseStyleDemo" component={StyleDemo} width={1920} height={1080} fps={30} durationInFrames={demoFrames('comic')} defaultProps={{ style: 'comic' }} calculateMetadata={({ props }) => ({ durationInFrames: demoFrames(props.style) })} />
      <Composition id="ShowcaseStyleReel" component={StyleReel} width={1920} height={1080} fps={30} durationInFrames={REEL_FRAMES} defaultProps={{ flat: false }} calculateMetadata={({ props }) => ({ durationInFrames: props.flat ? FLAT_FRAMES : REEL_FRAMES })} />
      <Composition id="ShowcaseRich" component={RichSheet} width={1920} height={1080} fps={30} durationInFrames={RICH_FRAMES} defaultProps={{ demo: 'notes' }} />
      <Still id="ShowcaseIcons" component={IconSheet} width={1920} height={1080} defaultProps={{ page: 0 }} />
      <Composition id="ShowcaseParts" component={PartsReel} width={1920} height={1080} fps={30} durationInFrames={9 * 120} defaultProps={{}} />
      <Composition id="ShowcaseTemplates" component={StoryVideo} calculateMetadata={calculateStoryMetadata} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={{ story: templates, lang: 'en', voice: 'auto' }} />
      {/* Maths pieces added 18 Dec: pi ticks, warp grid, 3D surface, physics (review only). */}
      <Composition id="ShowcaseMath3D" component={StoryVideo} calculateMetadata={calculateStoryMetadata} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={{ story: math3d, lang: 'en', voice: 'auto' }} />
      {/* video-core motion presets + caption styles (review only). --props='{"lang":"te","style":"build"}' */}
      {/* Maths animation prototype (review only): equations, step transforms, graph, camera. */}
      <Composition id="ShowcaseMath" component={MathDemo} width={1920} height={1080} fps={30} durationInFrames={MATH_DEMO_FRAMES} defaultProps={{ ground: 'ink' }} />
      {/* Maths board sample lesson (review only): what an eigenvector means. */}
      <Composition id="ShowcaseMathsBoard" component={MathsBoard} width={1920} height={1080} fps={30} durationInFrames={MATHS_BOARD_FRAMES} defaultProps={{ voice: true }} />
      {/* Maths short, one story in three looks: --props='{"look":"muggu"}' (night-glow, muggu, poster). */}
      <Composition id="ShowcaseMathsShort" component={MathsShort} width={1080} height={1920} fps={30} durationInFrames={MATHS_SHORT_FRAMES} defaultProps={{ look: 'night-glow' }} />
      {/* Meaning-driven motion prototype (review only): --props='{"run":"lock"}' */}
      <Composition id="ShowcaseMeaning" component={MeaningDemo} width={1920} height={1080} fps={30} durationInFrames={meaningFrames('wall')} calculateMetadata={({ props }) => ({ durationInFrames: meaningFrames(props.run ?? 'wall') })} defaultProps={{ run: 'wall', voice: true }} />
      <Composition id="ShowcaseMotion" component={MotionReel} width={1920} height={1080} fps={30} durationInFrames={REEL_FRAMES} defaultProps={{}} />
      <Composition id="ShowcaseCaptionsShort" component={CaptionPreview} calculateMetadata={calculateCaptionPreview} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ story: demo, lang: 'en', style: 'karaoke', scenes: 2, guides: false }} />
      <Composition id="ShowcaseCaptionsLandscape" component={CaptionPreview} calculateMetadata={calculateCaptionPreview} width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={{ story: demo, lang: 'en', style: 'standard', scenes: 2, guides: false }} />
    </>
  );
}
