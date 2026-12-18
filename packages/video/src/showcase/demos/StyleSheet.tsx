// One style-library scene per render: composition ShowcaseStyle, prop demo = "<style>/<scene>".
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { loadFonts } from '../../video-core/fonts.ts';
import { sceneOf } from '../../video-core/styles/index.ts';

export const STYLE_FRAMES = 240;
export const StyleSheet: React.FC<{ demo: string }> = ({ demo }) => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(handle)); }, [handle]);
  const [style, id] = demo.split('/');
  const def = sceneOf(style, id);
  if (!def) return <AbsoluteFill style={{ background: 'red' }} />;
  const C = def.Component;
  return <C />;
};
