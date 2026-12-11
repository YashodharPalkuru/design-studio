// Phone: a realistic but GENERIC phone (no brand cues: punch-hole camera, flat edges, graphite frame).
// Children render on the display, clipped to its rounded corners. Sizes in 1920x1080 reference px.
import React from 'react';
import { useVideo } from '../video-core/index.ts';
import { phoneGeometry } from './geo.ts';

export type PhoneProps = { x: number; y: number; w: number; h: number; children?: React.ReactNode; time?: string; style?: React.CSSProperties };

export function Phone({ x, y, w, h, children, time = '10:08', style }: PhoneProps) {
  const t = useVideo();
  const g = phoneGeometry(w, h);
  const btn = (side: 'left' | 'right', top: number, len: number) => (
    <div style={{ position: 'absolute', [side]: -4, top: h * top, width: 6, height: h * len, borderRadius: 3, background: 'linear-gradient(90deg, #1b1b1b, #4a4a4a 50%, #1b1b1b)' }} />
  );
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>
      {btn('right', 0.19, 0.075)}{btn('right', 0.29, 0.12)}{btn('left', 0.23, 0.06)}
      {/* metal frame: graphite with a soft highlight on the top-left edge */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: g.r, background: 'linear-gradient(150deg, #6a6a6a 0%, #2e2e2e 18%, #1a1a1a 50%, #262626 82%, #4a4a4a 100%)', boxShadow: '0 50px 100px rgba(0,0,0,.7), 0 0 0 1px rgba(255,255,255,.06)' }} />
      {/* black glass bezel, hairline where glass meets metal */}
      <div style={{ position: 'absolute', inset: g.frame, borderRadius: g.r - g.frame, background: '#030303', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.08)' }} />
      {/* display: clips everything on it (map canvas included) */}
      <div style={{ position: 'absolute', left: g.inset, top: g.inset, width: g.sw, height: g.sh, borderRadius: g.sr, overflow: 'hidden', clipPath: `inset(0 round ${g.sr}px)`, isolation: 'isolate', background: t.c.bg }}>
        {children}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 58, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', fontFamily: t.font.sans, fontWeight: 500, fontSize: 20, color: '#fff', background: 'linear-gradient(rgba(0,0,0,.6), rgba(0,0,0,0))' }}>
          <span>{time}</span>
          <svg width="66" height="16" viewBox="0 0 74 18">
            {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 7} y={13 - i * 4} width={5} height={5 + i * 4} rx={1} fill="#fff" />)}
            <rect x={38} y={2} width={30} height={14} rx={4} fill="none" stroke="#fff" strokeWidth={1.6} />
            <rect x={41} y={5} width={20} height={8} rx={2} fill="#fff" />
            <rect x={69} y={6} width={3} height={6} rx={1} fill="#fff" />
          </svg>
        </div>
        {/* punch-hole camera */}
        <div style={{ position: 'absolute', left: '50%', top: 18, width: 20, height: 20, marginLeft: -10, borderRadius: 10, background: '#020202', boxShadow: '0 0 0 2px #151515, inset 3px -3px 4px rgba(60,70,90,.5)' }} />
        {/* home indicator */}
        <div style={{ position: 'absolute', left: '50%', bottom: 12, width: g.sw * 0.34, height: 5, marginLeft: -g.sw * 0.17, borderRadius: 3, background: 'rgba(255,255,255,.75)' }} />
        {/* glass reflection */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,255,255,.08) 0%, rgba(255,255,255,0) 30%, rgba(255,255,255,0) 72%, rgba(255,255,255,.04) 100%)', pointerEvents: 'none' }} />
      </div>
    </div>
  );
}
