// Review stills for the presenter: poses, expressions, outfits, looks (face parts), hands. Rendered by bit-render / avatar-sheets.
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame } from 'remotion';
import { BitProvider, useBit } from '../video-core/context.tsx';
import { loadBitFonts } from '../video-core/fonts.ts';
import * as K from '../video-core/components/index.ts';
import * as Av from './avatar/Avatar.tsx';
import { EXPRESSIONS, LOOKS, OUTFITS, OUTFIT_TOPICS, POSE_NAMES, POSE_FACE, type Expression, type Hand, type PoseName } from './avatar/rig.ts';
import { HandShape } from './avatar/Avatar.tsx';
import tokens from '../video-core/tokens.ts';

export type SheetName = 'poses' | 'expressions' | 'outfits' | 'looks' | 'hands';

function useFontsReady() {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { loadBitFonts().then(() => continueRender(h), () => continueRender(h)); }, [h]);
}

export function AvatarSheet({ mode = 'light', sheet = 'poses', look = 'bit' }: { mode?: 'light' | 'dark'; sheet?: SheetName; look?: string }) {
  useFontsReady();
  return (
    <BitProvider mode={mode} lang="en">
      <K.Ground drift={false} />
      <Body sheet={sheet} look={look} />
    </BitProvider>
  );
}

function Label({ x, y, w = 300, text, accent }: { x: number; y: number; w?: number; text: string; accent?: boolean }) {
  const t = useBit();
  return <div style={{ position: 'absolute', left: t.px(x - w / 2), width: t.px(w), top: t.px(y), textAlign: 'center', ...t.text('labelS'), color: accent ? t.c.accentText : t.c.ink }}>{text}</div>;
}
function Small({ x, y, w = 300, text }: { x: number; y: number; w?: number; text: string }) {
  const t = useBit();
  return <div style={{ position: 'absolute', left: t.px(x - w / 2), width: t.px(w), top: t.px(y), textAlign: 'center', fontFamily: t.font.sans, fontSize: t.px(22), lineHeight: 1.3, color: t.c.ink2 }}>{text}</div>;
}

