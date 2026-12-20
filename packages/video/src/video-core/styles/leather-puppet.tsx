// Leather Puppets (in the Andhra Tholu Bommalata tradition): translucent painted leather figures pressed against a
// white cloth screen and lit from behind by an oil lamp. The dyes glow like stained glass (madder red, ochre, leaf
// green, black outlines), punched-hole ornaments sparkle with the light, the cloth has a warm hot-spot in the middle
// that falls off to dark edges, and the lamp flickers. Puppets bob and sway on their sticks; one pulled off the cloth
// goes soft, grey and bigger, and snaps sharp when pressed back. The one accent is the lamp's flare: it lands only on
// the beat that matters (the lamp lighting, a strike).
// Pictures: pass generated puppet cut-outs (PNG with transparency, stick at the bottom) as `images` in this order:
// [0] prince with crown and bow facing right, [1] monkey hero with mace facing right, [2] ten-headed king facing left.
// A missing or unloadable picture is replaced by a drawn leather stand-in with the same pose and colours.
import React from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { type Look, type Palette, type SceneProps, W, H, HeroImage, clamp, easeOut, inOut, lerp, ramp, rnd, useT, usePalette } from './shared.tsx';
import { ENGRAVED, HUMANIST, MONO, fit, isIndic, mix, wrapWords } from './type.ts';

export const LEATHER_PUPPET: Look = { id: 'leather-puppet', title: 'Leather Puppets', fonts: { display: ENGRAVED, text: HUMANIST, mono: MONO },
  // ground = the dark beyond the lamp's reach; ground2 = the lit cloth; ink = the black outline dye; paper = ochre leather;
  // accent = the lamp's flare (the beat that matters); dim = madder red, the second dye.
  palette: { ground: '#120703', ground2: '#f6d898', ink: '#1b0c05', paper: '#dc9a3a', accent: '#ffcf5c', dim: '#a52e19' }, feel: { ease: 'in-out', maxSpeed: 0.3 } };
const GREEN = '#2f6b44', HOT = '#fff6dc', STICK = '#6b4526';

/** Lamp flicker, about 1 ± 0.05: three slow sines and a seeded tremble, never a strobe. */
const flicker = (t: number) => 1 + 0.025 * Math.sin(t * 11.3) + 0.018 * Math.sin(t * 6.7 + 1.3) + 0.012 * Math.sin(t * 17.9 + 0.4) + 0.01 * (rnd(Math.floor(t * 12)) - 0.5);

// ---------------------------------------------------------------- the cloth screen

/** The cloth lit from behind: a warm hot-spot (brightness `b`, 0 dark .. 1 full) that falls off to dark edges, weave and folds. */
const Screen: React.FC<{ p: Palette; t: number; b?: number; flash?: number; id: string }> = ({ p, t, b = 1, flash = 0, id }) => {
  const f = flicker(t) * b, cx = 50 + Math.sin(t * 1.7) * 0.6, cy = 58 + Math.sin(t * 2.3) * 0.5, r = lerp(12, 64, clamp(b));
  const st = (c: string, k: number) => mix(p.ground, c, clamp(f * k));
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-hot`} cx={`${cx}%`} cy={`${cy}%`} r={`${r}%`} gradientTransform="translate(0.5 0.5) scale(1 1.25) translate(-0.5 -0.5)">
          <stop offset="0%" stopColor={st(HOT, 1)} /><stop offset="30%" stopColor={st(p.ground2, 1)} /><stop offset="62%" stopColor={st('#d8913f', 0.95)} />
          <stop offset="88%" stopColor={st('#6b3412', 0.9)} /><stop offset="100%" stopColor={st('#2b1206', 0.9)} />
        </radialGradient>
        <filter id={`${id}-weave`}><feTurbulence type="fractalNoise" baseFrequency="0.6 0.018" numOctaves={2} seed={3} result="a" /><feTurbulence type="fractalNoise" baseFrequency="0.018 0.6" numOctaves={2} seed={5} result="b" /><feComposite in="a" in2="b" operator="arithmetic" k2={0.5} k3={0.5} /><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.18  0 0 0 0 0.05  0 0 0 1.6 -0.62" /></filter>
        <filter id={`${id}-nz`}><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={3} seed={7} /><feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0 0.08  0 0 0 0.9 -0.25" /></filter>
        <linearGradient id={`${id}-fold`} x1="0" x2="1">{[0, 0.18, 0.31, 0.47, 0.63, 0.78, 1].map((o, i) => <stop key={i} offset={o} stopColor="#3a1a06" stopOpacity={i % 2 ? 0.1 : 0} />)}</linearGradient>
        <radialGradient id={`${id}-fl`} cx="50%" cy="55%" r="60%"><stop offset="0%" stopColor="#ffffff" /><stop offset="35%" stopColor={p.accent} /><stop offset="100%" stopColor={p.accent} stopOpacity={0} /></radialGradient>
      </defs>
      <rect width={W} height={H} fill={p.ground} />
      <rect width={W} height={H} fill={`url(#${id}-hot)`} />
      <rect width={W} height={H} fill={`url(#${id}-fold)`} style={{ mixBlendMode: 'multiply' }} />
      <rect width={W} height={H} filter={`url(#${id}-nz)`} opacity={0.35 * clamp(b)} style={{ mixBlendMode: 'multiply' }} />
      <rect width={W} height={H} filter={`url(#${id}-weave)`} opacity={0.6 * clamp(b)} />
      {/* the stitched seam of two cloth widths and the frame's ties at the top */}
      <path d={`M 1342 0 Q 1338 540 1346 ${H}`} stroke="#4a240a" strokeWidth={2} opacity={0.14 * b} fill="none" />
      {/* the top of the cloth tied to the frame's bamboo: it sags a little between the ties */}
      <path d={`M 0 0 L ${W} 0 L ${W} 34 ${Array.from({ length: 8 }, (_, i) => `Q ${W - (i + 0.5) * 240} 58 ${W - (i + 1) * 240} 34`).join(' ')} Z`} fill="#140804" />
      {Array.from({ length: 9 }, (_, i) => <g key={i}><path d={`M ${i * 240} 10 q -14 26 0 40 q 14 -14 0 -40`} stroke="#140804" strokeWidth={9} fill="none" /></g>)}
      {flash > 0 && <rect width={W} height={H} fill={`url(#${id}-fl)`} opacity={clamp(flash)} style={{ mixBlendMode: 'screen' }} />}
    </g>
  );
};
/** On top of everything: the lamp's light bleeding through the dyes, a faint warm haze and a little grain. */
const Bleed: React.FC<{ p: Palette; t: number; b?: number; id: string }> = ({ p, t, b = 1, id }) => (
  <g>
    <defs>
      <radialGradient id={`${id}-bl`} cx="50%" cy="58%" r="55%"><stop offset="0%" stopColor={HOT} stopOpacity={0.9} /><stop offset="100%" stopColor={p.accent} stopOpacity={0} /></radialGradient>
      <filter id={`${id}-gr`}><feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={2} seed={Math.floor(t * 12) % 50} /><feColorMatrix type="saturate" values="0" /></filter>
      <radialGradient id={`${id}-vg`} cx="50%" cy="56%" r="72%"><stop offset="60%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.55} /></radialGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}-bl)`} opacity={0.16 * b * flicker(t)} style={{ mixBlendMode: 'screen' }} />
    <rect width={W} height={H} filter={`url(#${id}-gr)`} opacity={0.09} style={{ mixBlendMode: 'overlay' }} />
    <rect width={W} height={H} fill={`url(#${id}-vg)`} />
  </g>
);

