import type { GroundName } from '../../video-core/grounds.ts';
// Review reel: every signature move once, each scene handing over with a different transition. Not channel content.
import React, { useEffect, useState } from 'react';
import { AbsoluteFill, Sequence, continueRender, delayRender } from 'remotion';
import tokens from '../../video-core/tokens.ts';
import { VideoProvider, useVideo } from '../../video-core/context.tsx';
import { loadFonts } from '../../video-core/fonts.ts';
import { Ground, Chip } from '../../video-core/components/basics.tsx';
import { SceneTransition } from '../../video-core/motion/SceneTransition.tsx';
import { DrawOn, Mark, PopIn, Reveal, Spotlight } from '../../video-core/motion/moves.tsx';
import type { TransitionName } from '../../video-core/motion/transitions.ts';

export const REEL_SCENE_F = 75; // 2.5 s at 30 fps
const ORDER: Array<{ id: string; enter: TransitionName; exit: TransitionName }> = [
  { id: 'reveal', enter: 'cut', exit: 'dotWipe' },
  { id: 'pop', enter: 'dotWipe', exit: 'iris' },
  { id: 'spot', enter: 'iris', exit: 'lineWipe' },
  { id: 'pan', enter: 'lineWipe', exit: 'pan' },
  { id: 'zoom', enter: 'pan', exit: 'zoomThrough' },
  { id: 'end', enter: 'zoomThrough', exit: 'fade' },
];
export const REEL_FRAMES = ORDER.length * REEL_SCENE_F;

function useFontsReady() {
  const [h] = useState(() => delayRender('video-core fonts'));
  useEffect(() => { loadFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
}

export function MotionReel({ ground = 'light' }: { ground?: GroundName }) {
  useFontsReady();
  return (
    <VideoProvider ground={ground} lang="en">
      <Ground />
      {ORDER.map((s, i) => (
        <Sequence key={s.id} from={i * REEL_SCENE_F} durationInFrames={REEL_SCENE_F} name={`${s.id}: ${s.enter} → ${s.exit}`}>
          <SceneTransition enter={s.enter} exit={s.exit} duration={REEL_SCENE_F}>
            <ReelScene id={s.id} exit={s.exit} />
          </SceneTransition>
        </Sequence>
      ))}
    </VideoProvider>
  );
}

function Label({ move, next }: { move: string; next: string }) {
  const t = useVideo();
  return (
    <div style={{ position: 'absolute', left: t.px(128), top: t.px(96), ...t.text('label'), color: t.c.ink2 }}>
      {move} <span style={{ color: t.c.accentText }}>→ {next}</span>
    </div>
  );
}

function ReelScene({ id, exit }: { id: string; exit: TransitionName }) {
  const t = useVideo(); const h1 = t.text('h1'); const h2 = t.text('h2');
  const center: React.CSSProperties = { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: t.space(5) };
  if (id === 'reveal') return (
    <AbsoluteFill>
      <Label move="Reveal + Mark" next={exit} />
      <div style={{ ...center }}>
        <div style={{ ...h1, color: t.c.ink }}>
          {['How', 'does', 'a', 'packet'].map((w, i) => <React.Fragment key={w}><Reveal at={150 + i * tokens.motion.stagger}>{w}</Reveal>{' '}</React.Fragment>)}
          <Reveal at={150 + 4 * tokens.motion.stagger}><Mark at={1100}>travel?</Mark></Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
  if (id === 'pop') return (
    <AbsoluteFill>
      <Label move="PopIn + DrawOn" next={exit} />
      <DrawOn d="M 560 560 C 760 400, 1160 400, 1360 560" at={700} tone="accent" weight="base" />
      <DrawOn d="M 560 600 C 760 760, 1160 760, 1360 600" at={1000} tone="muted" weight="thin" dashed />
      {[{ x: 420, label: 'Phone' }, { x: 1240, label: 'Server' }].map((n, i) => (
        <div key={n.label} style={{ position: 'absolute', left: t.px(n.x), top: t.px(500) }}>
          <PopIn at={200 + i * 250} origin="50% 50%"><div style={{ width: t.px(260), height: t.px(120), borderRadius: t.px(tokens.radius.md), background: t.c.surface, boxShadow: t.shadow.lift, display: 'flex', alignItems: 'center', justifyContent: 'center', ...t.text('h3'), color: t.c.ink }}>{n.label}</div></PopIn>
        </div>
      ))}
    </AbsoluteFill>
  );
  if (id === 'spot') return (
    <AbsoluteFill>
      <Label move="Spotlight" next={exit} />
      {['DNS', 'TCP', 'TLS', 'HTTP'].map((s, i) => (
        <div key={s} style={{ position: 'absolute', left: t.px(200 + i * 400), top: t.px(420), width: t.px(320), height: t.px(240), borderRadius: t.px(tokens.radius.md), background: t.c.surface, boxShadow: t.shadow.lift, display: 'flex', alignItems: 'center', justifyContent: 'center', ...h2, color: t.c.ink }}>{s}</div>
      ))}
      <Spotlight box={{ x: 1000, y: 420, w: 320, h: 240 }} at={500} />
    </AbsoluteFill>
  );
  if (id === 'pan') return (
    <AbsoluteFill>
      <Label move="Step 1 of 2" next={exit} />
      <div style={center}><div style={{ ...h2, color: t.c.ink }}>Step 1: <Mark at={400} kind="fill">resolve</Mark> the name</div></div>
    </AbsoluteFill>
  );
  if (id === 'zoom') return (
    <AbsoluteFill>
      <Label move="Step 2 of 2" next={exit} />
      <div style={center}>
        <div style={{ ...h2, color: t.c.ink }}>Step 2: open a connection</div>
        <div style={{ display: 'flex', gap: t.space(3) }}><Chip text="SYN" at={300} /><Chip text="SYN-ACK" at={450} /><Chip text="ACK" tone="accent" at={600} /></div>
      </div>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      <Label move="One level deeper" next={exit} />
      <div style={center}><div style={{ ...h1, color: t.c.ink }}><Reveal at={250}>Inside</Reveal> <Reveal at={340}>the</Reveal> <Reveal at={430}><span style={{ color: t.c.accentText }}>handshake</span></Reveal></div></div>
    </AbsoluteFill>
  );
}