function Body({ sheet, look }: { sheet: SheetName; look: string }) {
  const t = useBit();
  const title = (s: string) => <div style={{ position: 'absolute', left: t.px(96), top: t.px(48), ...t.text('labelS'), color: t.c.ink2 }}>{s} · {t.mode}</div>;
  if (sheet === 'poses') {
    return (
      <>
        {title(`Avatar v2 · ${POSE_NAMES.length} poses · default face per pose · look "${look}"`)}
        {POSE_NAMES.map((p, i) => {
          const col = i % 6, row = Math.floor(i / 6); const x = 190 + col * 308, y = 500 + row * 470;
          return (
            <React.Fragment key={p}>
              <Av.Avatar pose={p as PoseName} look={look} x={x} y={y} height={360} at={-5000} />
              <Label x={x} y={y + 6} text={p} accent={p === 'point'} />
            </React.Fragment>
          );
        })}
      </>
    );
  }
  if (sheet === 'expressions') {
    return (
      <>
        {title(`Avatar v2 · ${EXPRESSIONS.length} expressions · blink + lip flap automatic · look "${look}"`)}
        {EXPRESSIONS.map((e, i) => {
          const col = i % 3, row = Math.floor(i / 3); const cx = 340 + col * 620, top = 120 + row * 470;
          return (
            <React.Fragment key={e}>
              <div style={{ position: 'absolute', left: t.px(cx - 220), top: t.px(top), width: t.px(440), height: t.px(380), overflow: 'hidden' }}>
                <Av.Avatar pose="idle" expression={e as Expression} look={look} x={220} y={1240} height={1300} at={-5000} badge={false} />
              </div>
              <Label x={cx} y={top + 392} text={e} accent={e === 'grin'} />
            </React.Fragment>
          );
        })}
      </>
    );
  }
  if (sheet === 'outfits') {
    const poses: PoseName[] = ['explain', 'hold', 'point', 'thumbsUp', 'wave'];
    return (
      <>
        {title(`Avatar v2 · ${OUTFITS.length} outfits by topic · one red detail each`)}
        {OUTFITS.map((o, i) => {
          const x = 220 + i * 370, y = 830;
          return (
            <React.Fragment key={o}>
              <Av.Avatar pose={poses[i]} outfit={o} look={look} x={x} y={y} height={640} at={-5000} />
              <Label x={x} y={y + 18} text={o} />
              <Small x={x} y={y + 70} w={320} text={OUTFIT_TOPICS[o]} />
            </React.Fragment>
          );
        })}
      </>
    );
  }
  if (sheet === 'looks') {
    const ids = Object.keys(LOOKS);
    return (
      <>
        {title('Avatar v2 · looks = swappable face parts, same rig')}
        {ids.map((id, i) => {
          const L = LOOKS[id]; const cx = 260 + i * 460;
          return (
            <React.Fragment key={id}>
              <div style={{ position: 'absolute', left: t.px(cx - 210), top: t.px(150), width: t.px(420), height: t.px(560), overflow: 'hidden' }}>
                <Av.Avatar pose="idle" expression="smile" look={id} x={210} y={1470} height={1500} at={-5000} badge={false} />
              </div>
              <Label x={cx} y={740} text={id} accent={id === 'bit'} />
              <Small x={cx} y={790} w={420} text={`hair ${L.hair} · glasses ${L.glasses} · beard ${L.beard}${L.moustache ? ' + moustache' : ''} · jaw ${L.head.jaw ?? 0}`} />
            </React.Fragment>
          );
        })}
        <Small x={960} y={930} w={1500} text="A likeness drawn from a photo is one more Look entry (custom hair path allowed). Poses, expressions, outfits and voice sync stay the same." />
      </>
    );
  }
  // hands
  const hands: Hand[] = ['open', 'fist', 'point', 'thumb', 'palm'];
  const a = tokens.avatar[t.mode];
  return (
    <>
      {title('Avatar v2 · hand shapes + PointerHand for diagrams')}
      <svg width={t.width} height={t.height} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {hands.map((h, i) => (
          <g key={h} transform={`translate(${220 + i * 220} 360) scale(3)`}>
            <line x1={0} y1={-34} x2={0} y2={0} stroke={a.line} strokeWidth={46} strokeLinecap="round" />
            <line x1={0} y1={-34} x2={0} y2={0} stroke={a.body} strokeWidth={34} strokeLinecap="round" />
            <HandShape at={{ x: 0, y: 0 }} dir={{ x: 0, y: 1 }} kind={h} side={1} skin={a.skin} line={a.line} />
          </g>
        ))}
      </svg>
      {hands.map((h, i) => <Label key={h} x={220 + i * 220} y={640} text={h} />)}
      {[0, 45, 90, 180].map((ang, i) => <Av.PointerHand key={ang} x={[1460, 1800, 1560, 1440][i]} y={[260, 330, 640, 860][i]} angle={ang} tap={false} at={-5000} />)}
      <Label x={1600} y={990} w={600} text="PointerHand · 0/45/90/180°" />
    </>
  );
}

/** 12 s motion check: cycles every pose with its default face, talks over the middle, blinks. */
export function AvatarReel({ mode = 'light', outfit = 'casual', look = 'bit' }: { mode?: 'light' | 'dark'; outfit?: (typeof OUTFITS)[number]; look?: string }) {
  useFontsReady();
  const poses = POSE_NAMES.map((p, i) => ({ pose: p as PoseName, at: i * 1000 }));
  return (
    <BitProvider mode={mode} lang="en" words={[{ start: 2, end: 9 }]}>
      <K.Ground />
      <Av.Avatar poses={poses} outfit={outfit} look={look} talk="voice" x={960} y={1010} height={820} at={0} />
      <ReelLabel />
    </BitProvider>
  );
}
function ReelLabel() {
  const t = useBit(); const f = useCurrentFrame(); const i = Math.min(POSE_NAMES.length - 1, Math.floor(f / t.fps));
  const p = POSE_NAMES[i];
  return <div style={{ position: 'absolute', left: t.px(96), top: t.px(64), ...t.text('label'), color: t.c.ink2 }}>{p} · {POSE_FACE[p]}{f / t.fps >= 2 && f / t.fps <= 9 ? ' · talking' : ''}</div>;
}
