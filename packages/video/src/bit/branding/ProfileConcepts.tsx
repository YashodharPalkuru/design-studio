// Profile-picture concepts for @BitExplorer (800 x 800, shown as a circle down to 98 px). Review set: pick one, then it
// becomes the default `Profile`. Monodot palette only: off-white / near-black / one red. Render: npm run bit:branding
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useBit } from '../../video-core/context.tsx';
import { Icon } from '../../video-core/icons/Icon.tsx';
import tokens from '../../video-core/tokens.ts';
import { Bust, Frame } from './Branding.tsx';
import { PROFILE_CONCEPTS, type ProfileConceptId } from './specs.ts';

const grotesk = `'${tokens.family.number.grotesk}', '${tokens.family.sans}', sans-serif`;

export function ProfileConcept({ concept = 'classic' }: { concept?: ProfileConceptId }) {
  const def = PROFILE_CONCEPTS.find((c) => c.id === concept) ?? PROFILE_CONCEPTS[0];
  return <Frame mode={def.mode} ground="plain"><Body id={def.id} /></Frame>;
}

/** Dot grid as a CSS mask: content shows only through round dots (Nothing-style dot matrix). */
const dotMask = (pitch: number, r: number): React.CSSProperties => {
  const g = `radial-gradient(circle, #000 ${r}px, transparent ${r + 0.8}px)`;
  return { WebkitMaskImage: g, maskImage: g, WebkitMaskSize: `${pitch}px ${pitch}px`, maskSize: `${pitch}px ${pitch}px` };
};

/** 5 x 7 dot-matrix "B" (rows top to bottom). */
const GLYPH_B = ['11110', '10001', '10001', '11110', '10001', '10001', '11110'];