// ---------------------------------------------------------------- back-lit leather: multiply onto the cloth, holes sparkle

/** Draws leather `children` the way the cloth shows them: multiplied onto the light, its white (punched) parts glowing.
 *  `lift` 0 pressed flat and sharp .. 1 pulled off the cloth (soft, washed out). */
const Lit: React.FC<{ id: string; lift?: number; glow?: number; children: React.ReactNode }> = ({ id, lift = 0, glow = 1, children }) => {
  const soft = lift > 0.01, g = 0.7 * glow * clamp(1 - lift / 0.5);
  return (
    <>
      <defs>
        <filter id={`${id}-sp`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.88  0 0 0 0 0.6  5 11 3 0 -16.6" result="b" />
          <feComposite in="b" in2="SourceAlpha" operator="in" result="m0" />
          <feMorphology in="m0" operator="erode" radius={7} /><feMorphology operator="dilate" radius={9} result="big" />
          <feComposite in="m0" in2="big" operator="out" result="m" />
          <feGaussianBlur in="m" stdDeviation={5} result="g" />
          <feMerge><feMergeNode in="g" /><feMergeNode in="m" /></feMerge>
        </filter>
        <filter id={`${id}-dye`} colorInterpolationFilters="sRGB"><feColorMatrix type="saturate" values="1.25" /></filter>
        {soft && <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={lift * 16} /><feColorMatrix type="saturate" values={String(1 - 0.75 * lift)} /></filter>}
      </defs>
      <g style={{ mixBlendMode: 'multiply' }} opacity={1 - 0.5 * lift} filter={`url(#${id}-${soft ? 'soft' : 'dye'})`}>{children}</g>
      {g > 0.01 && <g style={{ mixBlendMode: 'screen' }} opacity={g} filter={`url(#${id}-sp)`}>{children}</g>}
    </>
  );
};

/** Image probes, shared by every puppet and frame in this tab: url -> loaded? (settled) and url -> pending probe. */
const PROBED = new Map<string, boolean>();
const PROBING = new Map<string, Promise<boolean>>();
const probe = (href: string) => {
  let pr = PROBING.get(href);
  if (!pr) {
    pr = new Promise<boolean>((res) => { const img = new Image(); img.onload = () => res(true); img.onerror = () => res(false); img.src = href; })
      .then((v) => { PROBED.set(href, v); return v; });
    PROBING.set(href, pr);
  }
  return pr;
};
/** True once a picture has loaded; holds the render until it knows (a missing file falls back to the drawn stand-in).
 *  Each URL is probed once per tab; a frame only waits (with a generous timeout, for a busy machine) while it is unknown. */
const useLoaded = (href?: string) => {
  const known = href ? PROBED.get(href) : false;
  const [ok, setOk] = React.useState<boolean>(known ?? false);
  const [handle] = React.useState(() => (href && known === undefined ? delayRender(`leather-puppet ${href}`, { timeoutInMilliseconds: 120000 }) : null));
  React.useEffect(() => {
    if (!href || handle === null) return;
    let done = false; const fin = (v: boolean) => { if (done) return; done = true; setOk(v); continueRender(handle); };
    probe(href).then(fin, () => fin(false));
    return () => { if (!done) { done = true; continueRender(handle); } };
  }, [href, handle]);
  return href ? (PROBED.get(href) ?? ok) : false;
};

// ---------------------------------------------------------------- drawn stand-ins (1000 units tall, origin bottom centre, facing right)

type Who = 'rama' | 'hanuman' | 'ravana';
const K = (p: Palette) => ({ stroke: p.ink, strokeWidth: 8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });
/** A limb: ink outline under a dyed core, so it reads as one cut piece of leather. */
const Limb: React.FC<{ d: string; c: string; w: number; p: Palette }> = ({ d, c, w, p }) => (
  <><path d={d} fill="none" stroke={p.ink} strokeWidth={w + 16} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></>
);
/** Punched holes: rows of small light dots that the lamp shines through. */
const Holes: React.FC<{ pts: Array<[number, number]>; r?: number }> = ({ pts, r = 6 }) => <>{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" />)}</>;
const along = (x0: number, y0: number, x1: number, y1: number, n: number): Array<[number, number]> => Array.from({ length: n }, (_, i) => [lerp(x0, x1, (i + 0.5) / n), lerp(y0, y1, (i + 0.5) / n)]);
const ring = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Array<[number, number]> => Array.from({ length: n }, (_, i) => { const a = lerp(a0, a1, i / (n - 1)) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const Rivet: React.FC<{ x: number; y: number; p: Palette }> = ({ x, y, p }) => <><circle cx={x} cy={y} r={15} fill={p.ink} /><circle cx={x} cy={y} r={6} fill={p.paper} /></>;

/** A head in profile facing right at (x, y), about 150 tall with its crown. */
const Head: React.FC<{ x: number; y: number; s?: number; skin: string; p: Palette; monkey?: boolean; fierce?: boolean }> = ({ x, y, s = 1, skin, p, monkey, fierce }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* halo of punched leather behind the head */}
    <circle cx={-12} cy={-40} r={86} fill={p.paper} {...K(p)} />
    <Holes pts={ring(-12, -40, 70, 180, 360, 13)} r={7} /><Holes pts={ring(-12, -40, 70, 0, 175, 12)} r={7} />
    <path d="M -52 52 L -56 -30 Q -50 -78 4 -82 Q 52 -78 62 -44 L 80 -16 L 66 -6 Q 76 14 60 22 Q 54 44 22 50 Z" fill={skin} {...K(p)} />
    {monkey && <path d="M 40 -2 Q 92 4 84 30 Q 62 50 30 42 Z" fill="#e8b48a" {...K(p)} />}
    <path d="M 18 -40 Q 36 -52 52 -38 Q 36 -28 18 -40 Z" fill="#fff" stroke={p.ink} strokeWidth={5} /><circle cx={36} cy={-40} r={6} fill={p.ink} />
    <path d={fierce ? 'M 12 -58 L 56 -50' : 'M 14 -56 Q 34 -66 56 -54'} stroke={p.ink} strokeWidth={7} fill="none" />
    {fierce && <path d="M 30 10 Q 50 0 70 14 Q 48 8 30 22" fill={p.ink} />}
    <circle cx={-28} cy={8} r={13} fill={p.paper} stroke={p.ink} strokeWidth={5} />
    {/* tall crown */}
    <path d="M -54 -74 L 62 -74 L 44 -132 L 12 -178 L -8 -136 L -30 -120 Z" fill={p.paper} {...K(p)} />
    <path d="M -50 -88 L 56 -88" stroke={p.dim} strokeWidth={12} />
    <Holes pts={[[2, -110], [26, -112], [-20, -106], [14, -146]]} r={6} />
  </g>
);

const StandIn: React.FC<{ who: Who; p: Palette }> = ({ who, p }) => {
  const skin = who === 'rama' ? '#3f7a6a' : who === 'hanuman' ? '#c4462a' : '#9a5a2a';
  const cloth = who === 'ravana' ? GREEN : p.dim, sash = who === 'ravana' ? p.dim : GREEN;
  return (
    <g>
      {/* the stick, from the waist down out of frame */}
      <path d="M 6 -520 L -12 40" stroke={STICK} strokeWidth={13} strokeLinecap="round" />
      {who === 'hanuman' && <Limb d="M -90 -470 C -250 -470 -300 -690 -230 -770 C -190 -810 -150 -775 -172 -748" c={skin} w={22} p={p} />}
      {who === 'rama' && <><path d="M -170 -1000 Q -300 -650 -170 -300" fill="none" stroke={p.ink} strokeWidth={30} strokeLinecap="round" /><path d="M -170 -1000 Q -300 -650 -170 -300" fill="none" stroke={p.paper} strokeWidth={16} strokeLinecap="round" /><path d="M -170 -1000 L -170 -300" stroke={p.ink} strokeWidth={5} /><Holes pts={along(-210, -900, -210, -400, 8).map(([x, y]) => [x - Math.cos((y + 650) / 350) * 30 + 30, y] as [number, number])} r={4} /></>}
      {who === 'ravana' && [-4, 4, -3, 3, -2, 2, -1, 1, 5].map((k, i) => <Head key={i} x={14 + k * 62} y={-860 + Math.abs(k) * 8} s={0.66} skin={skin} p={p} fierce />)}
      {/* back arm (holds the weapon) */}
      <Limb d={who === 'rama' ? 'M -50 -730 L -140 -640 L -172 -650' : who === 'hanuman' ? 'M -50 -730 L -120 -620 L -60 -690' : 'M -50 -730 L -110 -610 L -40 -560'} c={skin} w={40} p={p} />
      {/* legs in stride, anklets */}
      <Limb d="M -40 -430 L -150 -270 L -200 -110 L -250 -80" c={skin} w={56} p={p} />
      <Limb d="M 30 -430 L 150 -290 L 120 -130 L 190 -84" c={skin} w={56} p={p} />
      {[[-200, -120], [124, -140]].map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx={42} ry={16} fill={p.paper} {...K(p)} /><Holes pts={along(x - 28, y, x + 28, y, 4)} r={4} /></g>)}
      <Rivet x={-150} y={-270} p={p} /><Rivet x={150} y={-290} p={p} />
      {/* dhoti with an ochre border and a punched hem */}
      <path d="M -116 -545 L 116 -545 L 160 -330 Q 0 -290 -160 -330 Z" fill={cloth} {...K(p)} />
      <path d="M -150 -340 Q 0 -306 150 -340" fill="none" stroke={p.paper} strokeWidth={22} />
      <Holes pts={along(-130, -334, 130, -334, 9)} r={5} />
      {[[-60, -470], [10, -440], [70, -480], [-20, -390], [50, -380]].map(([x, y], i) => <path key={i} d={`M ${x} ${y - 14} L ${x + 12} ${y} L ${x} ${y + 14} L ${x - 12} ${y} Z`} fill={p.paper} stroke={p.ink} strokeWidth={4} />)}
      <path d="M -24 -540 L 22 -540 L 40 -300 L -4 -280 Z" fill={sash} {...K(p)} />
      {/* torso, necklaces, waist band */}
      <path d="M -100 -545 C -116 -650 -104 -730 -62 -770 L 66 -770 C 104 -730 114 -650 98 -545 Z" fill={skin} {...K(p)} />
      <path d="M -58 -760 Q 6 -650 62 -760" fill="none" stroke={p.ink} strokeWidth={28} /><path d="M -58 -760 Q 6 -650 62 -760" fill="none" stroke={p.paper} strokeWidth={16} />
      <Holes pts={ring(4, -790, 92, 52, 128, 7)} r={4} />
      <rect x={-108} y={-570} width={214} height={34} fill={p.paper} {...K(p)} /><Holes pts={along(-96, -553, 96, -553, 8)} r={5} />
      <Head x={14} y={-840} skin={skin} p={p} monkey={who === 'hanuman'} fierce={who === 'ravana'} />
      {/* front arm and the weapon in it */}
      {who === 'hanuman' && <><path d="M -60 -700 L -190 -900" stroke={p.ink} strokeWidth={34} strokeLinecap="round" /><path d="M -60 -700 L -190 -900" stroke={p.paper} strokeWidth={20} strokeLinecap="round" /><circle cx={-206} cy={-930} r={68} fill={p.paper} {...K(p)} /><path d="M -270 -930 Q -206 -890 -142 -930" stroke={p.dim} strokeWidth={14} fill="none" /><Holes pts={ring(-206, -930, 44, 190, 350, 6)} r={6} /></>}
      
      <Limb d="M 58 -730 L 170 -660 L 252 -690" c={skin} w={40} p={p} />
      {who === 'ravana' && <><path d="M 250 -680 Q 380 -760 450 -930" fill="none" stroke={p.ink} strokeWidth={34} strokeLinecap="round" /><path d="M 250 -680 Q 380 -760 450 -930" fill="none" stroke="#ead9b0" strokeWidth={18} strokeLinecap="round" /><rect x={226} y={-700} width={56} height={24} fill={p.paper} {...K(p)} transform="rotate(-40 254 -688)" /></>}
      <Rivet x={58} y={-730} p={p} /><Rivet x={170} y={-660} p={p} />
      {[[-140, -640], [170, -660]].map(([x, y], i) => <circle key={i} cx={x + (i ? 40 : -10)} cy={y + (i ? -14 : 0)} r={14} fill="none" stroke={p.paper} strokeWidth={10} />)}
    </g>
  );
};

// ---------------------------------------------------------------- a puppet on its stick

/**
 * One puppet on the cloth. (x, base) is where its stick leaves the frame's bottom; `h` its height. It sways around the
 * hand that holds the stick (below the frame) and bobs; `rot`/`dy` add the scene's acting; `lift` pulls it off the cloth.
 */
const Puppet: React.FC<{ who: Who; href?: string; x: number; base?: number; h?: number; t: number; phase?: number; sway?: number; rot?: number; dy?: number; lift?: number; glow?: number; id: string; p: Palette }> = ({ who, href, x, base = 1100, h = 900, t, phase = 0, sway = 1, rot = 0, dy = 0, lift = 0, glow = 1, id, p }) => {
  const ok = useLoaded(href);
  const a = sway * (1.1 * Math.sin(t * 1.9 + phase) + 0.45 * Math.sin(t * 3.3 + phase * 2)) + rot;
  const bob = sway * 7 * Math.sin(t * 2.6 + phase * 1.7) + dy, s = 1 + 0.35 * lift, flip = who === 'ravana';
  const body = ok && href
    ? <HeroImage href={href} id={`${id}-img`} x={-h * 0.45} y={-h} w={h * 0.9} h={h} align="xMidYMax" />
    : <g transform={`scale(${(flip ? -1 : 1) * h / 1000} ${h / 1000})`}><StandIn who={who} p={p} /></g>;
  return (
    <g transform={`translate(${x} ${base + bob}) rotate(${a} 0 320) scale(${s})`}>
      {/* the stick is held off the cloth, so its cast is soft */}
      <defs><filter id={`${id}-st`} x="-200%" y="-10%" width="500%" height="120%"><feGaussianBlur stdDeviation={9} /></filter></defs>
      <path d={`M ${flip ? -26 : 26} ${-h * 0.46} L ${flip ? -48 : 48} 360`} stroke={p.ink} strokeWidth={20} opacity={0.28} filter={`url(#${id}-st)`} />
      <Lit id={id} lift={lift} glow={glow}>{body}</Lit>
    </g>
  );
};

// ---------------------------------------------------------------- painted leather lettering

/** A hand-cut serrated leather edge around a box (petal teeth with a little wobble), with an optional pointed arch
 *  of height `arch` at the top over `ax`. Returns polygon points. */
const cutEdge = (x0: number, y0: number, w: number, h: number, ax = 0, arch = 0, tooth = 16) => {
  const per = 2 * (w + h), n = Math.round(per / 30), pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = (i / n) * per; let px: number, py: number, nx: number, ny: number;
    if (d < w) { px = x0 + d; py = y0; nx = 0; ny = -1; } else if (d < w + h) { px = x0 + w; py = y0 + d - w; nx = 1; ny = 0; }
    else if (d < 2 * w + h) { px = x0 + w - (d - w - h); py = y0 + h; nx = 0; ny = 1; } else { px = x0; py = y0 + h - (d - 2 * w - h); nx = -1; ny = 0; }
    const k = ny === -1 && arch ? Math.max(0, 1 - Math.abs(px - ax) / 150) : 0, out = (i % 2 ? tooth : 2) + (rnd(i + w) - 0.5) * 5;
    pts.push(`${(px + nx * out).toFixed(1)},${(py + ny * out - arch * Math.pow(k, 1.4)).toFixed(1)}`);
  }
  return pts.join(' ');
};

/** The silhouette of a cut-leather title piece around its body box (x0..x1, y0..y1), as a clockwise path: scalloped top
 *  and bottom edges (`sc` = scallop width; 0 = smooth), lobed ends that close in a pointed tip `e` beyond the box, an
 *  ogee crest of height `arch` at the top centre and a small pendant drop of `drop` at the bottom centre. */
const ornament = (x0: number, y0: number, x1: number, y1: number, e: number, arch: number, drop: number, sc: number) => {
  const f = (n: number) => n.toFixed(1), P = ([px, py]: number[]) => `${f(px)} ${f(py)}`;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = y1 - y0, aw = arch * 2.6, dw = Math.max(18, drop * 1.1);
  const run = (xa: number, xb: number, y: number) => {
    if (!sc) return ` L ${f(xb)} ${f(y)}`;
    const n = Math.max(1, Math.round(Math.abs(xb - xa) / sc)), st = (xb - xa) / n, r = (Math.abs(st) / 2) * 1.08;
    return Array.from({ length: n }, (_, i) => ` A ${f(r)} ${f(r)} 0 0 1 ${f(xa + st * (i + 1))} ${f(y)}`).join('');
  };
  const lobe = (b: number[]) => (a: number[]) => { const r = (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) * 1.04; return ` A ${f(r)} ${f(r)} 0 0 1 ${P(b)}`; };
  const L1 = [x0 - e * 0.6, y0 + h * 0.2], L2 = [x0 - e * 0.6, y1 - h * 0.2], R1 = [x1 + e * 0.6, y0 + h * 0.2], R2 = [x1 + e * 0.6, y1 - h * 0.2];
  return `M ${P([x0 - e, cy])} Q ${P([x0 - e * 0.66, cy - h * 0.1])} ${P(L1)}` + lobe([x0, y0])(L1)
    + run(x0, cx - aw, y0) + (arch ? ` C ${P([cx - aw * 0.45, y0])} ${P([cx - aw * 0.5, y0 - arch])} ${P([cx, y0 - arch])} C ${P([cx + aw * 0.5, y0 - arch])} ${P([cx + aw * 0.45, y0])} ${P([cx + aw, y0])}` : ` L ${P([cx + aw, y0])}`)
    + run(cx + aw, x1, y0) + lobe(R1)([x1, y0]) + ` Q ${P([x1 + e * 0.66, cy - h * 0.1])} ${P([x1 + e, cy])} Q ${P([x1 + e * 0.66, cy + h * 0.1])} ${P(R2)}` + lobe([x1, y1])(R2)
    + run(x1, cx + dw, y1) + (drop ? ` C ${P([cx + dw * 0.4, y1])} ${P([cx + dw * 0.25, y1 + drop * 0.6])} ${P([cx, y1 + drop])} C ${P([cx - dw * 0.25, y1 + drop * 0.6])} ${P([cx - dw * 0.4, y1])} ${P([cx - dw, y1])}` : ` L ${P([cx - dw, y1])}`)
    + run(cx - dw, x0, y1) + lobe(L2)([x0, y1]) + ` Q ${P([x0 - e * 0.66, cy + h * 0.1])} ${P([x0 - e, cy])} Z`;
};

/** A title piece cut and painted like a puppet: a madder-red border with scalloped, lobed edges, an ogee crest with a
 *  lotus-bud finial and a pendant drop, punched-hole lace along the border (the lamp shines through it), an ochre field
 *  and black-dyed letters. Drawn through `Lit` by the scenes, so it multiplies onto the cloth and its holes glow; it is
 *  held like a puppet, on a thin stick rising from below the frame at an angle (`lean`, degrees). */
const Plaque: React.FC<{ text: string; x: number; y: number; w: number; size: number; p: Palette; sub?: string; lines?: number; lean?: number }> = ({ text, x, y, w, size, p, sub, lines: maxLines = 2, lean = 14 }) => {
  const ind = isIndic(text), k = ind ? 0.62 : 0.56, e = 66, d = 28, tw = w - 2 * e - 84;
  let lines = wrapWords(text, Math.max(6, Math.floor(tw / (size * k))));
  if (lines.length > maxLines) lines = maxLines === 1 ? [lines.join(' ')] : [lines.slice(0, maxLines - 1).join(' '), lines.slice(maxLines - 1).join(' ')];
  const fs = Math.min(...lines.map((l) => fit(l, size, tw, k)));
  const subFs = sub ? Math.max(40, Math.min(48, fit(sub, 48, tw, 0.5))) : 0;
  const block = lines.length * fs * 1.22 + (sub ? subFs * 1.3 : 0), h = block + 100, x0 = x - w / 2 + e, x1 = x + w / 2 - e, y0 = y - h / 2, y1 = y0 + h, ty = y0 + (h - block) / 2;
  const arch = Math.min(44, h * 0.2), drop = 44, sc = 46, aw = arch * 2.6, id = `pl${Math.round(x)}${Math.round(y)}`;
  const inner = ornament(x0 + d, y0 + d, x1 - d, y1 - d, e - d * 0.7, arch * 0.6, drop * 0.35, 0);
  // the lace: one hole in every scallop, a smaller one between them, skipping the crest and the drop
  const lace: Array<[number, number, number]> = [];
  const n = Math.round((x1 - x0) / sc), st = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const xm = x0 + st * (i + 0.5); if (Math.abs(xm - x) > aw) lace.push([xm, y0 - 3, 5]); if (Math.abs(xm - x) > 40) lace.push([xm, y1 + 3, 5]); }
  for (let i = 1; i < n; i++) { const xj = x0 + st * i; if (Math.abs(xj - x) > aw + 10) lace.push([xj, y0 + d * 0.5, 3.4]); if (Math.abs(xj - x) > 40) lace.push([xj, y1 - d * 0.5, 3.4]); }
  for (const sx of [-1, 1]) { const ex = sx < 0 ? x0 : x1, cy = (y0 + y1) / 2;
    lace.push([ex + sx * e * 0.62, cy, 6], [ex + sx * e * 0.3, y0 + h * 0.2, 4.5], [ex + sx * e * 0.3, y1 - h * 0.2, 4.5], [ex + sx * e * 0.25, cy, 3.4]); }
  for (let i = 0; i < 5; i++) { const u = (i + 1) / 6; lace.push([lerp(x - aw * 0.62, x + aw * 0.62, u), y0 - arch * (0.25 + 0.5 * Math.sin(u * Math.PI)) + 4, 4]); }
  const tri = (cx: number, cy: number): Array<[number, number]> => [[cx - 8, cy + 4.5], [cx + 8, cy + 4.5], [cx, cy - 8]];
  const nt = Math.max(2, Math.round((x1 - x0 - 2 * d) / 72)), by = y0 - arch + 4, sy = y1 + drop * 0.5, a = (lean * Math.PI) / 180;
  return (
    <g>
      <defs>
        <clipPath id={`${id}-c`}><path d={inner} /></clipPath>
        <filter id={`${id}-m`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves={3} seed={11} /><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.28  0 0 0 0 0.08  0 0 0 1.4 -0.55" /></filter>
      </defs>
      {/* the holding stick, lashed at the pendant drop and leaning off to the hand below the frame */}
      <path d={`M ${x} ${sy - 46} L ${x + Math.tan(a) * (H + 80 - sy)} ${H + 80}`} stroke={STICK} strokeWidth={10} strokeLinecap="round" />
      {/* the finial: a lotus bud with two curling leaves on the crest */}
      <path d={`M ${x - 10} ${by + 6} Q ${x - 48} ${by - 6} ${x - 50} ${by - 30} Q ${x - 30} ${by - 18} ${x - 6} ${by - 10} Z M ${x + 10} ${by + 6} Q ${x + 48} ${by - 6} ${x + 50} ${by - 30} Q ${x + 30} ${by - 18} ${x + 6} ${by - 10} Z`} fill={GREEN} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M ${x} ${by + 8} Q ${x - 30} ${by - 14} ${x} ${by - 58} Q ${x + 30} ${by - 14} ${x} ${by + 8} Z`} fill={p.paper} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M ${x} ${by - 4} Q ${x - 12} ${by - 20} ${x} ${by - 42}`} fill="none" stroke={p.dim} strokeWidth={6} strokeLinecap="round" />
      <path d={ornament(x0, y0, x1, y1, e, arch, drop, sc)} fill={p.dim} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
      <path d={inner} fill={p.paper} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <rect x={x0 - e} y={y0 - arch} width={w} height={h + arch + drop} filter={`url(#${id}-m)`} clipPath={`url(#${id}-c)`} />
      <Holes pts={Array.from({ length: nt }, (_, i) => tri(x0 + d + 40 + i * (x1 - x0 - 2 * d - 80) / (nt - 1), y0 + d + 18)).flat()} r={3.2} />
      <Holes pts={Array.from({ length: nt }, (_, i) => tri(x0 + d + 40 + i * (x1 - x0 - 2 * d - 80) / (nt - 1), y1 - d - 18)).flat()} r={3.2} />
      {lace.map(([hx, hy, r], i) => <circle key={i} cx={hx} cy={hy} r={r} fill="#ffffff" />)}
      <circle cx={x} cy={by - 24} r={6} fill="#ffffff" />
      {/* the lashing where the stick holds the drop */}
      <circle cx={x} cy={y1 + drop * 0.42} r={11} fill={p.ink} /><circle cx={x} cy={y1 + drop * 0.42} r={4.5} fill="#ffffff" />
      {lines.map((l, i) => (
        <text key={i} x={x} y={ty + fs * (0.92 + i * 1.22)} textAnchor="middle" fontFamily={ENGRAVED} fontWeight={700} fontSize={fs} letterSpacing={ind ? 0 : 2} fill={p.ink}>{l}</text>))}
      {sub && <text x={x} y={ty + lines.length * fs * 1.22 + subFs * 1.0} textAnchor="middle" fontFamily={HUMANIST} fontWeight={700} fontSize={subFs} fill={p.dim}>{sub}</text>}
    </g>
  );
};

