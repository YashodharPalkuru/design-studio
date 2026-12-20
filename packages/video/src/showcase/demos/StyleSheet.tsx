// One style-library scene per render: composition ShowcaseStyle, prop demo = "<style>/<scene>".
import React from 'react';
import { staticFile } from 'remotion';
import { StyleScene, type SceneProps } from '../../video-core/styles/index.tsx';

export const STYLE_FRAMES = 240;
/** Preview-only inputs for scenes that need real media (credits in public/styles-preview/CREDITS.md). */
export const PREVIEW_PROPS: Record<string, () => SceneProps> = {
  'orbit-view/imagery-dive': () => ({ images: [0, 1, 2].map((i) => staticFile(`styles-preview/hyderabad-${i}.jpg`)), label: 'SENTINEL-2', values: [78.4867, 17.385, 786] }),
};
/** Archive Desk previews: six NASA photographs of Goddard's rocket work (public/styles-preview/archive/CREDITS.md). */
const ARCHIVE_SCANS = () => ({ images: ['msfc-9132833', 'msfc-9138033', 'gsfc-e002224', 'gsfc-e002225', 'gsfc-e002210', 'gsfc-e002202'].map((n) => staticFile(`styles-preview/archive/${n}.jpg`)) });
for (const id of ['negative-develops', 'line-lights-up', 'two-records', 'table-index']) PREVIEW_PROPS[`archive-table/${id}`] = ARCHIVE_SCANS;
/** Manga Action and History Comic previews: generated hero drawings (public/styles-preview/heroes/CREDITS.md). */
const hero = (n: string) => staticFile(`styles-preview/heroes/${n}.png`);
const MANGA_ART = () => ({ images: ['ready', 'windup', 'release', 'follow', 'sit', 'face'].map((n) => hero(`manga-${n}`)) });
const PUPPET_ART = () => ({ images: ['sideA', 'sideB', 'upA', 'foreA', 'upB', 'foreB'].map((n) => hero(`hc-${n}`)) });
for (const id of ['speed-lines-hit', 'panel-page', 'panel-burst', 'anticipation-three', 'spread-merge', 'quiet-panel']) PREVIEW_PROPS[`manga-action/${id}`] = MANGA_ART;
for (const id of ['panel-strip', 'comic-timeline', 'cut-and-paste', 'layer-on-layer', 'wont-lie-flat', 'pin-on-the-map']) PREVIEW_PROPS[`history-comic/${id}`] = PUPPET_ART;
/** Picture heroes (generated, public/styles-preview/heroes/CREDITS.md): a laptop and a phone through the thermal palette, an archive-style lab photo. */
const pic = (n: string) => staticFile(`styles-preview/heroes/${n}.jpg`);
PREVIEW_PROPS['heat-vision/heat-reveal'] = () => ({ hero: pic('heat-laptop'), values: [92, 41, 58, 0.58, 0.55, 0.47, 0.7, 0.17, 0.44] });
PREVIEW_PROPS['heat-vision/heat-compare'] = () => ({ hero: pic('heat-phone') });
PREVIEW_PROPS['swiss-grid/grid-chapter'] = () => ({ hero: pic('swiss-tower') });
PREVIEW_PROPS['swiss-grid/big-number'] = () => ({ hero: pic('swiss-moon') });
PREVIEW_PROPS['dark-report/slow-push-quote'] = () => ({ images: [pic('dark-engineer')] });
/** The four new styles' previews: generated hero art, one set per style (public/styles-preview/heroes/CREDITS.md).
 *  Hand-Drawn: [hand with marker]; Picture Book: [girl walking, girl in wonder, girl sitting, baby elephant];
 *  Leather Puppets: [prince with bow, monkey hero, ten-headed king]; Story Scroll: [court panel, village panel, battle panel]. */
const STYLE_ART: Record<string, () => SceneProps> = {
  'sketch-board': () => ({ images: [hero('sketch-hand')] }),
  'picture-book': () => ({ images: ['kid-walk', 'kid-wonder', 'kid-sit', 'elephant'].map((n) => hero(`book-${n}`)) }),
  'leather-puppet': () => ({ images: ['rama', 'hanuman', 'ravana'].map((n) => hero(`puppet-${n}`)) }),
  'story-scroll': () => ({ images: ['court', 'village', 'battle'].map((n) => staticFile(`styles-preview/heroes/scroll-${n}.jpg`)) }),
};
const previewOf = (demo: string) => PREVIEW_PROPS[demo]?.() ?? STYLE_ART[demo.split('/')[0]]?.();
/** `props` (optional) overrides the preview inputs, e.g. to check a scene with a channel's own subject or Telugu text. */
export const StyleSheet: React.FC<{ demo: string; props?: SceneProps }> = ({ demo, props }) => <StyleScene scene={demo} props={props ? { ...previewOf(demo), ...props } : previewOf(demo)} />;
