import React from 'react';
import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import tokens from '../tokens.ts';
import { POSES, RIG, armPoints, mixPose, type PoseName, type Pose } from '../avatar-poses.ts';
import { useBit, useSpring, useStart, type At } from '../context.tsx';

export type PoseKey = { pose: PoseName; at?: At };

/**
 * Presenter character. SVG mode: 5 poses (idle, point, think, explain, cheer) that blend on a spring,
 * idle breathing, one red badge. Image mode: pass `src` (file in public/ or https URL) for an Open Peeps /
 * Humaaans / own illustration; same placement and entry.
 * x, y = bottom-centre in 1080-reference px. height in the same units.
 */
export function Avatar({ pose = 'idle', poses, x = 1500, y = 1000, height = 640, facing = 'right', src, badge = true, at }: { pose?: PoseName; poses?: PoseKey[]; x?: number; y?: number; height?: number; facing?: 'left' | 'right'; src?: string; badge?: boolean; at?: At }) {
  const t = useBit(); const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const start = useStart(at, 0); const enter = useSpring(start, 'gentle');
  const keys: Array<{ pose: PoseName; f: number }> = (poses?.length ? poses : [{ pose }]).map((k) => ({ pose: k.pose, f: typeof k.at === 'string' ? t.cues[k.at] ?? 0 : t.ms(k.at ?? 0) }));
  let cur: Pose = POSES[keys[0].pose];
  for (let i = 1; i < keys.length; i++) {
    const k = spring({ frame: frame - keys[i].f, fps, config: tokens.motion.spring.gentle });
    cur = mixPose(cur, POSES[keys[i].pose], Math.min(1, Math.max(0, k)));
  }
  const H = t.px(height); const W = H * (400 / 820);
  const lift = (1 - enter) * t.px(80);
  const wrap: React.CSSProperties = { position: 'absolute', left: t.px(x) - W / 2, top: t.px(y) - H + lift, width: W, height: H, opacity: Math.min(1, enter * 1.6), transform: facing === 'left' ? 'scaleX(-1)' : undefined };
  if (src) {
    const url = /^https?:/.test(src) ? src : staticFile(src);
    return <div style={wrap}><Img src={url} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'bottom' }} /></div>;
  }
  const breath = Math.sin((frame / fps) * Math.PI * 2 * 0.25);
  return <div style={wrap}><Figure pose={cur} breath={breath} badge={badge} /></div>;
}

function Figure({ pose, breath, badge }: { pose: Pose; breath: number; badge: boolean }) {
  const t = useBit(); const av = tokens.avatar[t.mode]; const body = av.body, ink = av.line, paper = t.c.bg, skin = av.skin;
  const L = armPoints(pose.l, -1), R = armPoints(pose.r, 1);
  const by = breath * 3; // breathing: torso + head bob in viewBox units
  const arm = (a: ReturnType<typeof armPoints>, k: string, finger: boolean, side: -1 | 1) => {
    const d = `M ${a.s.x} ${a.s.y + by} L ${a.e.x} ${a.e.y + by} L ${a.h.x} ${a.h.y + by}`;
    const fx = a.h.x - a.e.x, fy = a.h.y - a.e.y, fl = Math.hypot(fx, fy) || 1;
    return (
      <g key={k}>
        <path d={d} stroke={paper} strokeWidth={46} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} stroke={body} strokeWidth={34} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {finger && <line x1={a.h.x} y1={a.h.y + by} x2={a.h.x + (fx / fl) * 34} y2={a.h.y + by + (fy / fl) * 34} stroke={body} strokeWidth={9} strokeLinecap="round" />}
        <circle cx={a.h.x} cy={a.h.y + by} r={19} fill={skin} stroke={ink} strokeWidth={6} />
      </g>
    );
  };
  const hx = RIG.head.x, hy = RIG.head.y + by * 1.2, hr = RIG.head.r;
  // Arms crossing the body (think) are drawn after the torso so they read in front.
  const front = (p: { a1: number }) => p.a1 < 0;
  return (
    <svg viewBox="0 0 400 820" width="100%" height="100%" style={{ overflow: 'visible' }}>
      <g transform={`rotate(${pose.lean} 200 780)`}>
        {/* legs */}
        <path d="M 178 505 L 166 770 M 222 505 L 234 770" stroke={body} strokeWidth={38} strokeLinecap="round" fill="none" />
        <path d="M 140 778 h 36 M 224 778 h 36" stroke={body} strokeWidth={22} strokeLinecap="round" />
        {!front(pose.l) && arm(L, 'l', pose.finger === 'l', -1)}
        {!front(pose.r) && arm(R, 'r', pose.finger === 'r', 1)}
        {/* torso: sweater */}
        <path d={`M 140 ${318 + by} Q 200 ${296 + by} 260 ${318 + by} L 252 520 Q 200 532 148 520 Z`} fill={body} />
        {/* collar */}
        <path d={`M 178 ${306 + by} Q 200 ${326 + by} 222 ${306 + by}`} stroke={paper} strokeWidth={6} fill="none" strokeLinecap="round" />
        {badge && <circle cx={228} cy={370 + by} r={11} fill={t.c.accent} />}
        {front(pose.l) && arm(L, 'l', pose.finger === 'l', -1)}
        {front(pose.r) && arm(R, 'r', pose.finger === 'r', 1)}
        {/* head */}
        <g transform={`rotate(${pose.head} ${hx} ${hy + hr})`}>
          <rect x={hx - 14} y={hy + hr - 14} width={28} height={30} fill={skin} stroke={ink} strokeWidth={6} />
          <circle cx={hx} cy={hy} r={hr} fill={skin} stroke={ink} strokeWidth={7} />
          {/* hair: a cap with a side part */}
          <path d={`M ${hx - hr - 3} ${hy - 4} A ${hr + 3} ${hr + 3} 0 0 1 ${hx + hr + 3} ${hy - 4} Q ${hx + 20} ${hy - 30} ${hx - 6} ${hy - 22} Q ${hx - 40} ${hy - 16} ${hx - hr - 3} ${hy - 4} Z`} fill={av.hair} />
          <circle cx={hx - 18 + pose.head * 0.6} cy={hy + 12} r={6.5} fill={ink} />
          <circle cx={hx + 20 + pose.head * 0.6} cy={hy + 12} r={6.5} fill={ink} />
          <path d={`M ${hx - 10 + pose.head * 0.6} ${hy + 36} Q ${hx + 1 + pose.head * 0.6} ${hy + 42} ${hx + 12 + pose.head * 0.6} ${hy + 36}`} stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