/** A speech caption: a strip of painted leather with a pointed tab toward the speaker (`dir` -1 left, 1 right). */
const Speech: React.FC<{ text: string; x: number; y: number; w: number; p: Palette; dir: number; tabX: number }> = ({ text, x, y, w, p, dir, tabX }) => {
  const ind = isIndic(text), size = 50, k = 0.5, kk = ind ? 0.625 : 0.5;
  const lines = wrapWords(text, Math.max(8, Math.floor((w - 100) / (size * kk)))).slice(0, 3);
  const fs = Math.max(44, Math.min(...lines.map((l) => fit(l, size, w - 100, k)))), h = lines.length * fs * 1.3 + 76, x0 = x - w / 2, y0 = y;
  return (
    <g>
      <path d={`M ${tabX - 34 * dir} ${y0 + h - 6} L ${tabX + 26 * dir} ${y0 + h + 50} L ${tabX + 40 * dir} ${y0 + h - 6} Z`} fill={p.paper} stroke={p.ink} strokeWidth={8} strokeLinejoin="round" />
      <polygon points={cutEdge(x0, y0, w, h, 0, 0, 12)} fill={p.dim} stroke={p.ink} strokeWidth={7} strokeLinejoin="round" />
      <rect x={x0 + 18} y={y0 + 18} width={w - 36} height={h - 36} rx={6} fill={p.paper} stroke={p.ink} strokeWidth={6} />
      <Holes pts={[...along(x0 + 40, y0 + 8, x0 + w - 40, y0 + 8, Math.round(w / 34)), ...along(x0 + 40, y0 + h - 8, x0 + w - 40, y0 + h - 8, Math.round(w / 34))]} r={3.6} />
      {lines.map((l, i) => <text key={i} x={x} y={y0 + 38 + fs * (0.95 + i * 1.3)} textAnchor="middle" fontFamily={HUMANIST} fontWeight={700} fontSize={fs} fill={p.ink}>{l}</text>)}
    </g>
  );
};