function Body({ id }: { id: ProfileConceptId }) {
  const t = useBit(); const W = t.width; const c = t.c;
  const fill = (bg: string, kids: React.ReactNode) => <AbsoluteFill style={{ background: bg }}>{kids}</AbsoluteFill>;
  switch (id) {
    case 'classic':
      return fill(c.bg, <Bust cx={W / 2} cy={W * 0.56} size={W * 0.98} y0={40} y1={450} />);
    case 'signal':
      return fill(c.accent, <Bust cx={W / 2} cy={W * 0.56} size={W * 0.98} y0={40} y1={450} />);
    case 'closeup':
      // Extreme close-up: quiff + round glasses fill the circle. Reads at 98 px by shape alone.
      return fill(c.bg, <Bust cx={W / 2} cy={W * 0.5} size={W * 1.05} y0={50} y1={300} expression="smile" badge={false} />);
    case 'dots':
      // The presenter seen through a dot-matrix screen; red badge stays solid on top.
      return fill(c.bg, <>
        <AbsoluteFill style={dotMask(22, 8.5)}><Bust cx={W / 2} cy={W * 0.56} size={W * 0.98} y0={40} y1={450} badge={false} /></AbsoluteFill>
        <div style={{ position: 'absolute', left: W * 0.62, top: W * 0.8, width: 56, height: 56, borderRadius: '50%', background: c.accent }} />
      </>);
    case 'glyph': {
      // Monogram: a dot-matrix B; the last pixel is the red "bit".
      const pitch = 92, r = 34, ox = W / 2 - pitch * 2, oy = W / 2 - pitch * 3;
      return fill(c.bg, <>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${c.dot} 3px, transparent 4px)`, backgroundSize: '46px 46px', backgroundPosition: '23px 23px' }} />
        {GLYPH_B.flatMap((row, y) => [...row].map((on, x) => on === '1' && (
          <div key={`${x}-${y}`} style={{ position: 'absolute', left: ox + x * pitch - r, top: oy + y * pitch - r, width: r * 2, height: r * 2, borderRadius: '50%', background: x === 4 && y === 5 ? c.accent : c.ink }} />
        )))}
      </>);
    }
    case 'lens': {
      // Explorer: a magnifying glass over one eye; inside the lens the face is enlarged 1.6x.
      const base = { cx: W / 2, cy: W * 0.56, size: W * 0.98 };
      const P = { x: W * 0.578, y: W * 0.375 }, r = W * 0.12, z = 1.7;
      return fill(c.bg, <>
        <Bust {...base} y0={40} y1={450} />
        <div style={{ position: 'absolute', left: P.x + r * 0.62, top: P.y + r * 0.62, width: W * 0.3, height: 52, background: c.accent, borderRadius: 26, transform: 'rotate(45deg)', transformOrigin: '0 50%' }} />
        <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${r}px at ${P.x}px ${P.y}px)`, background: c.surface }}>
          <Bust cx={P.x + (base.cx - P.x) * z} cy={P.y + (base.cy - P.y) * z} size={base.size * z} y0={40} y1={450} />
        </div>
        <div style={{ position: 'absolute', left: P.x - r - 11, top: P.y - r - 11, width: (r + 11) * 2, height: (r + 11) * 2, borderRadius: '50%', border: `22px solid ${c.ink}`, boxSizing: 'border-box' }} />
      </>);
    }
    case 'wow':
      // Peeking up from the bottom edge, surprised, on red.
      return fill(c.accent, <Bust cx={W / 2} cy={W * 0.7} size={W * 1.0} y0={40} y1={450} expression="surprised" pose="wow" />);
    case 'space':
      return fill(c.bg, <>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${c.ink3} 2.5px, transparent 3.5px)`, backgroundSize: '57px 61px', opacity: 0.6 }} />
        <div style={{ position: 'absolute', left: W * 0.12, top: W * 0.14, width: 120, height: 120, borderRadius: '50%', background: c.accent }} />
        <Bust cx={W / 2} cy={W * 0.6} size={W * 0.95} y0={40} y1={450} outfit="space" pose="wave" />
      </>);
    case 'orbit': {
      // Bits orbiting the presenter; one red satellite.
      const R = W * 0.43, digits = '0 1 1 0 1 0 0 1 0 1 1 0 1 0 0 1 0 1 1 0 1 0 0 1 '.repeat(2);
      return fill(c.bg, <>
        <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${W * 0.36}px at 50% 50%)` }}><Bust cx={W / 2} cy={W * 0.58} size={W * 0.72} y0={40} y1={450} /></div>
        <svg width={W} height={W} style={{ position: 'absolute', inset: 0 }}>
          <defs><path id="orb" d={`M ${W / 2 - R} ${W / 2} a ${R} ${R} 0 1 1 ${2 * R} 0 a ${R} ${R} 0 1 1 ${-2 * R} 0`} /></defs>
          <text fontFamily={t.font.mono} fontSize={40} fill={c.ink2} letterSpacing="6"><textPath href="#orb">{digits}</textPath></text>
          <circle cx={W / 2 + R * Math.cos(-0.8)} cy={W / 2 + R * Math.sin(-0.8)} r={30} fill={c.accent} />
        </svg>
      </>);
    }
    case 'scope': {
      // Viewfinder: ring with ticks and a red notch, presenter in the middle.
      const R = W * 0.4;
      return fill(c.surface, <>
        <div style={{ position: 'absolute', inset: 0, clipPath: `circle(${R - 14}px at 50% 50%)` }}><Bust cx={W / 2} cy={W * 0.57} size={W * 0.78} y0={40} y1={450} /></div>
        <svg width={W} height={W} style={{ position: 'absolute', inset: 0 }}>
          <circle cx={W / 2} cy={W / 2} r={R} fill="none" stroke={c.ink} strokeWidth={14} />
          {Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, l = i % 4 === 0 ? 34 : 16; return <line key={i} x1={W / 2 + Math.cos(a) * (R + 22)} y1={W / 2 + Math.sin(a) * (R + 22)} x2={W / 2 + Math.cos(a) * (R + 22 + l)} y2={W / 2 + Math.sin(a) * (R + 22 + l)} stroke={i === 42 ? c.accent : c.ink2} strokeWidth={i === 42 ? 12 : 5} strokeLinecap="round" />; })}
        </svg>
      </>);
    }
    case 'idea':
      return fill(c.bg, <>
        <Bust cx={W / 2} cy={W * 0.66} size={W * 0.85} y0={40} y1={450} expression="curious" pose="pointUp" />
        <div style={{ position: 'absolute', left: W * 0.62, top: W * 0.04 }}><Icon name="lightbulbIdea" size={230 / t.s} draw={false} at={-5000} inline /></div>
      </>);
    case 'split':
      // Both modes in one: diagonal light / dark ground.
      return fill(c.bg, <>
        <div style={{ position: 'absolute', inset: 0, background: tokens.color.dark.bg, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }} />
        <Bust cx={W / 2} cy={W * 0.56} size={W * 0.98} y0={40} y1={450} />
      </>);
    case 'wordmark':
      // No face: the red dot + "bit" set big, for a logo-first channel.
      return fill(tokens.color.dark.bg, <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34, fontFamily: grotesk, fontWeight: 700, fontSize: 250, letterSpacing: '-0.05em', color: tokens.color.dark.ink }}>
        <span style={{ width: 120, height: 120, borderRadius: '50%', background: c.accent, transform: 'translateY(14px)' }} />bit
      </div>);
  }
}
