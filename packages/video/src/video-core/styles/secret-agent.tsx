// Spy Opener (secret-agent), signature scenes: a short caper cut from paper. Every piece is opaque paper with a
// scissor-cut edge (cut once in the piece's own space, so it never crawls), a thin cut gap and a small paper shadow.
// The words are places: letters are buildings to run on and doors to go through. Profile silhouettes (hat, coat, shoes)
// run on twos; hot is the hero (the scarf that streams back), warm is the thing everyone is after.
//   word-skyline     the title stands as cut-paper buildings; the hero runs its rooftops; the camera trucks through a counter
//   shape-rhyme-run  match cuts on one circle at one centre and size, faster each time, landing on the subject
//   stop-time        a chase freezes on the stab; the key fact slaps on; then everything runs again
//   title-assembly   paper pieces fly back along a 30-degree grid and lock one per beat; the hero locks in last
import React from 'react';
import { W, H, Stage, clamp, easeOut, inOut, lerp, rnd, stepped, useT, usePalette, type SceneProps } from './shared.tsx';
import { solid } from './type.ts';
import { SECRET_AGENT } from './titles.tsx';

const GOTHIC = '"Space Grotesk", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
const SA = { ink: '#1b1714', paper: '#efe4c9', shade: '#d9cba8', warm: '#e2a52a', dark: '#2e2620' };
const hotOf = (palette?: SceneProps['palette']) => { const p = usePalette(SECRET_AGENT, palette); return p.accent === SECRET_AGENT.palette.accent ? '#d23a22' : p.accent; };
const twos = (t: number) => Math.floor(t * 15) / 15;
const BEAT = 0.5;

/** The scissor cut: low-frequency edge noise and a soft paper shadow, in the piece's own space. */
const CutDefs: React.FC<{ id?: string }> = ({ id = 'sa' }) => (
  <defs>
    {[3, 7, 11].map((seed, i) => (
      <filter key={i} id={`${id}-cut${i}`} x="-8%" y="-8%" width="116%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={2} seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={9} xChannelSelector="R" yChannelSelector="G" result="d" />
        <feDropShadow in="d" dx={6} dy={8} stdDeviation={4} floodColor="#000" floodOpacity={0.3} />
      </filter>
    ))}
    <filter id={`${id}-tex`}><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={3} seed={5} /><feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 0.22 0" /></filter>
  </defs>
);
/** One paper piece: everything inside gets the same cut edge and shadow; `gap` draws the cut gap in the ground colour. */
const Piece: React.FC<{ children: React.ReactNode; k?: number; transform?: string; opacity?: number }> = ({ children, k = 0, transform, opacity }) => (
  <g transform={transform} opacity={opacity}><g filter={`url(#sa-cut${k % 3})`}>{children}</g></g>
);

// ---------------------------------------------------------------- cut letters