const Frame: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <AbsoluteFill style={{ background: bg }}><svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%">{children}</svg></AbsoluteFill>
);
/** A decaying shake for a strike: (dx, dy) in px. */
const shake = (t: number, at: number, amp = 14, d = 0.55) => { const u = (t - at) / d; if (u < 0 || u > 1) return [0, 0]; const e = amp * Math.pow(1 - u, 2); return [e * Math.sin(t * 71), e * Math.cos(t * 53) * 0.7]; };
/** A press: lift goes 1 -> 0 over [a, b], with a small overshoot bob after it lands. */
const press = (t: number, a: number, b: number) => 1 - inOut((t - a) / (b - a));

// ---------------------------------------------------------------- lamp-lights: the lamp is lit and the play begins

const LampLights: React.FC<SceneProps> = ({ palette, at = 0, title = 'The Ramayana', sub = 'told in painted leather', images = [] }) => {
  const p = usePalette(LEATHER_PUPPET, palette), t = useT(at);
  const b = 0.04 + 0.96 * easeOut((t - 0.35) / 1.5), flare = t > 0.35 ? Math.exp(-(t - 0.35) * 4) * clamp((t - 0.35) / 0.08) : 0;
  const lp = press(t, 1.7, 2.5), zoom = lerp(1, 1.035, inOut(t / 5.5));
  return (
    <Frame bg={p.ground}>
      <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
        <Screen p={p} t={t} b={b} flash={flare * 0.9} id="lpl" />
        <Puppet who="rama" href={images[0]} x={560} h={930} t={t} id="lpl-r" p={p} glow={clamp(b)} />
        {t > 1.6 && <g transform={`translate(${lerp(0, 40, lp)} ${-60 * lp})`}>
          <g transform={`translate(1330 ${430 + 4 * Math.sin(t * 2.2)}) scale(${1 + 0.3 * lp}) translate(-1330 -430)`}>
            <Lit id="lpl-t" lift={lp} glow={clamp(b)}><Plaque text={title} sub={sub} x={1330} y={430} w={960} size={104} p={p} lean={-12} /></Lit>
          </g>
        </g>}
      </g>
      {/* the lamp's flame, seen through the cloth as it is lit */}
      {flare > 0.01 && <g style={{ mixBlendMode: 'screen' }}><defs><radialGradient id="lpl-flame"><stop offset="0%" stopColor="#fff" /><stop offset="30%" stopColor={p.accent} /><stop offset="100%" stopColor={p.accent} stopOpacity={0} /></radialGradient></defs>
        <ellipse cx={960} cy={700} rx={260 * (0.4 + flare)} ry={340 * (0.4 + flare)} fill="url(#lpl-flame)" opacity={flare} /></g>}
      <Bleed p={p} t={t} b={b} id="lpl" />
    </Frame>
  );
};

