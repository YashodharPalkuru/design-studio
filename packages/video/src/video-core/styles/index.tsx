// The style library: every style's look (palette, fonts, feel) and its signature scenes. A video uses a style as its
// base, or calls one scene as a guest inside another style's video. The platform's style files (video-platform
// templates/styles/<id>/style.json) carry the camera grammar, transitions, sound and "good for" tags.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, staticFile } from 'remotion';
import { loadFonts } from '../fonts.ts';
import type { Look, SceneProps } from './shared.tsx';
import { Pace } from './shared.tsx';
import { SCENE_CATALOG, STYLE_ALIASES } from './catalog.ts';
import { Finished, finishOf, type Finish } from './finish.tsx';
import { TITLE_LOOKS, TITLE_COMPONENTS } from './titles.tsx';
import { WHERE_LOOKS, WHERE_COMPONENTS } from './where.tsx';
import { NUMBER_LOOKS, NUMBER_COMPONENTS } from './numbers.tsx';
import { INSIDE_LOOKS, INSIDE_COMPONENTS } from './inside.tsx';
import { WORLD_LOOKS, WORLD_COMPONENTS } from './worlds.tsx';
import { COMIC_LOOKS, COMIC_COMPONENTS } from './comic.tsx';
import { CIRCUIT_LOOKS, CIRCUIT_COMPONENTS } from './circuit.tsx';
import { CUTAWAY_LOOKS, CUTAWAY_COMPONENTS } from './cutaway.tsx';
import { HOLO_LOOKS, HOLO_COMPONENTS } from './holo.tsx';
import { SCREEN_LOOKS, SCREEN_COMPONENTS } from './screen.tsx';
// Signature scenes with drawn heroes (Silhouette Beat, Manga Action, Size Zoom, Word Flash); their Looks live with the style's first scenes.
import { SILHOUETTE_COMPONENTS } from './silhouette.tsx';
import { MANGA_COMPONENTS } from './manga.tsx';
import { SCALE_ZOOM_COMPONENTS } from './scalezoom.tsx';
import { WORD_FLASH_COMPONENTS } from './wordflash.tsx';
// Signature scenes on real material (3D Map, Metro Map, Archive Desk, 3D Scan); their Looks live with the style's first scenes.
import { MAP_STORY_COMPONENTS } from './mapstory.tsx';
import { LASER_SCAN_COMPONENTS } from './laserscan.tsx';
import { METRO_COMPONENTS } from './metro.tsx';
import { ARCHIVE_COMPONENTS } from './archive.tsx';
// Signature scenes for print-scroll, history-comic, neon-sign and secret-agent (their Looks live in titles/worlds).
import { PRINT_SCROLL_COMPONENTS } from './print-scroll.tsx';
import { HISTORY_COMIC_COMPONENTS } from './history-comic.tsx';
import { NEON_SIGN_COMPONENTS } from './neon-sign.tsx';
import { SECRET_AGENT_COMPONENTS } from './secret-agent.tsx';
const SIGNATURE_C_COMPONENTS: Record<string, React.FC<SceneProps>> = { ...PRINT_SCROLL_COMPONENTS, ...HISTORY_COMIC_COMPONENTS, ...NEON_SIGN_COMPONENTS, ...SECRET_AGENT_COMPONENTS };
// Look pass: Painted and Line Art (new Looks), Tiny World and Pixel Quest scenes in real 3D (Looks in worlds.tsx).
import { PAINTED_LOOKS, PAINTED_COMPONENTS } from './painted.tsx';
import { LINE_ART_LOOKS, LINE_ART_COMPONENTS } from './line-art.tsx';
import { TINY_WORLD_COMPONENTS } from './tiny-world.tsx';
import { DIORAMA_COMPONENTS } from './diorama.tsx';
// Storybook styles for young children (Crayon Book).
import { CRAYON_LOOKS, CRAYON_COMPONENTS } from './crayon.tsx';
// Folk theatre styles (Shadow Puppet).
import { PUPPET_LOOKS, PUPPET_COMPONENTS } from './puppet.tsx';
// Explainer styles drawn live by a hand (Sketch Note).
import { SKETCH_LOOKS, SKETCH_COMPONENTS } from './sketch.tsx';
// Painted narrative scroll (Cheriyal Scroll).
import { CHERIYAL_LOOKS, CHERIYAL_COMPONENTS } from './cheriyal.tsx';
// A voice's own notes as the picture (Dusk River, Muggu).
import { SONG_LOOKS, SONG_COMPONENTS } from './song.tsx';
import { SCHOOL_LOOKS, SCHOOL_COMPONENTS } from './song-school.tsx';
// Music lessons (Old Radio, Palm Leaf, Lamp Hall, Star Path, Paper Steps).
import { RADIO_LOOKS, RADIO_COMPONENTS } from './song-radio.tsx';
import { LEAF_LOOKS, LEAF_COMPONENTS } from './song-leaf.tsx';
import { LAMP_LOOKS, LAMP_COMPONENTS } from './song-lamps.tsx';
import { STAR_LOOKS, STAR_COMPONENTS } from './song-stars.tsx';
import { STEP_LOOKS, STEP_COMPONENTS } from './song-steps.tsx';
// School maths drawn as light over a town at night (Night Glow); its scenes also lay out tall, for Shorts.
import { NIGHT_GLOW_LOOKS, NIGHT_GLOW_COMPONENTS } from './night-glow.tsx';

