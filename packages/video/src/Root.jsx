import React from 'react';
import { Composition, Still } from 'remotion';
import { videoTokens } from './generated/video-tokens.js';
import { SafeZones, SampleShort, SampleSquare, SampleVideo, ThumbnailStill } from './compositions/samples.jsx';
import { AvatarReel, AvatarSheet, StoryVideo, calculateStoryMetadata } from './bit/StoryVideo.tsx';
import demo from './bit/stories/demo.json';
import { MotionReel, REEL_FRAMES } from './bit/demos/MotionReel.tsx';
import { MathDemo, MATH_DEMO_FRAMES } from './bit/demos/MathDemo.tsx';
import { CaptionPreview, calculateCaptionPreview } from './bit/demos/CaptionsPreview.tsx';
import { IconSheet } from './video-core/icons/IconSheet.tsx';
import { PartsReel } from './bit/demos/PartsReel.tsx';
import { Banner, EndScreen, PlaylistCover, ShortsCover } from './bit/branding/Branding.tsx';
import { ProfileConcept } from './bit/branding/ProfileConcepts.tsx';
import { BANNER, END_SCREEN, PLAYLIST, PROFILE, SHORTS, WATERMARK } from './bit/branding/specs.ts';
import { ThumbnailStill as BitThumbnail } from './bit/thumbs/Thumbnail.tsx';
import thumbs from './bit/stories/thumbs.json';
import templates from './bit/stories/templates.json';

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
      {/* Bit Explorer channel kit: storyboard-driven, voice-synced. --props='{"lang":"te"}' */}
      <Composition id="BitDemo" component={StoryVideo} calculateMetadata={calculateStoryMetadata} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={{ story: demo, lang: 'en', voice: 'auto' }} />
      <Still id="BitAvatars" component={AvatarSheet} width={1920} height={1080} defaultProps={{ mode: 'light', sheet: 'poses', look: 'bit' }} />
      <Still id="BitIcons" component={IconSheet} width={1920} height={1080} defaultProps={{ mode: 'light', page: 0 }} />
      <Composition id="BitParts" component={PartsReel} width={1920} height={1080} fps={30} durationInFrames={9 * 120} defaultProps={{ mode: 'light' }} />
      <Composition id="BitTemplates" component={StoryVideo} calculateMetadata={calculateStoryMetadata} width={1920} height={1080} fps={30} durationInFrames={900} defaultProps={{ story: templates, lang: 'en', voice: 'auto' }} />
      {/* Thumbnails: a short composition so entry springs settle; render the last frame at scale 2 (3840 x 2160). */}
      <Composition id="BitThumb" component={BitThumbnail} width={1920} height={1080} fps={30} durationInFrames={60} defaultProps={{ thumb: thumbs.thumbs[0], lang: 'en', variant: 'A', guides: false }} />
      <Composition id="BitAvatarReel" component={AvatarReel} width={1920} height={1080} fps={30} durationInFrames={360} defaultProps={{ mode: 'light', outfit: 'casual', look: 'bit' }} />
      {/* @BitExplorer channel art (src/bit/branding). Render all: npm run bit:branding */}
      <Still id="BitBanner" component={Banner} width={BANNER.width} height={BANNER.height} defaultProps={{ mode: 'light', guides: false }} />
      <Still id="BitProfile" component={ProfileConcept} width={PROFILE.width} height={PROFILE.height} defaultProps={{ concept: 'wow' }} />
      <Still id="BitProfileConcept" component={ProfileConcept} width={PROFILE.width} height={PROFILE.height} defaultProps={{ concept: 'classic' }} />
      <Still id="BitWatermark" component={ProfileConcept} width={WATERMARK.width} height={WATERMARK.height} defaultProps={{ concept: 'wow' }} />
      <Composition id="BitEndScreen" component={EndScreen} width={END_SCREEN.width} height={END_SCREEN.height} fps={30} durationInFrames={END_SCREEN.seconds * 30} defaultProps={{ mode: 'light', guides: false }} />
      <Still id="BitPlaylistCover" component={PlaylistCover} width={PLAYLIST.width} height={PLAYLIST.height} defaultProps={{ mode: 'light' }} />
      <Still id="BitShortsCover" component={ShortsCover} width={SHORTS.width} height={SHORTS.height} defaultProps={{ mode: 'light', guides: false }} />
      {/* Bit Explorer motion presets + caption styles (review only). --props='{"lang":"te","style":"build"}' */}
      {/* Maths animation prototype (review only): equations, step transforms, graph, camera. */}
      <Composition id="BitMathDemo" component={MathDemo} width={1920} height={1080} fps={30} durationInFrames={MATH_DEMO_FRAMES} defaultProps={{ mode: 'dark' }} />
      <Composition id="BitMotionReel" component={MotionReel} width={1920} height={1080} fps={30} durationInFrames={REEL_FRAMES} defaultProps={{ mode: 'light' }} />
      <Composition id="BitCaptionsShort" component={CaptionPreview} calculateMetadata={calculateCaptionPreview} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ story: demo, lang: 'en', style: 'karaoke', mode: 'light', scenes: 2, guides: false }} />
      <Composition id="BitCaptionsLandscape" component={CaptionPreview} calculateMetadata={calculateCaptionPreview} width={1920} height={1080} fps={30} durationInFrames={300} defaultProps={{ story: demo, lang: 'en', style: 'standard', mode: 'light', scenes: 2, guides: false }} />
    </>
  );
}