// ---------------------------------------------------------------- two-puppet dialogue: they face each other and speak in turn

const Dialogue: React.FC<SceneProps> = ({ palette, at = 0, items = ['Give back what you took, and keep your crown.', 'The king of Lanka bows to no prince.'], images = [] }) => {
  const p = usePalette(LEATHER_PUPPET, palette), t = useT(at);
  const turns: Array<[number, number]> = [[0.5, 2.9], [3.1, 5.7]];
  const talk = (i: number) => { const [a, b] = turns[i]; if (t < a || t > b) return 0; return clamp((t - a) / 0.2) * clamp((b - t) / 0.2); };
  const beat = (i: number) => talk(i) * Math.abs(Math.sin((t - turns[i][0]) * Math.PI * 2.6));
  const cap = (i: number) => { const [a, b] = turns[i]; return t < a + 0.05 || t > b + 0.05 ? -1 : Math.max(press(t, a + 0.05, a + 0.45), 1 - press(t, b - 0.3, b + 0.05)); };
  const zoom = lerp(1.02, 1.0, inOut(t / 6));
  return (
    <Frame bg={p.ground}>
      <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-W / 2} ${-H / 2})`}>
        <Screen p={p} t={t} id="dlg" />
        <Puppet who="rama" href={images[0]} x={470} h={810} t={t} phase={0} sway={0.7} rot={2.5 * talk(0)} dy={-16 * beat(0)} id="dlg-a" p={p} />
        <Puppet who="ravana" href={images[2]} x={1430} h={820} t={t} phase={2.1} sway={0.7} rot={-2.5 * talk(1)} dy={-16 * beat(1)} id="dlg-b" p={p} />
        {[0, 1].map((i) => { const l = cap(i); if (l < 0 || l >= 0.999) return null; const cx = i ? 1060 : 860;
          return <g key={i} transform={`translate(${cx} 96) scale(${1 + 0.25 * l}) translate(${-cx} -96)`}><Lit id={`dlg-c${i}`} lift={l}>
            <Speech text={items[i] ?? ''} x={cx} y={96} w={1040} p={p} dir={i ? 1 : -1} tabX={i ? cx + 340 : cx - 340} /></Lit></g>; })}
      </g>
      <Bleed p={p} t={t} id="dlg" />
    </Frame>
  );
};

// ---------------------------------------------------------------- battle-clash: they rush together, the lamp flares, they part

const BattleClash: React.FC<SceneProps> = ({ palette, at = 0, title = 'The fight for Lanka', images = [] }) => {
  const p = usePalette(LEATHER_PUPPET, palette), t = useT(at), hit = 1.9;
  const wind = Math.sin(clamp((t - 0.3) / 0.4) * Math.PI) * (t < 0.7 ? 1 : 0);
  const rush = inOut((t - 0.6) / 1.3), part = inOut((t - hit - 0.05) / 1.0);
  const xa = 400 - 40 * wind + 250 * rush - 300 * part, xb = 1520 + 40 * wind - 250 * rush + 300 * part;
  const flash = t > hit ? Math.exp(-(t - hit) * 5) : 0, [sx, sy] = shake(t, hit);
  const tilt = t > hit ? Math.exp(-(t - hit) * 3) * Math.sin((t - hit) * 9) * 9 : 6 * rush * (1 - part);
  const capL = press(t, 2.7, 3.15);
  return (
    <Frame bg={p.ground}>
      <g transform={`translate(${sx} ${sy})`}>
        <Screen p={p} t={t} flash={Math.min(1, flash * 1.4)} id="btl" />
        <Puppet who="hanuman" href={images[1]} x={xa} h={850} t={t} phase={0.8} sway={0.6} rot={tilt} glow={1 + flash} id="btl-a" p={p} />
        <Puppet who="ravana" href={images[2]} x={xb} h={840} t={t} phase={2.6} sway={0.6} rot={-tilt} glow={1 + flash} id="btl-b" p={p} />
        {/* sparks of lamp light thrown from the strike */}
        {flash > 0.02 && <g style={{ mixBlendMode: 'screen' }}>{Array.from({ length: 26 }, (_, i) => {
          const a = rnd(i) * Math.PI * 2, u = easeOut((t - hit) / 0.6), d = (60 + rnd(i + 9) * 420) * u, l = 30 + 50 * (1 - u), cx = 950 + Math.cos(a) * d, cy = 740 + Math.sin(a) * d * 0.8;
          return <path key={i} d={`M ${cx} ${cy} L ${cx - Math.cos(a) * l} ${cy - Math.sin(a) * l * 0.8}`} stroke={i % 3 ? p.accent : '#ffffff'} strokeWidth={6 + rnd(i + 3) * 4} strokeLinecap="round" opacity={flash} />; })}</g>}
        {t > 2.7 && <g transform={`translate(960 250) scale(${1 + 0.28 * capL}) translate(-960 -250)`}><Lit id="btl-t" lift={capL}><Plaque text={title} x={960} y={250} w={860} size={76} p={p} lines={1} lean={16} /></Lit></g>}
      </g>
      <Bleed p={p} t={t} id="btl" />
    </Frame>
  );
};

// ---------------------------------------------------------------- entrance: a puppet glides in off the cloth and presses flat

const Entrance: React.FC<SceneProps> = ({ palette, at = 0, title = 'Hanuman', sub = 'the messenger leaps the sea', images = [] }) => {
  const p = usePalette(LEATHER_PUPPET, palette), t = useT(at), land = 2.5;
  const lift = press(t, 0.3, land), x = lerp(260, 720, inOut((t - 0.1) / (land - 0.1)));
  const settle = t > land ? Math.exp(-(t - land) * 5) * Math.sin((t - land) * 16) * 10 : 0;
  const glint = t > land ? Math.exp(-(t - land) * 3) * 0.6 : 0, capL = press(t, 2.9, 3.35);
  return (
    <Frame bg={p.ground}>
      <Screen p={p} t={t} flash={glint * 0.35} id="ent" />
      <Puppet who="hanuman" href={images[1]} x={x} h={920} t={t} phase={1.2} sway={0.8 * (1 - lift) + 0.3} rot={-6 * lift} dy={-80 * lift + settle} lift={lift} glow={1 + glint} id="ent-a" p={p} />
      {t > 2.9 && <g transform={`translate(1390 470) scale(${1 + 0.25 * capL}) translate(-1390 -470)`}><Lit id="ent-t" lift={capL}><Plaque text={title} sub={sub} x={1390} y={470} w={820} size={110} p={p} /></Lit></g>}
      <Bleed p={p} t={t} id="ent" />
    </Frame>
  );
};

export const LEATHER_PUPPET_LOOKS: Look[] = [LEATHER_PUPPET];
export const LEATHER_PUPPET_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'leather-puppet/lamp-lights': LampLights,
  'leather-puppet/two-puppet-dialogue': Dialogue,
  'leather-puppet/battle-clash': BattleClash,
  'leather-puppet/entrance': Entrance,
};
