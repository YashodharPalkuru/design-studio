// One style-library scene per render: composition ShowcaseStyle, prop demo = "<style>/<scene>".
import React from 'react';
import { staticFile } from 'remotion';
import { StyleScene, type SceneProps } from '../../video-core/styles/index.tsx';

export const STYLE_FRAMES = 240;
/** Preview-only inputs for scenes that need real media (credits in public/styles-preview/CREDITS.md). */
const PREVIEW_PROPS: Record<string, () => SceneProps> = {
  'orbit-view/imagery-dive': () => ({ images: [0, 1, 2].map((i) => staticFile(`styles-preview/hyderabad-${i}.jpg`)), label: 'SENTINEL-2', values: [78.4867, 17.385, 786] }),
};
/** Archive Desk previews: six NASA photographs of Goddard's rocket work (public/styles-preview/archive/CREDITS.md). */
const ARCHIVE_SCANS = () => ({ images: ['msfc-9132833', 'msfc-9138033', 'gsfc-e002224', 'gsfc-e002225', 'gsfc-e002210', 'gsfc-e002202'].map((n) => staticFile(`styles-preview/archive/${n}.jpg`)) });
for (const id of ['negative-develops', 'line-lights-up', 'two-records', 'table-index']) PREVIEW_PROPS[`archive-table/${id}`] = ARCHIVE_SCANS;
/** `props` (optional) overrides the preview inputs, e.g. to check a scene with a channel's own subject or Telugu text. */
export const StyleSheet: React.FC<{ demo: string; props?: SceneProps }> = ({ demo, props }) => <StyleScene scene={demo} props={props ? { ...PREVIEW_PROPS[demo]?.(), ...props } : PREVIEW_PROPS[demo]?.()} />;