const ADV: Record<string, number> = { I: 0.22, J: 0.34, M: 0.56, W: 0.6, ' ': 0.22, '1': 0.32, '.': 0.17, ',': 0.17, '-': 0.3, T: 0.4, L: 0.38, F: 0.38, E: 0.4 };
const adv = (c: string) => ADV[c] ?? 0.44;
const latin = (s: string) => /^[A-Za-z0-9 .,'!?&:-]*$/.test(s);
/** A condensed word cut letter by letter (tiny rotation and baseline jitter per letter); other scripts cut as one piece. */
const CutWord: React.FC<{ text: string; x: number; y: number; size: number; fill: string; gap: string; anchor?: 'start' | 'middle'; seed?: number; show?: (i: number) => number; doors?: boolean }> = ({ text, x, y, size, fill, gap, anchor = 'start', seed = 1, show, doors }) => {
  const up = latin(text) ? text.toUpperCase() : text;
  if (!latin(text)) {
    return <Piece k={seed}><text x={anchor === 'middle' ? x : x} y={y - size * 0.2} textAnchor={anchor} fontFamily={GOTHIC} fontWeight={700} fontSize={size * 0.68} fill={fill} stroke={gap} strokeWidth={6} paintOrder="stroke">{up}</text></Piece>;
  }
  const sx = 0.64, chars = up.split(''), total = chars.reduce((a, c) => a + adv(c) * size, 0);
  let cx = anchor === 'middle' ? x - total / 2 : x;
  return (
    <g>{chars.map((c, i) => {
      const w = adv(c) * size, px = cx; cx += w;
      if (c === ' ') return null;
      const u = show ? show(i) : 1; if (u <= 0) return null;
      const rot = (rnd(seed + i * 7) - 0.5) * 1.6, dy = (rnd(seed + i * 3) - 0.5) * 3;
      return (
        <Piece key={i} k={i + seed} transform={`translate(${px + w / 2} ${y + dy}) rotate(${rot})`} opacity={clamp(u * 3)}>
          <text x={0} y={0} textAnchor="middle" fontFamily={GOTHIC} fontWeight={700} fontSize={size} transform={`scale(${sx} 1)`} fill={fill} stroke={gap} strokeWidth={8 / sx} paintOrder="stroke">{c}</text>
          {doors && <>
            <clipPath id={`sa-l${seed}-${i}`}><text x={0} y={0} textAnchor="middle" fontFamily={GOTHIC} fontWeight={700} fontSize={size} transform={`scale(${sx} 1)`}>{c}</text></clipPath>
            <g clipPath={`url(#sa-l${seed}-${i})`}>{Array.from({ length: 8 }, (_, r) => Array.from({ length: 6 }, (_, q) => rnd(seed + i * 50 + r * 6 + q) > 0.5 && <rect key={`${r}-${q}`} x={-size * 0.3 + q * size * 0.105} y={-size * 0.68 + r * size * 0.08} width={size * 0.035} height={size * 0.042} fill={gap} opacity={0.85} />))}
              {/* a door only where the letter stands on a solid middle (a bar letter would split into a stray dot) */}
              {'AHMNOQTUW'.includes(c.toUpperCase()) && <rect x={-size * 0.045} y={-size * 0.13} width={size * 0.09} height={size * 0.13} fill={gap} />}</g>
          </>}
        </Piece>
      );
    })}</g>
  );
};
export const cutWordWidth = (text: string, size: number) => (latin(text) ? text.toUpperCase().split('').reduce((a, c) => a + adv(c) * size, 0) : text.length * size * 0.55);

// ---------------------------------------------------------------- silhouettes

/** A tall profile silhouette (~7 heads, 430 px at s = 1, feet at the origin, facing right): fedora, long coat, shoes,
 *  one solid shape with thin slits at the joints; the hero's scarf (hot) streams back. `phase` 0-1 runs the 8-drawing cycle. */
const Agent: React.FC<{ x: number; y: number; s?: number; phase?: number; run?: boolean; scarf?: string; gap: string; facing?: 1 | -1; hat?: boolean; t?: number }> = ({ x, y, s = 1, phase = 0, run = true, scarf, gap, facing = 1, hat = true, t = 0 }) => {
  const f = Math.floor(phase * 8) % 8, a = (f / 8) * Math.PI * 2;
  const sw = run ? 1 : 0.15;
  void a;
  // A keyed run cycle on eights, like a cut-out animator would pose it: contact, down, push, toe-off, a flight with the
  // back heel kicked high, recovery, passing and reach. The far leg runs four keys behind; arms swing against the legs
  // with the elbow tucked on the forward swing, and the body drops on the down key and rises in flight.
  const TH = [-44, -22, 6, 30, 26, -4, -38, -54], KN = [10, 34, 18, 14, 92, 112, 70, 24], BOB = [4, 0, 6, 12, 16, 12, 6, 4];
  const g = (k: number) => (f + k) % 8;
  const th1 = TH[g(0)] * sw, th2 = TH[g(4)] * sw, kn1 = (run ? KN[g(0)] : 12), kn2 = (run ? KN[g(4)] : 12);
  const ar1 = -th2 * 1.15 * sw, ar2 = -th1 * 1.15 * sw, bob = run ? BOB[f] : 0, lean = run ? 10 + (f % 4 === 1 ? 3 : 0) : 3;
  const I = SA.ink, flap = run ? BOB[f] * 0.9 + 4 : 2;
  // Cut from two papers: the far arm, far leg and the coat's inner skirt are a second, warmer black sheet behind the
  // near one, so the figure reads as layered pieces rather than one flat shape.
  const leg = (th: number, kn: number, far = false) => { const L = far ? SA.dark : I; return (
    <g transform={`rotate(${th} 0 -205)`}>
      <path d="M -17 -212 L 17 -212 L 13 -110 L -13 -110 Z" fill={L} />
      <g transform={`rotate(${kn} 0 -112)`}><path d="M -13 -116 L 13 -116 L 10 -12 L -10 -12 Z" fill={L} /><path d="M -12 -16 L 12 -18 L 44 -6 L 44 4 L -12 4 Z" fill={L} /><path d="M -14 -114 L 14 -114" stroke={gap} strokeWidth={2.5} /></g>
    </g>
  ); };
  const arm = (r: number, front: boolean) => (
    <g transform={`rotate(${r} 0 -338)`}>
      <path d="M -12 -342 L 12 -342 L 9 -262 L -9 -262 Z" fill={front ? I : SA.dark} />
      <g transform={`rotate(${-24 - (r < 0 ? Math.abs(r) * 1.1 : Math.abs(r) * 0.2)} 0 -264)`}><path d="M -9 -266 L 9 -266 L 6 -196 L 0 -176 L -6 -196 Z" fill={front ? I : SA.dark} />{front && <path d="M -8 -214 L 7 -212" stroke={gap} strokeWidth={2} />}</g>
      {front && <path d="M -10 -340 L 10 -338" stroke={gap} strokeWidth={2.5} />}
    </g>
  );
  const sc = scarf ? Array.from({ length: 6 }, (_, i) => `${-20 - i * 26} ${-372 + Math.sin(t * 9 - i * 0.9) * (4 + i * 2.5) + i * 3}`) : [];
  const figure = (
      <g transform={`rotate(${lean} 0 -10)`}>
          {arm(ar2, false)}{leg(th2, kn2, true)}
          {scarf && <path d={`M 10 -378 L ${sc.join(' L ')} L ${-20 - 5 * 26 - 10} ${-350 + 12} L ${-20} -360 Z`} fill={scarf} />}
          {leg(th1, kn1)}
          {/* the coat's back skirt flares and flaps with the stride */}
          <path d={`M -40 -236 L ${-58 - flap} -150 L ${-74 - flap * 1.6} ${-160 + flap * 0.4} L -46 -240 Z`} fill={SA.dark} />
          <path d="M -34 -352 Q 0 -366 30 -352 L 38 -230 L 50 -150 L 18 -156 L -10 -150 L -54 -146 L -42 -230 Z" fill={I} />
          {/* cut lines in the paper: a turned-up collar, the lapel, the belt and buckle, the coat's front edge */}
          <path d="M -20 -362 L -34 -390 L -6 -372 Z" fill={I} />
          <path d="M -12 -358 L 6 -316 L 22 -354" fill="none" stroke={gap} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M -41 -246 L 36 -246" stroke={gap} strokeWidth={3} /><rect x={4} y={-253} width={14} height={14} fill="none" stroke={gap} strokeWidth={2.5} />
          <path d="M 8 -316 L 14 -246 M 14 -238 L 24 -156" stroke={gap} strokeWidth={2.5} />
          <path d="M -18 -360 L 14 -360 L 12 -378 L -16 -378 Z" fill={I} />
          <path d="M -24 -400 Q -26 -434 2 -436 Q 28 -434 26 -404 L 30 -396 L 22 -392 Q 18 -374 -2 -372 Q -22 -374 -24 -400 Z" fill={I} />
          {hat && <path d="M -46 -420 Q 0 -428 46 -418 L 44 -412 L 26 -414 Q 26 -452 0 -456 Q -24 -452 -24 -416 L -46 -414 Z" fill={I} />}
          {hat && <path d="M -26 -423 L 27 -421" stroke={gap} strokeWidth={2.5} />}
          {/* the hero's hat band is cut from the same red as the scarf */}
          {hat && scarf && <path d="M -25 -429 L 26 -427 L 26 -420 L -25 -421 Z" fill={scarf} />}
          {/* a pocket flap and a shoulder seam cut into the coat */}
          <path d="M -30 -200 L -4 -202" stroke={gap} strokeWidth={2.5} /><path d="M -26 -350 Q -40 -330 -40 -300" fill="none" stroke={gap} strokeWidth={2} />
          {arm(ar1, true)}
          <path d="M -40 -205 L 40 -205" stroke={gap} strokeWidth={2.5} />
        </g>
    );
  return (
    <g transform={`translate(${x} ${y - bob * s}) scale(${s * facing} ${s})`}>
      <g stroke={gap} strokeWidth={8 / Math.max(0.4, s)} strokeLinejoin="round">{figure}</g>
      {figure}
    </g>
  );
};

// ---------------------------------------------------------------- scenes

/** Word skyline: the words stand as cut-paper buildings; the hero runs the rooftops; the camera trucks into a counter. */
const WordSkyline: React.FC<SceneProps> = ({ palette, at = 0, title = 'THE VAULT', sub = 'A CAPER IN PAPER' }) => {
  const t = useT(at), hot = hotOf(palette), tw = twos(t);
  const size = Math.min(440, (W * 0.86) / cutWordWidth(title, 1)), gy = 850, width = cutWordWidth(title, size), x0 = W / 2 - width / 2;
  // the counter to go through: the first O, A, D, P, R, Q, 0, 6, 8, 9 in the title, else the middle letter
  const up = title.toUpperCase(), idx = Math.max(0, [...up].findIndex((c) => 'OADPRQ0689B'.includes(c)) >= 0 ? [...up].findIndex((c) => 'OADPRQ0689B'.includes(c)) : Math.floor(up.length / 2));
  const lx = x0 + up.slice(0, idx).split('').reduce((a, c) => a + adv(c) * size, 0) + adv(up[idx]) * size / 2, ly = gy - size * 0.4;
  const truck = inOut(clamp((t - 4.0) / 1.5)), zoom = lerp(1, 9, truck * truck), cx = lerp(W / 2, lx, truck), cy = lerp(H / 2, ly, truck);
  const runU = clamp((t - 2.0) / 2.0), hx = lerp(x0 - 40, x0 + width + 40, runU), roof = gy - size * 0.72;
  return (
    <Stage bg={SA.paper}>
      <CutDefs />
      <g transform={`translate(${W / 2} ${H / 2}) scale(${zoom}) translate(${-cx} ${-cy})`}>
        <rect x={-2000} y={-2000} width={6000} height={6000} fill={SA.paper} />
        <Piece k={1} transform="translate(0 0)"><path d={`M -400 ${H * 0.95} L ${W + 400} ${H * 0.95 - (W + 800) * 0.577} L ${W + 400} ${H * 0.95 - (W + 800) * 0.577 + 260} L -400 ${H * 0.95 + 260} Z`} fill={SA.shade} /></Piece>
        <Piece k={2}><circle cx={1560} cy={250} r={120} fill={SA.shade} stroke={SA.paper} strokeWidth={6} /></Piece>
        <Piece k={0}><rect x={-600} y={gy} width={W + 1200} height={600} fill={SA.dark} /></Piece>
        <CutWord text={title} x={x0} y={gy + 6} size={size} fill={SA.ink} gap={SA.paper} seed={4} doors show={(i) => (t - i * 0.08) / 0.2} />
        {/* the thing everyone is after: a warm case on the last roof */}
        <Piece k={2}><g transform={`translate(${x0 + width - 70} ${roof - 2})`}><rect x={-40} y={-56} width={80} height={56} rx={6} fill={SA.ink} /><rect x={-34} y={-50} width={68} height={44} rx={4} fill={SA.warm} /><path d="M -14 -56 L -14 -70 L 14 -70 L 14 -56" stroke={SA.ink} strokeWidth={8} fill="none" /></g></Piece>
        {t > 1.9 && <Piece k={1}><Agent x={hx} y={roof + 4} s={0.42} phase={tw * 2} scarf={hot} gap={SA.paper} t={tw} /></Piece>}
        <Piece k={0}><text x={W / 2} y={gy + 120} textAnchor="middle" fontFamily={GOTHIC} fontWeight={600} fontSize={64} letterSpacing={solid(sub, 10)} fill={SA.paper} opacity={clamp((t - 0.8) / 0.3)}>{sub}</text></Piece>
        {/* through the counter: the next location, dark ground and a lit window */}
        {truck > 0.5 && <g opacity={clamp((truck - 0.5) * 4)}><circle cx={lx} cy={ly} r={size * 0.06} fill={SA.dark} /></g>}
      </g>
    </Stage>
  );
};

/** One round thing in a shape rhyme: coin, clock, planet, eye or the subject (a vault dial), all r = 280. */
const Round: React.FC<{ kind: string; hot: string; t: number }> = ({ kind, hot, t }) => {
  const cx = W / 2, cy = 500, r = 280, I = SA.ink;
  switch (kind) {
    case 'coin': return <Piece k={0}><circle cx={cx} cy={cy} r={r} fill={SA.shade} /><circle cx={cx} cy={cy} r={r * 0.82} fill="none" stroke={I} strokeWidth={10} /><text x={cx} y={cy + 90} textAnchor="middle" fontFamily={GOTHIC} fontWeight={700} fontSize={260} transform={`translate(${cx} 0) scale(0.7 1) translate(${-cx} 0)`} fill={I}>1</text>{Array.from({ length: 40 }, (_, i) => <path key={i} d={`M ${cx + Math.cos(i / 40 * 6.283) * r * 0.9} ${cy + Math.sin(i / 40 * 6.283) * r * 0.9} L ${cx + Math.cos(i / 40 * 6.283) * r * 0.98} ${cy + Math.sin(i / 40 * 6.283) * r * 0.98}`} stroke={I} strokeWidth={6} />)}</Piece>;
    case 'clock': return <Piece k={1}><circle cx={cx} cy={cy} r={r} fill={SA.paper} stroke={I} strokeWidth={22} />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={cx - 7} y={cy - r + 30} width={14} height={i % 3 ? 30 : 56} fill={I} transform={`rotate(${i * 30} ${cx} ${cy})`} />)}<path d={`M ${cx} ${cy} L ${cx} ${cy - 190}`} stroke={I} strokeWidth={18} strokeLinecap="round" transform={`rotate(${t * 40} ${cx} ${cy})`} /><path d={`M ${cx} ${cy} L ${cx + 130} ${cy}`} stroke={I} strokeWidth={22} strokeLinecap="round" /><circle cx={cx} cy={cy} r={20} fill={I} /></Piece>;
    case 'planet': return <><Piece k={2}><path d={`M ${cx - r * 1.55} ${cy + 40} Q ${cx} ${cy - 120} ${cx + r * 1.55} ${cy - 40}`} stroke={SA.shade} strokeWidth={40} fill="none" /></Piece><Piece k={0}><circle cx={cx} cy={cy} r={r} fill={SA.paper} /><path d={`M ${cx - r} ${cy - 60} Q ${cx} ${cy - 20} ${cx + r} ${cy - 80} L ${cx + r} ${cy - 10} Q ${cx} ${cy + 50} ${cx - r} ${cy + 10} Z`} fill={SA.shade} /><path d={`M ${cx - r * 0.9} ${cy + 120} Q ${cx} ${cy + 160} ${cx + r * 0.9} ${cy + 100}`} stroke={SA.shade} strokeWidth={30} fill="none" /></Piece><Piece k={1}><path d={`M ${cx - r * 1.55} ${cy + 40} Q ${cx} ${cy + 150} ${cx + r * 1.55} ${cy - 40}`} stroke={SA.shade} strokeWidth={40} fill="none" /></Piece></>;
    case 'eye': return <Piece k={1}><path d={`M ${cx - r * 1.5} ${cy} Q ${cx} ${cy - r * 1.3} ${cx + r * 1.5} ${cy} Q ${cx} ${cy + r * 1.3} ${cx - r * 1.5} ${cy} Z`} fill={SA.paper} /><circle cx={cx} cy={cy} r={r} fill={SA.shade} /><circle cx={cx} cy={cy} r={r * 0.55} fill={I} /><circle cx={cx + 50} cy={cy - 60} r={40} fill={SA.paper} /></Piece>;
    default: return <Piece k={2}><circle cx={cx} cy={cy} r={r} fill={SA.ink} /><circle cx={cx} cy={cy} r={r * 0.86} fill={SA.warm} />{Array.from({ length: 24 }, (_, i) => <rect key={i} x={cx - 5} y={cy - r * 0.84} width={10} height={i % 2 ? 26 : 46} fill={I} transform={`rotate(${i * 15 + t * 20} ${cx} ${cy})`} />)}<circle cx={cx} cy={cy} r={r * 0.42} fill={I} /><rect x={cx - 18} y={cy - r * 0.42} width={36} height={r * 0.84} fill={SA.warm} transform={`rotate(${t * 20} ${cx} ${cy})`} /><circle cx={cx} cy={cy} r={34} fill={hot} /></Piece>;
  }
};
/** Shape rhyme run: match cuts on the same circle, faster each time, landing on the subject. */
const ShapeRhymeRun: React.FC<SceneProps> = ({ palette, at = 0, items = ['COIN', 'CLOCK', 'PLANET', 'EYE', 'THE VAULT'] }) => {
  const t = useT(at), hot = hotOf(palette);
  const cuts = [0, 1.5, 2.5, 3.25, 3.75], kinds = ['coin', 'clock', 'planet', 'eye', 'subject'], grounds = [SA.dark, SA.paper, SA.dark, SA.shade, SA.paper];
  const i = Math.max(0, cuts.filter((c) => c <= t).length - 1), local = t - cuts[i];
  const g = grounds[i], ink = g === SA.dark ? SA.paper : SA.ink, label = items[i] ?? kinds[i].toUpperCase();
  return (
    <Stage bg={g}>
      <CutDefs />
      {/* a 30-degree band behind every round thing, the same place each time */}
      <Piece k={i}><path d={`M -200 ${H * 0.9} L ${W + 200} ${H * 0.9 - (W + 400) * 0.577} L ${W + 200} ${H * 0.9 - (W + 400) * 0.577 + 120} L -200 ${H * 0.9 + 120} Z`} fill={g === SA.dark ? '#3b322a' : SA.shade} /></Piece>
      {/* on the vault the run turns into the job: the agent darts in to the door, and its dial is worked in cut-out clicks,
          right, left, right, each turn landing on a held key the way a paper puppet moves */}
      {(() => { const dart = clamp((t - 4.2) / 0.7), turns = [[4.9, 60], [5.5, -95], [6.1, 40], [6.7, -25]], dial = i === 4 ? turns.reduce((acc, [at0, d]) => acc + d * stepped(clamp((t - at0) / 0.4), 3), 0) : 0;
        return <>
          <g transform={`rotate(${dial} ${W / 2} 500)`}><Round kind={kinds[i]} hot={hot} t={t} /></g>
          {i === 4 && <Piece k={1}><Agent x={lerp(W / 2 + 520, W / 2 + 370, easeOut(dart))} y={880} s={0.95} run={dart > 0 && dart < 1} phase={t * 2.4} facing={dart > 0 ? -1 : 1} scarf={hot} gap={g} t={t} /></Piece>}
        </>; })()}
      <CutWord text={label} x={W / 2} y={960} size={i === 4 ? 120 : 96} fill={ink} gap={g} anchor="middle" seed={i * 5} show={() => 1} />
    </Stage>
  );
};