export * from './shared.tsx';
export type { Song, SongBeat, SongNote, SongPart, Swara } from './song-notes.ts';
export { SCENE_CATALOG, STYLE_ALIASES, type SceneMeta } from './catalog.ts';
export * from './finish.tsx';
export * from './sequence.tsx';

export const STYLE_LOOKS: Look[] = [...TITLE_LOOKS, ...WHERE_LOOKS, ...NUMBER_LOOKS, ...INSIDE_LOOKS, ...WORLD_LOOKS, ...COMIC_LOOKS, ...CIRCUIT_LOOKS, ...CUTAWAY_LOOKS, ...HOLO_LOOKS, ...SCREEN_LOOKS, ...PAINTED_LOOKS, ...LINE_ART_LOOKS, ...CRAYON_LOOKS, ...PUPPET_LOOKS, ...SKETCH_LOOKS, ...CHERIYAL_LOOKS, ...NIGHT_GLOW_LOOKS, ...SONG_LOOKS, ...SCHOOL_LOOKS, ...RADIO_LOOKS, ...LEAF_LOOKS, ...LAMP_LOOKS, ...STAR_LOOKS, ...STEP_LOOKS];
export const STYLE_COMPONENTS: Record<string, React.FC<SceneProps>> = { ...TITLE_COMPONENTS, ...WHERE_COMPONENTS, ...NUMBER_COMPONENTS, ...INSIDE_COMPONENTS, ...WORLD_COMPONENTS, ...COMIC_COMPONENTS, ...CIRCUIT_COMPONENTS, ...CUTAWAY_COMPONENTS, ...HOLO_COMPONENTS, ...SCREEN_COMPONENTS, ...SILHOUETTE_COMPONENTS, ...MANGA_COMPONENTS, ...SCALE_ZOOM_COMPONENTS, ...WORD_FLASH_COMPONENTS, ...MAP_STORY_COMPONENTS, ...LASER_SCAN_COMPONENTS, ...METRO_COMPONENTS, ...ARCHIVE_COMPONENTS, ...SIGNATURE_C_COMPONENTS, ...PAINTED_COMPONENTS, ...LINE_ART_COMPONENTS, ...TINY_WORLD_COMPONENTS, ...DIORAMA_COMPONENTS, ...CRAYON_COMPONENTS, ...PUPPET_COMPONENTS, ...SKETCH_COMPONENTS, ...CHERIYAL_COMPONENTS, ...NIGHT_GLOW_COMPONENTS, ...SONG_COMPONENTS, ...SCHOOL_COMPONENTS, ...RADIO_COMPONENTS, ...LEAF_COMPONENTS, ...LAMP_COMPONENTS, ...STAR_COMPONENTS, ...STEP_COMPONENTS };
export const sceneOf = (styleName: string, id: string) => {
  const style = STYLE_ALIASES[styleName] ?? styleName;
  const meta = SCENE_CATALOG.find((s) => s.style === style && s.id === id);
  const Component = STYLE_COMPONENTS[`${style}/${id}`];
  return meta && STYLE_COMPONENTS[`${style}/${id}`] ? { ...meta, Component } : undefined;
};

/** A picture path from a storyboard ("media/bridge.jpg", "public/media/bridge.jpg") points into the project's public/
 *  folder; a URL, a data URI or an already resolved path ("/..." from staticFile) is used as it is, and an empty place in `images` stays empty. */
export const mediaSrc = (src: string) => (!src || /^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(src) ? src : staticFile(src.replace(/^\.?\/?(?:public\/)?/, '')));
/** The scene's `images` and `hero` with project paths resolved, so a channel's own photos (vp media get) draw. */
export const resolveMedia = (props?: SceneProps): SceneProps => !props ? {} : {
  ...props,
  ...(props.images ? { images: props.images.map(mediaSrc) } : {}),
  ...(props.hero ? { hero: mediaSrc(props.hero) } : {}),
};

/**
 * One library scene as a ready component for a channel's Remotion project: loads the kit fonts (copy them into the
 * project's public/ with copyFonts from '@studio/video-core/node'), then draws `<style>/<id>` with its props.
 * An unknown scene draws a red frame that names it, so a typo shows on the first render.
 */
export const StyleScene: React.FC<{ scene: string; props?: SceneProps; /** The style's finish (grain, light, glow, camera drift); false for a flat render, or parts to change. */ finish?: false | Partial<Finish> }> = ({ scene, props, finish }) => {
  const [handle] = useState(() => delayRender(`fonts for ${scene}`));
  useEffect(() => { loadFonts().then(() => continueRender(handle), () => continueRender(handle)); }, [handle]);
  const [style, id] = scene.split('/');
  const def = sceneOf(style, id);
  if (!def) return <AbsoluteFill style={{ background: '#c62828', color: '#fff', fontSize: 48, padding: 80 }}>unknown style scene: {scene}</AbsoluteFill>;
  const C = def.Component;
  const pace = props?.pace && props.pace > 0 ? props.pace : 1;
  return <Pace.Provider value={pace}><Finished finish={finishOf(def.style, finish, def.id)}><C {...resolveMedia(props)} /></Finished></Pace.Provider>;
};
