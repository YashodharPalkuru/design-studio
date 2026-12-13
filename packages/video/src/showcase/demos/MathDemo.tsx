import type { GroundName } from '../../video-core/grounds.ts';
// 20 s prototype: solve 2x + 3 = 11 step by step, then pan to the graph and find the same answer there.
// Review composition (ShowcaseMathDemo). Original Monodot look.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion';
import tokens from '../../video-core/tokens.ts';
import { VideoProvider, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground } from '../../video-core/components/basics.tsx';
import { Camera } from '../../video-math/Camera.tsx';
import { Equation, Tex, stepBox } from '../../video-math/Equation.tsx';
import { Axes, Plot, Segment, TrackerDot, axesMap } from '../../video-math/Graph.tsx';
import { smooth, span } from '../../video-math/rate.ts';
import type { MathTone } from '../../video-math/colors.ts';

export const MATH_DEMO_FRAMES = 600; // 20 s at 30 fps
const STEPS = [
  { tex: '2x + 3 = 11', at: 500 },
  { tex: '2x + 3 - 3 = 11 - 3', at: 2600 },
  { tex: '2x = 8', at: 4300 },
  { tex: 'x = \\frac{8}{2}', at: 5800 },
  { tex: 'x = 4', at: 7200 },
];
const COLORS: Record<string, MathTone> = { x: 'v1' };
const EQ = { x: 960, y: 560, size: 120 };
const GX: [number, number] = [-1, 6], GY: [number, number] = [-1, 16];
const GBOX = { x: 1920 + 300, y: 110, w: 1340, h: 840 };
const line = (x: number) => 2 * x + 3;
const g = axesMap(GX, GY, GBOX);

function useFontsReady() {
  const [h] = useState(() => delayRender('video-core fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
}

export function MathDemo({ ground = 'ink' }: { ground?: GroundName }) {
  useFontsReady();
  return (
    <VideoProvider ground={ground} lang="en">
      <Ground variant="plain" />
      <Camera keys={[
        { at: 0, x: 960, y: 540 },
        { at: 9300, ms: 1600, x: 2880, y: 540 },
        { at: 15900, ms: 1800, x: g.ux(4), y: g.uy(11) + 120, zoom: 1.8 },
      ]}>
        <Kicker text="Solve for x" x={960} y={330} at={200} />
        <Equation steps={STEPS} x={EQ.x} y={EQ.y} size={EQ.size} colors={COLORS} />
        <AnswerBox at={8000} />
        <Kicker text="Same answer, as a picture" x={2880} y={60} at={10200} />
        <Axes x={GX} y={GY} box={GBOX} at={10400}>
          <Plot f={line} tone="v2" at={11500} />
          <Tex tex="y = 2x + 3" x={g.ux(1.4) + 40} y={g.uy(line(1.4)) + 70} color="v2" anchor="left" at={12300} />
          <Segment from={[GX[0], 11]} to={[GX[1], 11]} tone="ink2" dashed at={12800} ms={1000} />
          <Tex tex="y = 11" x={g.ux(5.0)} y={g.uy(11) + 56} color="ink2" anchor="left" at={13500} />
          <TrackerDot f={line} from={0} to={4} at={14100} ms={1700} tone="v1" landTone="accent" pulseAt={15800}
            readout={(v) => `x = ${Number.isInteger(v) ? v : v.toFixed(2)}`} />
          <Segment from={[4, 11]} to={[4, 0]} tone="accent" dashed at={16200} ms={800} />
        </Axes>
      </Camera>
    </VideoProvider>
  );
}

function Kicker({ text, x, y, at }: { text: string; x: number; y: number; at: number }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const p = span(frame, t.ms(at), t.ms(tokens.motion.duration.slow));
  return <div style={{ position: 'absolute', left: t.px(x), top: t.px(y), transform: `translate(-50%, ${(1 - p) * t.px(20)}px)`, opacity: p, ...t.text('label'), color: t.c.ink2, whiteSpace: 'nowrap' }}>{text}</div>;
}

/** Accent box drawn around the final step: the one red "look here". */
function AnswerBox({ at }: { at: number }) {
  const t = useVideo(); const frame = useCurrentFrame();
  const p = span(frame, t.ms(at), t.ms(900));
  if (p <= 0) return null;
  const b = stepBox(STEPS[STEPS.length - 1].tex, { ...EQ, px: t.px }); const pad = t.px(36);
  return (
    <svg width={t.width} height={t.height} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <rect x={b.x - pad} y={b.y - pad} width={b.w + 2 * pad} height={b.h + 2 * pad} rx={t.px(tokens.radius.md)} fill="none" stroke={t.c.accentText} strokeWidth={t.px(tokens.stroke.base)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - smooth(p)} />
    </svg>
  );
}
