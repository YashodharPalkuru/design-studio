// The style library: every style's look (palette, fonts, feel) and its signature scenes. A video uses a style as its
// base, or calls one scene as a guest inside another style's video. The platform's style files (video-platform
// templates/styles/<id>/style.json) carry the camera grammar, transitions, sound and "good for" tags.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { loadFonts } from '../fonts.ts';
import type { Look, SceneProps } from './shared.tsx';
import { SCENE_CATALOG } from './catalog.ts';
import { TITLE_LOOKS, TITLE_COMPONENTS } from './titles.tsx';
import { WHERE_LOOKS, WHERE_COMPONENTS } from './where.tsx';
import { NUMBER_LOOKS, NUMBER_COMPONENTS } from './numbers.tsx';
import { INSIDE_LOOKS, INSIDE_COMPONENTS } from './inside.tsx';
import { WORLD_LOOKS, WORLD_COMPONENTS } from './worlds.tsx';

export * from './shared.tsx';
export { SCENE_CATALOG, type SceneMeta } from './catalog.ts';

export const STYLE_LOOKS: Look[] = [...TITLE_LOOKS, ...WHERE_LOOKS, ...NUMBER_LOOKS, ...INSIDE_LOOKS, ...WORLD_LOOKS];
export const STYLE_COMPONENTS: Record<string, React.FC<SceneProps>> = { ...TITLE_COMPONENTS, ...WHERE_COMPONENTS, ...NUMBER_COMPONENTS, ...INSIDE_COMPONENTS, ...WORLD_COMPONENTS };
export const sceneOf = (style: string, id: string) => {
  const meta = SCENE_CATALOG.find((s) => s.style === style && s.id === id);
  const Component = STYLE_COMPONENTS[`${style}/${id}`];
  return meta && STYLE_COMPONENTS[`${style}/${id}`] ? { ...meta, Component } : undefined;
};

/**
 * One library scene as a ready component for a channel's Remotion project: loads the kit fonts (copy them into the
 * project's public/ with copyFonts from '@studio/video-core/node'), then draws `<style>/<id>` with its props.
 * An unknown scene draws a red frame that names it, so a typo shows on the first render.
 */
export const StyleScene: React.FC<{ scene: string; props?: SceneProps }> = ({ scene, props }) => {
  const [handle] = useState(() => delayRender(`fonts for ${scene}`));
  useEffect(() => { loadFonts().then(() => continueRender(handle), () => continueRender(handle)); }, [handle]);
  const [style, id] = scene.split('/');
  const def = sceneOf(style, id);
  if (!def) return <AbsoluteFill style={{ background: '#c62828', color: '#fff', fontSize: 48, padding: 80 }}>unknown style scene: {scene}</AbsoluteFill>;
  const C = def.Component;
  return <C {...(props ?? {})} />;
};