/** Stop-time: a chase across a cut-paper city freezes on the stab; the key fact slaps on; then everything runs on. */
const StopTime: React.FC<SceneProps> = ({ palette, at = 0, title = '3 MINUTES', sub = 'TO CRACK THE SAFE' }) => {
  const t = useT(at), hot = hotOf(palette);
  const stab = 1.5, resume = stab + 2 * BEAT, slapAt = stab + BEAT;
  const clock = t < stab ? t : t < resume ? stab : t - (resume - stab); // frozen time inside the stop
  const tw = twos(clock), scroll = clock * 520;
  const city = React.useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: i * 180, w: 120 + rnd(i) * 90, h: 180 + rnd(i * 3) * 320, win: rnd(i * 7) })), []);
  const frozen = t >= stab && t < resume;
  const slap = clamp((t - slapAt) / 0.1);
  const loop = 26 * 180;
  return (
    <Stage bg={SA.paper}>
      <CutDefs />
      <Piece k={0}><circle cx={1500} cy={250} r={150} fill={SA.shade} /></Piece>
      <g transform={`translate(${-((scroll * 0.4) % loop)} 0)`}>
        {[0, loop].map((o) => <Piece key={o} k={2}>{city.map((b, i) => <g key={i}><rect x={o + b.x} y={780 - b.h} width={b.w} height={b.h + 10} fill={SA.shade} />{Array.from({ length: Math.floor(b.h / 60) }, (_, j) => Array.from({ length: 3 }, (_, q) => rnd(i * 40 + j * 3 + q) > 0.35 && <rect key={`${j}-${q}`} x={o + b.x + 16 + q * (b.w - 32) / 3} y={804 - b.h + j * 60} width={(b.w - 32) / 3 - 14} height={22} fill={SA.dark} />))}</g>)}</Piece>)}
      </g>
      <Piece k={0}><rect x={-100} y={770} width={W + 200} height={400} fill={SA.ink} /></Piece>
      <g transform={`translate(${-(scroll % 240)} 0)`}>{Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 240} y={880} width={120} height={14} fill={SA.paper} opacity={0.4} />)}</g>
      <Piece k={1}><Agent x={1300} y={782} s={0.85} phase={tw * 1.9} scarf={hot} gap={SA.paper} t={tw} /></Piece>
      <Piece k={2}><Agent x={620} y={782} s={0.82} phase={tw * 1.9 + 0.5} gap={SA.paper} t={tw} /></Piece>
      {frozen && <rect width={W} height={H} fill={SA.paper} opacity={0.12} />}
      {slap > 0 && <g transform={`translate(${W / 2} 250) rotate(-5) scale(${lerp(1.25, 1, slap)})`}>{(() => { const ts = Math.min(220, (220 * (W - 320)) / Math.max(1, cutWordWidth(title, 220))), ss = Math.max(40, Math.min(56, (56 * (W - 360)) / Math.max(1, sub.length * 38))), sw = (sub.length * 38 * ss) / 56; return <>
        <Piece k={1}><rect x={-cutWordWidth(title, ts) / 2 - 50} y={-210 * ts / 220} width={cutWordWidth(title, ts) + 100} height={250 * ts / 220} fill={SA.ink} /></Piece>
        <CutWord text={title} x={0} y={0} size={ts} fill={SA.warm} gap={SA.ink} anchor="middle" seed={9} />
        <Piece k={2}><rect x={-sw / 2 - 34} y={50} width={sw + 68} height={84} fill={SA.paper} /><text x={0} y={113} textAnchor="middle" fontFamily={GOTHIC} fontWeight={600} fontSize={ss} letterSpacing={solid(sub, 4)} fill={SA.ink}>{sub}</text></Piece>
      </>; })()}</g>}
    </Stage>
  );
};

