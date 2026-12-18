// One style-library scene per render: composition ShowcaseStyle, prop demo = "<style>/<scene>".
import React from 'react';
import { StyleScene } from '../../video-core/styles/index.tsx';

export const STYLE_FRAMES = 240;
export const StyleSheet: React.FC<{ demo: string }> = ({ demo }) => <StyleScene scene={demo} />;
