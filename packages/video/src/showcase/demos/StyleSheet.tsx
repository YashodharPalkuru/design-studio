// One style-library scene per render: composition ShowcaseStyle, prop demo = "<style>/<scene>".
import React from 'react';
import { DEMO_LESSON, DEMO_SONG } from '../../video-core/styles/song-notes.ts';
import { staticFile } from 'remotion';
import { StyleScene, type SceneProps } from '../../video-core/styles/index.tsx';
import { TextLint } from './TextLint.tsx';

export const STYLE_FRAMES = 240;
/** Preview-only inputs for scenes that need real media (credits in public/styles-preview/CREDITS.md). */
export const PREVIEW_PROPS: Record<string, () => SceneProps> = {
  // Word Flash: one cel-drawn heroine in three views (back, three-quarter, profile) on one canvas
  ...Object.fromEntries(['flash-saw', 'speaker-rail', 'head-turn'].map((n) => [`word-flash/${n}`, () => ({ images: ['back', 'turn', 'profile'].map((v) => staticFile(`styles-preview/heroes/wf-${v}.png`)) })])),
  'orbit-view/imagery-dive': () => ({ images: [0, 1, 2].map((i) => staticFile(`styles-preview/hyderabad-${i}.jpg`)), label: 'SENTINEL-2', values: [78.4867, 17.385, 786] }),
  'orbit-view/zoom-to-site': () => ({ images: [staticFile('styles-preview/hyderabad-2.jpg')], values: [78.4867, 17.385] }),
  // colour-returns on the real Sentinel-2 crop (71 km, the tile's black edge cropped off): Osman Sagar, the reservoir west of the city, gets its colour back;
  // the labels name what the frame shows and claim no change, since the preview has one date only
  'orbit-view/colour-returns': () => ({ images: [staticFile('styles-preview/hyderabad-west.jpg')], values: [0.17, 0.522, 0.076, 0.13], title: 'WEST OF HYDERABAD', items: ['OSMAN SAGAR'], sub: 'Sentinel-2, Feb 2024' }),
};
/** Archive Desk previews: six NASA photographs of Goddard's rocket work (public/styles-preview/archive/CREDITS.md). */
const ARCHIVE_SCANS = () => ({ images: ['msfc-9132833', 'msfc-9138033', 'gsfc-e002224', 'gsfc-e002225', 'gsfc-e002210', 'gsfc-e002202'].map((n) => staticFile(`styles-preview/archive/${n}.jpg`)) });
for (const id of ['negative-develops', 'line-lights-up', 'two-records', 'table-index']) PREVIEW_PROPS[`archive-table/${id}`] = ARCHIVE_SCANS;
// captions for the first three scans, from public/styles-preview/archive/CREDITS.md
PREVIEW_PROPS['archive-table/photo-slide'] = () => ({ ...ARCHIVE_SCANS(), items: ['Auburn, March 1926', 'The rocket, Figure 1', 'Same day, filed 2017'] });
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
PREVIEW_PROPS['heat-vision/scan-to-heat'] = () => ({ hero: pic('heat-laptop'), title: 'LAPTOP, LID OPEN', items: ['CPU'], values: [92, 0.58, 0.55] });
PREVIEW_PROPS['neon-sign/strike-in-sequence'] = () => ({ hero: pic('dark-engineer') });
PREVIEW_PROPS['metro-map/you-are-here'] = () => ({ hero: pic('swiss-tower') });
PREVIEW_PROPS['secret-agent/dossier'] = () => ({ hero: pic('dark-lab') });
PREVIEW_PROPS['swiss-grid/grid-chapter'] = () => ({ hero: pic('swiss-tower') });
PREVIEW_PROPS['swiss-grid/big-number'] = () => ({ hero: pic('swiss-moon') });
PREVIEW_PROPS['dark-report/slow-push-quote'] = () => ({ images: [pic('dark-engineer')] });
/** Storybook and theatre heroes (generated, public/styles-preview/heroes/CREDITS.md): leather puppets, scroll panels, a picture-book girl, a real hand. */
const PUPPETS = () => ({ images: ['rama', 'hanuman', 'ravana', 'tree', 'temple'].map((n) => hero(`puppet-${n}`)) });
for (const id of ['lamp-up', 'two-face', 'shadow-grow', 'long-road']) PREVIEW_PROPS[`shadow-puppet/${id}`] = PUPPETS;
const SCROLLS = (n: string[]) => n.map((x) => staticFile(`styles-preview/heroes/scroll-${x}.jpg`));
PREVIEW_PROPS['cheriyal-scroll/scroll-unroll'] = () => ({ images: SCROLLS(['village']) });
PREVIEW_PROPS['cheriyal-scroll/panel-to-panel'] = () => ({ images: SCROLLS(['village', 'court', 'battle']), items: ['The village draws water at dawn', 'The king hears of the thieves', 'The thieves are driven out'] });
const BOOK = () => ({ images: [hero('book-kid-wonder'), hero('book-elephant')] });
PREVIEW_PROPS['crayon-book/scribble-in'] = BOOK;
PREVIEW_PROPS['crayon-book/big-small'] = BOOK;
PREVIEW_PROPS['crayon-book/count-along'] = () => ({ images: [hero('crayon-mango')] });
PREVIEW_PROPS['crayon-book/wash-reveal'] = () => ({ images: [hero('crayon-owl')] });
PREVIEW_PROPS['cheriyal-scroll/procession'] = () => ({ images: [hero('cheriyal-man'), hero('cheriyal-woman')] });
PREVIEW_PROPS['cheriyal-scroll/framed-one'] = () => ({ images: [hero('cheriyal-god')] });
// Song scenes play a built-in scale; the held ones start where its long high note does, beside a singer.
for (const id of ['dusk-river/held-note', 'muggu/bloom', 'star-path/one-star']) PREVIEW_PROPS[id] = () => ({ song: { ...DEMO_SONG, from: 3.8, beside: true } });
for (const id of ['old-radio/tuned-in', 'lamp-hall/all-lit', 'paper-steps/landing']) PREVIEW_PROPS[id] = () => ({ song: { ...DEMO_SONG, from: 3.8 } });
PREVIEW_PROPS['palm-leaf/one-word'] = () => { const w = DEMO_LESSON.words, held = w.notes[w.notes.length - 1]; return { song: { ...w, from: held.t - 0.2, notes: [...w.notes.slice(0, -1), { ...held, d: 4.2 }] } }; };
for (const id of ['draw-explain', 'arrow-chain', 'circle-it', 'split-board']) PREVIEW_PROPS[`sketch-note/${id}`] = () => ({ hero: hero('sketch-hand') });
PREVIEW_PROPS['dark-report/date-stamp'] = () => ({ images: [pic('dark-lab')] });
/** `props` (optional) overrides the preview inputs, e.g. to check a scene with a channel's own subject or Telugu text. */
export const StyleSheet: React.FC<{ demo: string; props?: SceneProps; lint?: boolean; /** Render at 1080x1920 (read by the composition). */ tall?: boolean }> = ({ demo, props, lint }) => {
  const scene = <StyleScene scene={demo} props={props ? { ...PREVIEW_PROPS[demo]?.(), ...props } : PREVIEW_PROPS[demo]?.()} />;
  return lint ? <TextLint>{scene}</TextLint> : scene;
};