/** Title assembly: paper pieces fly back along a 30-degree grid, one locking in per beat; the hero locks last. */
const TitleAssembly: React.FC<SceneProps> = ({ palette, at = 0, title = 'THE KEYHOLDER', sub = 'EPISODE TWO' }) => {
  const t = useT(at), hot = hotOf(palette);
  const words = title.split(' ');
  const lines = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words;
  const size = Math.min(260, 1080 / Math.max(...lines.map((l) => cutWordWidth(l, 1))));
  // pieces in order: band, disc, ledge, each line, the sub strip; then the hero (the accent) on the loudest stab at 4 s
  // the three ground pieces snap in fast (a quarter beat each) so the title starts landing before 1 s
  const lock = (i: number) => i < 3 ? 0.15 + i * 0.25 : 0.95 + (i - 3) * BEAT;
  const fly = (i: number, dist = 1400) => { const u = clamp((t - lock(i) + 0.3) / 0.3), e = 1 - easeOut(u); return { u, dx: -e * dist * 0.866, dy: e * dist * 0.5 }; };
  const nPieces = 3 + lines.length + 1, heroAt = Math.max(3.3, lock(nPieces));
  const hu = clamp((t - heroAt + 0.3) / 0.3), he = 1 - easeOut(hu);
  const top = 300, subY = top + lines.length * size * 0.98 - 70, subW = sub.length * 40 + 70;
  return (
    <Stage bg={SA.paper}>
      <CutDefs />
      {(() => { const f = fly(0); return f.u > 0 && <Piece k={0} transform={`translate(${f.dx} ${f.dy})`}><path d={`M -200 ${H * 1.02} L ${W + 200} ${H * 1.02 - (W + 400) * 0.577} L ${W + 200} ${H * 1.02 - (W + 400) * 0.577 + 300} L -200 ${H * 1.02 + 300} Z`} fill={SA.shade} /></Piece>; })()}
      {(() => { const f = fly(1); return f.u > 0 && <Piece k={1} transform={`translate(${f.dx} ${f.dy})`}><circle cx={1530} cy={430} r={250} fill={SA.dark} /></Piece>; })()}
      {(() => { const f = fly(2); return f.u > 0 && <Piece k={2} transform={`translate(${f.dx} ${f.dy})`}><path d="M 1250 880 L 1820 860 L 1830 900 L 1240 920 Z" fill={SA.ink} /></Piece>; })()}
      {lines.map((l, i) => { const f = fly(3 + i, 1800); return f.u > 0 && <g key={i} transform={`translate(${f.dx} ${f.dy})`}><CutWord text={l} x={150} y={top + i * (size * 0.98)} size={size} fill={SA.ink} gap={SA.paper} seed={3 + i * 11} /></g>; })}
      {(() => { const f = fly(3 + lines.length); return f.u > 0 && <Piece k={2} transform={`translate(${f.dx} ${f.dy})`}><path d={`M 150 ${subY + 20} L ${150 + subW} ${subY + 10} L ${150 + subW + 14} ${subY + 104} L 156 ${subY + 110} Z`} fill={SA.ink} /><text x={186} y={subY + 82} fontFamily={GOTHIC} fontWeight={600} fontSize={58} letterSpacing={solid(sub, 6)} fill={SA.paper}>{sub}</text></Piece>; })()}
      {hu > 0 && <Piece k={1} transform={`translate(${-he * 1200 * 0.866} ${he * 1200 * 0.5})`}>
        <Agent x={1530} y={872} s={1.12} run={false} scarf={hot} gap={SA.paper} t={t} />
        <g transform="translate(1590 640) rotate(-20)"><circle r={22} fill={SA.ink} /><circle r={16} fill={SA.warm} /><circle r={7} fill={SA.ink} /><path d="M 18 -6 L 80 -6 L 80 6 L 70 6 L 70 18 L 60 18 L 60 6 L 18 6 Z" fill={SA.warm} stroke={SA.ink} strokeWidth={4} /></g>
      </Piece>}
    </Stage>
  );
};

export const SECRET_AGENT_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'secret-agent/word-skyline': WordSkyline,
  'secret-agent/shape-rhyme-run': ShapeRhymeRun,
  'secret-agent/stop-time': StopTime,
  'secret-agent/title-assembly': TitleAssembly,
};
