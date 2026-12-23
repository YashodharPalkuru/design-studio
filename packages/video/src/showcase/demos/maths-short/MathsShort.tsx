// Review only: one maths short in three looks, to pick a style. Composition ShowcaseMathsShort, prop `look`.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFonts } from '../../../video-core/fonts.ts';
import { H, LOOKS, W, type Look, type LookName } from './looks.ts';
import { drawShort, SHORT_SECONDS } from './story.ts';

export const MATHS_SHORT_FRAMES = Math.round(SHORT_SECONDS * 30);

export const MathsShort: React.FC<{ look: LookName }> = ({ look }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), ref = useRef<HTMLCanvasElement>(null), made = useRef<Look | null>(null);
  const [ready, setReady] = useState(false), [handle] = useState(() => delayRender('fonts for the maths short'));
  useEffect(() => { loadFonts().then(() => Promise.all(['700 40px "Space Grotesk"', '700 40px "Alegreya Sans"', '400 40px "Anton"'].map((f) => document.fonts.load(f, 'abc = θ')))).then(() => { setReady(true); continueRender(handle); }, (e) => { console.error(e); continueRender(handle); }); }, [handle]);
  useLayoutEffect(() => {
    if (!ready || !ref.current) return;
    made.current ??= LOOKS[look](ref.current.getContext('2d')!);
    drawShort(made.current, frame / fps);
  }, [ready, frame, fps, look]);
  return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{ width: '100%', height: '100%' }} /><Audio src={staticFile('showcase/maths-short/voice.mp3')} /></AbsoluteFill>;
};
