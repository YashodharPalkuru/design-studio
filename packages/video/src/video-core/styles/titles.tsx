// Titles family: openers, chapter cards, punchlines. Type and shape on a beat.
//   Secret Agent Titles  iris rings close to a keyhole; dossier card with a stamp
//   Swiss Grid           strict grid, rules slide in, one red block; a big number that counts
//   Word Flash           words cut on the beat, black/white inverts; words stack to fill the frame
//   Silhouette Beat      flat silhouettes step across colour bands on the beat; silhouettes count up
//   Print Scroll         one long take across a printed sheet; letterpress words stamp in
//   Neon Sign            neon letters flicker on; neon icons wired together
import React from 'react';
import { W, H, Stage, Cam, Grain, Vignette, HeroImage, back, clamp, easeOut, fitTitle, inOut, lerp, ramp, rnd, stepped, typed, useT, usePalette, type Look, type SceneProps } from './shared.tsx';
import { isIndic, solid } from './type.ts';

const GROT = '"Space Grotesk", "Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', INTER = '"Inter", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif', MONO = '"Space Mono", "Noto Sans Telugu", "Noto Sans Devanagari", monospace', SERIF = '"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", serif';  // Indic fallbacks: a Telugu or Hindi title shapes in Noto, not the system monospace

// ------------------------------------------------------------------ Secret Agent Titles
export const SECRET_AGENT: Look = { id: 'secret-agent', title: 'Spy Opener', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#101418', ground2: '#1c2430', ink: '#f2ece0', paper: '#e9dfc9', accent: '#e0402a', dim: '#5b6675' }, feel: { ease: 'out', maxSpeed: 0.4 } };

const IrisTitle: React.FC<SceneProps> = ({ palette, at = 0, title = 'THE KEYHOLDER', sub = 'EPISODE 2' }) => {
  const t = useT(at), p = usePalette(SECRET_AGENT, palette);
  // rings close in steps on the beat (0.5 s), then the keyhole opens onto the title
  const rings = [0, 1, 2, 3, 4].map((i) => {
    const close = ramp(t, 0.2 + i * 0.32, 0.45, back);
    return 1300 - i * 190 - close * (620 - i * 40);
  });
  const open = ramp(t, 2.0, 0.6, inOut), letters = ramp(t, 2.3, 1.2);
  const shown = Math.round(title.length * letters);
  const tls = isIndic(title) ? 0 : 18, sls = isIndic(sub) ? 0 : 14; // letter spacing splits an Indic vowel sign from its consonant
  const ft = fitTitle(title, 168, W - 220, { family: GROT, weight: 700, spacing: tls }), fs = fitTitle(sub, 44, W - 300, { family: MONO, weight: 700, spacing: sls });
  let before = 0;
  return (
    <Stage bg={p.ground}>
      <defs><clipPath id="sa-key"><circle cx={W / 2} cy={H / 2 - 60} r={lerp(90, 1300, open)} /><path d={`M ${W / 2 - lerp(55, 900, open)} ${H / 2 - 20} L ${W / 2 + lerp(55, 900, open)} ${H / 2 - 20} L ${W / 2 + lerp(90, 1200, open)} ${H / 2 + lerp(190, 900, open)} L ${W / 2 - lerp(90, 1200, open)} ${H / 2 + lerp(190, 900, open)} Z`} /></clipPath></defs>
      {rings.map((r, i) => <circle key={i} cx={W / 2} cy={H / 2} r={Math.max(0, r)} fill="none" stroke={i === 4 ? p.accent : p.ink} strokeWidth={i === 4 ? 14 : 8} opacity={1 - open} />)}
      <g clipPath="url(#sa-key)">
        <rect width={W} height={H} fill={p.accent} />
        <rect x={0} y={H * 0.62} width={W} height={H * 0.38} fill={p.ground} opacity={0.9} />
        {ft.lines.map((l, i) => { const from = before; before += l.length + 1;
          return <text key={i} x={W / 2} y={H * 0.47 + (i - (ft.lines.length - 1)) * ft.size * 1.02} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={ft.size} letterSpacing={tls} fill={p.ink}>{l.slice(0, Math.max(0, shown - from))}</text>; })}
        <text x={W / 2} y={H * 0.76} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={fs.size} letterSpacing={sls} fill={p.ink} opacity={ramp(t, 3.2, 0.4)}>{fs.lines.join(' ')}</text>
      </g>
      <Grain id="sa-g" seed={Math.floor(t * 12)} op={0.18} />
    </Stage>
  );
};

/** `hero`: a photo of the subject clipped into the file's photo slot, printed in two inks, with a paper clip; it
 *  develops in from the ground colour as the subject line types. Without it the slot keeps a silhouette. */
const Dossier: React.FC<SceneProps> = ({ palette, at = 0, title = 'SUBJECT: THE LASER', items = ['FIRST LIT: 1960', 'LIGHT: ONE COLOUR', 'USES: SURGERY TO SCANNERS'], label = 'CLASSIFIED', hero }) => {
  const t = useT(at), p = usePalette(SECRET_AGENT, palette);
  const slide = ramp(t, 0, 0.7, back), stamp = ramp(t, 2.6, 0.18, easeOut);
  const push = 1 + 0.04 * inOut(t / 5);
  return (
    <Stage bg={p.ground}>
      <Cam zoom={push}>
        <g transform={`translate(${lerp(-1200, 0, slide)} 0) rotate(${lerp(-8, -2, slide)} ${W / 2} ${H / 2})`}>
          <rect x={430} y={150} width={1060} height={780} fill="#000" opacity={0.4} transform="translate(18 22)" />
          <rect x={430} y={150} width={1060} height={780} fill={p.paper} />
          <rect x={430} y={150} width={1060} height={90} fill={p.ground2} />
          <text x={470} y={210} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.paper} letterSpacing={6}>FILE 0417</text>
          <rect x={470} y={290} width={260} height={320} fill={p.ground2} />
          {/* a silhouette instead of a face, or the subject's photo printed in the file's two inks */}
          {hero ? <g>
            <HeroImage href={hero} x={470} y={290} w={260} h={320} fit="slice" treat="duotone" dark={p.ground} light={p.paper} id="sa-dossier" />
            <rect x={470} y={290} width={260} height={320} fill={p.ground2} opacity={1 - ramp(t, 0.7, 1.1, inOut)} />
            <rect x={470} y={290} width={260} height={320} fill="none" stroke={p.ground} strokeWidth={4} />
            <path d="M 690 268 L 690 330 Q 690 344 676 344 Q 662 344 662 330 L 662 282 Q 662 272 672 272 Q 682 272 682 282 L 682 326" fill="none" stroke="#9aa0a6" strokeWidth={5} strokeLinecap="round" />
          </g> : <g fill={p.ground}><circle cx={600} cy={400} r={62} /><path d="M 500 600 Q 600 450 700 600 Z" /></g>}
          {/* the subject line wraps inside the file card; it types on across its lines */}
          {(() => { const ft = fitTitle(title, 46, 1040, { family: MONO, weight: 700 }, 1), n = typed(title, t, 0.8, 22).length; let from = 0;
            return ft.lines.map((l, i) => { const s = l.slice(0, Math.max(0, n - from)); from += l.length + 1; return <text key={`ti${i}`} x={780} y={330 + i * 56} fontFamily={MONO} fontWeight={700} fontSize={ft.size} fill={p.ground}>{s}</text>; }); })()}
          {items.map((it, i) => <text key={i} x={780} y={420 + (fitTitle(title, 46, 1040, { family: MONO, weight: 700 }, 1).lines.length - 1) * 56 + i * 70} fontFamily={MONO} fontSize={40} fill={p.ground}>{typed(it, t, 1.3 + i * 0.45, 30)}</text>)}
          {[0, 1, 2, 3].map((i) => <rect key={i} x={470} y={680 + i * 52} width={lerp(0, 900 - i * 140, ramp(t, 1.6 + i * 0.15, 0.4))} height={26} fill={p.ground} opacity={0.85} />)}
          {stamp > 0 && <g transform={`translate(1180 760) rotate(-14) scale(${lerp(2.2, 1, stamp)})`} opacity={stamp * 0.92}>
            <rect x={-300} y={-62} width={600} height={124} fill="none" stroke={p.accent} strokeWidth={10} />
            <text textAnchor="middle" y={22} fontFamily={GROT} fontWeight={700} fontSize={64} letterSpacing={solid(label, 6)} textLength={isIndic(label) ? undefined : 540} lengthAdjust={isIndic(label) ? undefined : 'spacingAndGlyphs'} fill={p.accent}>{label}</text>
          </g>}
        </g>
      </Cam>
      <Vignette id="sa-v" op={0.7} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Swiss Grid
const PAPER_SEED = 11;
/** A tint of the spot colour, the second value a two-ink poster gets for free: `k` of `ink` laid over `paper`. */
const tintOf = (ink: string, paper: string, k: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [a, b] = [h(ink), h(paper)]; return `#${a.map((v, i) => Math.round(b[i] + (v - b[i]) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Printed, not rendered: the Swiss Grid's press. The signal red is pulled out as its own plate and laid down 2 px off
 *  register (a sliver of paper where it missed, overprinting what it lands on when `over` is multiply), and every ink
 *  edge is roughened a pixel or two by the paper, so flat shapes read as ink pressed into a sheet. `paper` is the ground
 *  the red was printed on. */
const SwissPress: React.FC<{ id: string; paper: string; over?: 'multiply' | 'normal'; children: React.ReactNode }> = ({ id, paper, over = 'multiply', children }) => (
  <>
    <defs><filter id={id} x={0} y={0} width={W} height={H} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0.89  0 0 0 0 0.14  0 0 0 0 0.11  1.6 -1.6 -0.4 0 0" result="redU" />
      {/* the matrix sees unpremultiplied colour, so a glyph's soft edge would read as solid red: weigh it by its own alpha */}
      <feComposite in="redU" in2="SourceGraphic" operator="in" result="red" />
      <feFlood floodColor={paper} result="pap" /><feComposite in="pap" in2="red" operator="in" result="hole" />
      <feMerge result="base"><feMergeNode in="SourceGraphic" /><feMergeNode in="hole" /></feMerge>
      <feOffset in="red" dx={2} dy={1.5} result="plate" />
      {over === 'multiply' ? <feBlend in="plate" in2="base" mode="multiply" result="press" /> : <feMerge result="press"><feMergeNode in="base" /><feMergeNode in="plate" /></feMerge>}
      <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={2} seed={PAPER_SEED} result="tooth" />
      <feDisplacementMap in="press" in2="tooth" scale={2.4} xChannelSelector="R" yChannelSelector="G" />
    </filter></defs>
    <g filter={`url(#${id})`}>{children}</g>
  </>
);
export const SWISS_GRID: Look = { id: 'swiss-grid', title: 'Bold Grid', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#f4f2ee', ground2: '#e6e2da', ink: '#111111', paper: '#ffffff', accent: '#e3241b', dim: '#9a968e' }, feel: { ease: 'out', maxSpeed: 0.6 } };

/** `hero`: a photo set on the grid under the title (columns 6-12, lower third), black and white, wiped in from the left. */
const GridChapter: React.FC<SceneProps> = ({ palette, at = 0, title = 'How the signal\nfinds you', label = '02', sub = 'CHAPTER', hero, items = ['Every phone talks', 'to a tower a few', 'kilometres away.'] }) => {
  const t = useT(at), p = usePalette(SWISS_GRID, palette);
  const cols = 12, gw = W / cols;
  // The title fits its six and a half columns: a hand-broken title keeps its breaks at the size its longest line fits;
  // an unbroken one is broken by fitTitle. The chapter mark fits the colour block (a number, or a word in any script).
  const tf = { family: GROT, weight: 700, spacing: -3 }, tw = gw * 6.4; // the slow push-in grows the page 3.5%: keep that margin
  const { lines, size: ts } = title.includes('\n') ? (() => { const ls = title.split('\n'); return { lines: ls, size: Math.min(...ls.map((l) => fitTitle(l, 118, tw, tf, 0).size)) }; })() : fitTitle(title, 118, tw, tf, 0.8);
  const lf = fitTitle(label, 340, gw * 3.2, { family: GROT, weight: 700 }, 0.4), tag = [...sub].length <= 14 && !isIndic(sub), sfam = tag ? MONO : INTER, ssp = tag ? 10 : 0, sf = fitTitle(sub, tag ? 40 : 44, gw * 3.2, { family: sfam, weight: tag ? 700 : 500, spacing: ssp }, 1);
  // the running caption up the block's edge is a short tag: a sentence sub leaves it out
  const edge = `${sub} ${label}`, showEdge = [...edge].length <= 24, es = fitTitle(edge, 40, H * 0.86, { family: MONO, weight: 700, spacing: 8 }, 0.5).size;
  return (
    <Stage bg={p.ground}>
      <SwissPress id="sg-press-gridchapter" paper={p.ground} over="multiply">
      <g transform={`translate(${W / 2} ${H / 2}) scale(${1 + 0.035 * inOut(clamp(t / 5.5))}) translate(${-W / 2} ${-H / 2})`}>
      {Array.from({ length: cols + 1 }, (_, i) => <line key={i} x1={i * gw} x2={i * gw} y1={0} y2={H * ramp(t, i * 0.03, 0.5)} stroke={p.ground2} strokeWidth={2} />)}
      {/* a second beat: a pulse runs along the grid, column by column, after the poster has set */}
      {Array.from({ length: cols - 4 }, (_, k) => { const i = k + 5, u = clamp(1 - Math.abs(t - 2.6 - k * 0.08) / 0.18); return u > 0 && <rect key={`pl${i}`} x={i * gw - 3} y={0} width={6} height={H} fill={p.accent} opacity={0.55 * u} />; })}
      <rect x={0} y={0} width={gw * 4 * ramp(t, 0.25, 0.45)} height={H} fill={p.accent} />
      {lf.lines.map((l, i) => <text key={`lb${i}`} x={gw * 0.5} y={H * 0.42 - (lf.lines.length - 1 - i) * lf.size * 0.95} fontFamily={GROT} fontWeight={700} fontSize={lf.size} fill={p.paper} opacity={ramp(t, 0.55, 0.3)} transform={`translate(0 ${lerp(60, 0, ramp(t, 0.55, 0.4))})`}>{l}</text>)}
      {sf.lines.map((l, i) => <text key={`sb${i}`} x={gw * 0.55} y={H * 0.53 + i * sf.size * 1.3} fontFamily={sfam} fontWeight={tag ? 700 : 500} fontSize={sf.size} letterSpacing={ssp} fill={p.paper} opacity={ramp(t, 0.8, 0.3)}>{l}</text>)}
      <line x1={gw * 5} x2={gw * 5 + gw * 6.5 * ramp(t, 0.9, 0.5)} y1={H * 0.3} y2={H * 0.3} stroke={p.ink} strokeWidth={10} />
      {lines.map((l, i) => (
        <g key={i} clipPath={`inset(0)`}>
          <text x={gw * 5} y={H * 0.3 + 32 + ts + i * ts * 1.1} fontFamily={GROT} fontWeight={700} fontSize={ts} letterSpacing={-3} fill={p.ink}
            opacity={ramp(t, 1.1 + i * 0.15, 0.25)} transform={`translate(${lerp(80, 0, ramp(t, 1.1 + i * 0.15, 0.45))} 0)`}>{l}</text>
        </g>
      ))}
      {hero && <g clipPath={`inset(0 ${(1 - ramp(t, 1.3, 0.7, inOut)) * 100}% 0 0)`}>
        <svg x={gw * 5} y={H * 0.6} width={gw * 6.5} height={H * 0.35} viewBox={`0 0 ${gw * 6.5} ${H * 0.35}`} style={{ filter: 'contrast(1.7) brightness(1.2)' }}>
          {/* printed in the page's own two inks: black ink on the paper, so the sky is the paper and not a grey slab */}
          <HeroImage href={hero} x={0} y={-H * 0.02 * ramp(t, 1.3, 3, inOut)} w={gw * 6.5} h={H * 0.39} fit="slice" treat="duotone" dark={p.ink} light={p.ground} id="sg-hero" /></svg></g>}
      {/* the signal colour overprinted on the picture's last two columns, the way a second ink lands on a poster: the photo shows through it */}
      {hero && <rect x={gw * 9.5} y={H * 0.6} width={gw * 2} height={H * 0.35 * ramp(t, 1.9, 0.45, inOut)} fill={p.accent} style={{ mixBlendMode: 'multiply' }} />}
      {!hero && <rect x={gw * 11} y={H * 0.84} width={gw * 0.6} height={gw * 0.6 * ramp(t, 1.6, 0.3, back)} fill={p.ink} />}
      {/* a poster, not a slide: a short body set on the colour block, a running caption up its edge, column marks along the top */}
      <g opacity={ramp(t, 1.5, 0.4)} transform={`translate(0 ${lerp(24, 0, ramp(t, 1.5, 0.5))})`}>
        {items.slice(0, 3).map((l, i) => <text key={i} x={gw * 0.55} y={H * 0.68 + i * 56} fontFamily={INTER} fontWeight={500} fontSize={44} fill={p.paper}>{l}</text>)}
        <line x1={gw * 0.55} x2={gw * 3.4} y1={H * 0.68 - 70} y2={H * 0.68 - 70} stroke={p.paper} strokeWidth={4} />
      </g>
      {showEdge && <text transform={`translate(${gw * 3.75} ${H * 0.95}) rotate(-90)`} fontFamily={MONO} fontWeight={700} fontSize={es} letterSpacing={8} fill={p.paper} opacity={ramp(t, 1.7, 0.4)}>{edge}</text>}
      <g fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.ink} opacity={ramp(t, 1.0, 0.4)}>
        {[5, 8, 11].map((c, i) => <text key={c} x={gw * c + 8} y={72}>{String(i + 1).padStart(2, '0')}</text>)}
      </g>
      </g>
      </SwissPress>
      {/* printed, not rendered: a fixed paper tooth and a faint fibre over the flat inks */}
      <Grain id={`sg-paper-${PAPER_SEED}`} seed={PAPER_SEED} op={0.22} freq={0.75} />
      <Grain id="sg-fibre" seed={3} op={0.08} freq={0.06} />
    </Stage>
  );
};

/** `hero`: a photo of the thing counted, toned dark behind the right of the number so the figure still reads. */
const BigNumber: React.FC<SceneProps> = ({ palette, at = 0, values = [384400], label = 'km', title = 'Distance to the Moon', hero, sub = 'about 30 Earths in a row', items = ['EARTH', 'MOON'] }) => {
  const t = useT(at), p = usePalette(SWISS_GRID, palette);
  const v = values[0] ?? 0, dp = Math.min(2, (String(v).split('.')[1] ?? '').length), n = v * ramp(t, 0.3, 1.6, inOut); // 21.8 counts up as 21.8, not 22
  const gw = W / 12;
  // the number is sized once, on its final value, to the room left of the picture (or the frame): it never runs into the Moon
  // (digits are near-monospaced, so a width of 0.6 em a figure is a safe cap even before the display font has loaded for measuring)
  const fin = v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }), room = (hero ? gw * 6.1 : W - gw * 0.6) - gw * 0.6 - 30;
  const ns = Math.min(fitTitle(fin, 300, room, { family: GROT, weight: 700, spacing: -8 }, 0.4).size, Math.floor(room / (fin.length * 0.6)));
  return (
    <Stage bg={p.ink}>
      <SwissPress id="sg-press-bignumber" paper={p.ink} over="normal">
      {hero && <g opacity={ramp(t, 0.1, 0.8)}><HeroImage href={hero} x={gw * 6.6} y={H * 0.08 - 20 * ramp(t, 0, 4)} w={gw * 5.2} h={H * 0.78} treat="duotone" dark={p.ink} light="#8e8e8e" id="sg-num-hero" />
        {/* printed, not projected: the picture is screened through a fine dot, like a poster's halftone, so the grey reads as ink */}
        <defs><pattern id="sg-num-dot" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={4.5} cy={4.5} r={2.6} fill="#000" /></pattern>
          <mask id="sg-num-m"><HeroImage href={hero} x={gw * 6.6} y={H * 0.08 - 20 * ramp(t, 0, 4)} w={gw * 5.2} h={H * 0.78} treat="mono" id="sg-num-mm" /></mask></defs>
        <rect x={gw * 6.6} y={0} width={gw * 5.2} height={H} fill="url(#sg-num-dot)" opacity={0.45} mask="url(#sg-num-m)" style={{ mixBlendMode: 'multiply' }} /></g>}
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={gw * 2 * i} y={H - 20 - 170 * rnd(i + 3) * ramp(t, 0.2 + i * 0.08, 0.6)} width={gw * 1.6} height={300} fill={i === 3 ? p.accent : tintOf(p.accent, p.ink, 0.22)} />)}
      <text x={gw * 0.6} y={H * 0.5} fontFamily={GROT} fontWeight={700} fontSize={ns} letterSpacing={-8} fill={p.paper}>{n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}</text>
      <text x={gw * 0.7} y={H * 0.5 + 105} fontFamily={MONO} fontWeight={700} fontSize={56} fill={p.accent} opacity={ramp(t, 1.8, 0.3)}>{label.toUpperCase()}</text>
      <line x1={gw * 0.6} x2={gw * 0.6 + gw * 9 * ramp(t, 0.1, 0.6)} y1={H * 0.2} y2={H * 0.2} stroke={p.paper} strokeWidth={6} />
      <text x={gw * 0.6} y={H * 0.2 - 30} fontFamily={INTER} fontWeight={600} fontSize={44} fill={p.paper} opacity={ramp(t, 0.4, 0.3)}>{title}</text>
      {/* the number as a scale: from one end to the other, measured in the first */}
      {(() => { const u = ramp(t, 2.0, 1.2, inOut), x0 = gw * 0.6 + 24, x1 = gw * 6.2, y = H * 0.7, k = Math.floor(30 * u);
        return <g opacity={ramp(t, 2.0, 0.3)}>
          <circle cx={x0} cy={y} r={24} fill={p.paper} />
          {Array.from({ length: k }, (_, i) => { const pop = back(clamp((u * 30 - i) / 3)); return <circle key={i} cx={x0 + 48 + ((x1 - x0 - 60) / 30) * i} cy={y} r={7 * pop} fill="none" stroke={p.paper} strokeWidth={2.5} opacity={0.7} />; })}
          <circle cx={x1} cy={y} r={11 + 26 * ramp(t, 3.1, 0.6) * (1 - ramp(t, 3.1, 0.6))} fill="none" stroke={p.accent} strokeWidth={4} opacity={ramp(t, 3.1, 0.05) * (1 - ramp(t, 3.1, 0.6))} />
          <circle cx={x1} cy={y} r={11} fill={p.accent} opacity={ramp(t, 3.1, 0.2)} />
          <text x={x0 - 24} y={y + 74} fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.paper}>{items[0]}</text>
          <text x={x1} y={y + 74} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={40} fill={p.accent} opacity={ramp(t, 3.1, 0.2)}>{items[1]}</text>
          <text x={x0 - 24} y={y - 52} fontFamily={INTER} fontWeight={500} fontSize={44} fill={p.paper} opacity={ramp(t, 3.2, 0.3)}>{sub}</text>
        </g>; })()}
      </SwissPress>
      {/* printed, not rendered: a fixed paper tooth and a faint fibre over the flat inks */}
      <Grain id={`sg-paper-${PAPER_SEED}`} seed={PAPER_SEED} op={0.22} freq={0.75} />
      <Grain id="sg-fibre" seed={3} op={0.08} freq={0.06} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Word Flash
export const WORD_FLASH: Look = { id: 'word-flash', title: 'Word Flash', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#0a0a0c', ground2: '#f2efe8', ink: '#f2efe8', paper: '#0a0a0c', accent: '#d4162b', dim: '#8d8a84' }, feel: { ease: 'stepped', maxSpeed: 0.4 } };

const WordCuts: React.FC<SceneProps> = ({ palette, at = 0, items = ['YOUR', 'PHONE', 'KNOWS', 'WHERE', 'YOU', 'ARE.'], values = [0.42] }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette);
  const beat = values[0] ?? 0.42, i = Math.min(items.length - 1, Math.floor(Math.max(0, t) / beat));
  const inv = i % 2 === 1, last = i === items.length - 1;
  const u = (Math.max(0, t) % beat) / beat;
  const w = items[i];
  const size = Math.min(560, 1700 / Math.max(2, w.length) * 1.6);
  return (
    <Stage bg={last ? p.accent : inv ? p.ground2 : p.ground}>
      <text x={W / 2} y={H / 2} textAnchor="middle" dominantBaseline="central" fontFamily={GROT} fontWeight={700} fontSize={size * (last ? 1 + 0.04 * easeOut(t - i * beat) : 1.04 - 0.04 * u)}
        letterSpacing={-size * 0.04} fill={last ? p.paper : inv ? p.paper : p.ink}>{w}</text>
    </Stage>
  );
};

const WordStack: React.FC<SceneProps> = ({ palette, at = 0, items = ['FOUR', 'CLOCKS.', 'ONE', 'ANSWER.'] }) => {
  const t = useT(at), p = usePalette(WORD_FLASH, palette);
  const rowH = H / items.length;
  return (
    <Stage bg={p.ground}>
      {items.map((w, i) => {
        const on = ramp(t, 0.15 + i * 0.4, 0.12, easeOut);
        const hot = i === items.length - 1;
        return (
          <g key={i} opacity={on}>
            {hot && <rect x={0} y={i * rowH} width={W * on} height={rowH} fill={p.accent} />}
            <text x={40} y={(i + 0.5) * rowH} dominantBaseline="central" fontFamily={GROT} fontWeight={700} fontSize={rowH * 0.86}
              textLength={W - 80} lengthAdjust="spacingAndGlyphs" fill={hot ? p.paper : p.ink}>{w}</text>
          </g>
        );
      })}
    </Stage>
  );
};

// ------------------------------------------------------------------ Silhouette Beat
export const SILHOUETTE_BEAT: Look = { id: 'silhouette-beat', title: 'Silhouette Beat', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#ffb347', ground2: '#fc4d2b', ink: '#090307', paper: '#fff6dc', accent: '#fff6dc', dim: '#380a52' }, feel: { ease: 'overshoot', maxSpeed: 0.2 } };

const Walker: React.FC<{ x: number; y: number; s: number; phase: number; fill: string }> = ({ x, y, s, phase, fill }) => {
  const a = Math.sin(phase) * 28, b = -a;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill} stroke={fill} strokeLinecap="round">
      <circle cx={0} cy={-210} r={34} />
      <path d="M -36 -170 L 36 -170 L 30 -60 L -30 -60 Z" />
      <line x1={-14} y1={-64} x2={-14 + Math.sin((a * Math.PI) / 180) * 120} y2={40} strokeWidth={26} />
      <line x1={14} y1={-64} x2={14 + Math.sin((b * Math.PI) / 180) * 120} y2={40} strokeWidth={26} />
      <line x1={-30} y1={-160} x2={-30 + Math.sin((b * Math.PI) / 180) * 90} y2={-70} strokeWidth={20} />
      <line x1={30} y1={-160} x2={30 + Math.sin((a * Math.PI) / 180) * 90} y2={-70} strokeWidth={20} />
    </g>
  );
};

const SilhouetteWalk: React.FC<SceneProps> = ({ palette, at = 0, title = 'EVERY STEP IS A SIGNAL', values = [0.5] }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette);
  const beat = values[0] ?? 0.5, st = stepped(Math.max(0, t), 1 / beat);
  const bands = [p.ground, p.ground2, p.accent];
  return (
    <Stage bg={p.ground}>
      {bands.map((c, i) => <rect key={i} x={0} y={H * (0.5 + i * 0.17)} width={W} height={H * 0.17 + 2} fill={c} />)}
      <circle cx={W * 0.78} cy={H * 0.32} r={170} fill={p.paper} opacity={0.9} />
      {[0, 1, 2].map((k) => <Walker key={k} x={((st * 160 + k * 640) % (W + 400)) - 200} y={H * 0.67 + k * 0} s={1.4 - k * 0.15} phase={st * Math.PI + k} fill={p.ink} />)}
      {(() => { const sp = isIndic(title) ? 0 : 6, ft = fitTitle(title, 96, W - 160, { family: GROT, weight: 700, spacing: sp }, 0.75), n = Math.round(title.length * clamp(st / 2.5)); let from = 0;
        return ft.lines.map((l, i) => { const s = l.slice(0, Math.max(0, n - from)); from += l.length + 1; return <text key={i} x={80} y={H * 0.2 + i * ft.size * 1.1} fontFamily={GROT} fontWeight={700} fontSize={ft.size} letterSpacing={sp} fill={p.ink}>{s}</text>; }); })()}
    </Stage>
  );
};

const SilhouetteCount: React.FC<SceneProps> = ({ palette, at = 0, values = [4, 0.45], title = 'SATELLITES NEEDED' }) => {
  const t = useT(at), p = usePalette(SILHOUETTE_BEAT, palette);
  const n = values[0] ?? 4, beat = values[1] ?? 0.45, shown = Math.min(n, Math.floor(Math.max(0, t - 0.3) / beat) + 1);
  return (
    <Stage bg={p.ground2}>
      <rect x={0} y={H * 0.72} width={W} height={H * 0.28} fill={p.ink} />
      {Array.from({ length: n }, (_, i) => {
        const on = i < shown ? ramp(t, 0.3 + i * beat, 0.18, back) : 0;
        const gap = Math.min(460, 1700 / n), x = W / 2 + (i - (n - 1) / 2) * gap, sc = (gap / 380) * on;
        return <g key={i} transform={`translate(${x} ${H * 0.42}) scale(${sc})`} fill={p.ink}>
          <rect x={-40} y={-40} width={80} height={80} /><rect x={-170} y={-22} width={110} height={44} /><rect x={60} y={-22} width={110} height={44} /><rect x={-6} y={40} width={12} height={50} />
        </g>;
      })}
      <text x={W / 2} y={H * 0.86} textAnchor="middle" dominantBaseline="central" fontFamily={GROT} fontWeight={700} fontSize={110} fill={p.ground}>{shown}</text>
      <text x={W / 2} y={H * 0.16} textAnchor="middle" fontFamily={GROT} fontWeight={700} fontSize={64} letterSpacing={solid(title, 10)} fill={p.ink} opacity={ramp(t, 0.1, 0.3)}>{title}</text>
    </Stage>
  );
};

// ------------------------------------------------------------------ Print Scroll
export const PRINT_SCROLL: Look = { id: 'print-scroll', title: 'Etched Journey', fonts: { display: SERIF, text: INTER, mono: MONO },
  palette: { ground: '#efe6d2', ground2: '#e2d6bb', ink: '#16171b', paper: '#ede5cd', accent: '#c4332b', dim: '#8a7f6a' }, feel: { ease: 'in-out', maxSpeed: 0.12 } };

const PaperScroll: React.FC<SceneProps> = ({ palette, at = 0, items = ['A clock in orbit', 'A signal at light speed', 'A delay you can measure', 'A position, to metres'] }) => {
  const t = useT(at), p = usePalette(PRINT_SCROLL, palette);
  const gap = 1900, span = gap * (items.length - 1);
  const x = lerp(0, span, inOut(clamp((t - 0.2) / (items.length * 1.4))));
  return (
    <Stage bg={p.ground}>
      <defs><pattern id="ps-dot" width={10} height={10} patternUnits="userSpaceOnUse"><circle cx={5} cy={5} r={2.4} fill={p.ink} /></pattern></defs>
      <Cam cx={W / 2 + x} cy={H / 2} zoom={1}>
        <rect x={-200} y={70} width={span + W + 400} height={H - 140} fill={p.paper} />
        <line x1={-200} x2={span + W + 200} y1={H - 150} y2={H - 150} stroke={p.ink} strokeWidth={3} />
        <line x1={-200} x2={span + W + 200} y1={150} y2={150} stroke={p.ink} strokeWidth={3} />
        {items.map((it, i) => {
          const cx = W / 2 + i * gap;
          return (
            <g key={i}>
              <circle cx={cx - 420} cy={H / 2} r={300} fill="url(#ps-dot)" opacity={0.5} />
              <circle cx={cx - 420} cy={H / 2} r={300} fill="none" stroke={p.ink} strokeWidth={5} />
              <path d={`M ${cx - 620} ${H / 2 + 40} Q ${cx - 420} ${H / 2 - 260} ${cx - 220} ${H / 2 + 40}`} stroke={p.accent} strokeWidth={14} fill="none" />
              <text x={cx} y={H / 2 - 110} fontFamily={MONO} fontSize={40} fill={p.accent}>{`0${i + 1}`}</text>
              <text x={cx} y={H / 2 + 10} fontFamily={SERIF} fontSize={120} fill={p.ink}>{it.split(' ').slice(0, 2).join(' ')}</text>
              <text x={cx} y={H / 2 + 140} fontFamily={SERIF} fontSize={120} fill={p.ink}>{it.split(' ').slice(2).join(' ')}</text>
              {i < items.length - 1 && <line x1={cx + 700} x2={cx + 1150} y1={H / 2} y2={H / 2} stroke={p.ink} strokeWidth={5} strokeDasharray="4 18" strokeLinecap="round" />}
            </g>
          );
        })}
      </Cam>
      <Grain id="ps-g" seed={3} op={0.1} freq={0.6} />
    </Stage>
  );
};

const PressReveal: React.FC<SceneProps> = ({ palette, at = 0, title = 'Time is the measurement', sub = 'Position is the answer' }) => {
  const t = useT(at), p = usePalette(PRINT_SCROLL, palette);
  const words = title.split(' ');
  const done = 0.3 + words.length * 0.35;
  const ft = fitTitle(title, 150, W - 240, { family: SERIF }), fs = fitTitle(sub, 72, W - 240, { family: SERIF, italic: true });
  const lineOf = ft.lines.map((l) => l.split(' ').length), y0 = H * 0.47 - (ft.lines.length - 1) * ft.size * 1.05;
  return (
    <Stage bg={p.paper}>
      <defs><filter id="pr-ink"><feTurbulence type="fractalNoise" baseFrequency={0.04} numOctaves={2} seed={7} /><feDisplacementMap in="SourceGraphic" scale={6} /></filter></defs>
      {ft.lines.map((_, li) => { const first = lineOf.slice(0, li).reduce((a, b) => a + b, 0);
        return <text key={li} x={W / 2} y={y0 + li * ft.size * 1.05} textAnchor="middle" fontFamily={SERIF} fontSize={ft.size} fill={p.ink} filter="url(#pr-ink)">
          {words.slice(first, first + lineOf[li]).map((w, j) => { const i = first + j; return <tspan key={i} opacity={ramp(t, 0.3 + i * 0.35, 0.12)}>{w}{j < lineOf[li] - 1 ? ' ' : ''}</tspan>; })}
        </text>; })}
      <rect x={W / 2 - 300} y={H * 0.56} width={600 * ramp(t, done, 0.4)} height={10} fill={p.accent} />
      <text x={W / 2} y={H * 0.68} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={fs.size} fill={p.dim} opacity={ramp(t, done + 0.4, 0.5)}>{fs.lines.join(' ')}</text>
      <Grain id="pr-g" seed={5} op={0.14} freq={0.7} />
    </Stage>
  );
};

// ------------------------------------------------------------------ Neon Sign
export const NEON_SIGN: Look = { id: 'neon-sign', title: 'Neon Sign', fonts: { display: GROT, text: INTER, mono: MONO },
  palette: { ground: '#0b0a12', ground2: '#17141f', ink: '#ff3fa4', paper: '#3ff0ff', accent: '#ffd23f', dim: '#3a3348' }, feel: { ease: 'stepped', maxSpeed: 0.3 } };

/** Neon flicker: mostly on, a few dropouts in the first second after it lights. */
const flick = (t: number, at: number, seed: number) => {
  const u = t - at; if (u < 0) return 0; if (u > 1.1) return 1;
  return rnd(Math.floor(u * 24) + seed) > 0.35 + 0.4 * (1 - u) ? 1 : 0.15;
};
const Glow: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <defs><filter id={id} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={10} result="b1" /><feGaussianBlur stdDeviation={28} result="b2" /><feFlood floodColor={color} /><feComposite in2="b2" operator="in" result="c" /><feMerge><feMergeNode in="c" /><feMergeNode in="b1" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
);

const NeonTitle: React.FC<SceneProps> = ({ palette, at = 0, title = 'OPEN ALL NIGHT', sub = 'the servers never sleep' }) => {
  const t = useT(at), p = usePalette(NEON_SIGN, palette);
  const a = flick(t, 0.3, 1), b = flick(t, 1.1, 9);
  const nls = isIndic(title) ? 0 : 14, ft = fitTitle(title, 170, W - 240, { family: GROT, weight: 500, spacing: nls }), fs = fitTitle(sub, 72, W - 240, { family: GROT, weight: 500 });
  return (
    <Stage bg={p.ground}>
      <Glow id="ns-a" color={p.ink} /><Glow id="ns-b" color={p.paper} />
      <defs><pattern id="ns-brick" width={120} height={60} patternUnits="userSpaceOnUse"><rect width={120} height={60} fill={p.ground} /><path d="M 0 0 H 120 M 0 30 H 120 M 60 0 V 30 M 0 30 V 60" stroke={p.ground2} strokeWidth={4} /></pattern></defs>
      <rect width={W} height={H} fill="url(#ns-brick)" />
      <ellipse cx={W / 2} cy={H * 0.45} rx={900 * a} ry={300} fill={p.ink} opacity={0.08 * a} />
      {ft.lines.map((l, i) => <text key={i} x={W / 2} y={H * 0.47 + (i - (ft.lines.length - 1)) * ft.size * 1.05} textAnchor="middle" fontFamily={GROT} fontWeight={500} fontSize={ft.size} letterSpacing={nls} fill="none" stroke={a > 0.5 ? '#ffd0ea' : p.dim} strokeWidth={7} filter={a > 0.5 ? 'url(#ns-a)' : undefined}>{l}</text>)}
      <text x={W / 2} y={H * 0.66} textAnchor="middle" fontFamily={GROT} fontWeight={500} fontSize={fs.size} fill="none" stroke={b > 0.5 ? '#d6fdff' : p.dim} strokeWidth={4} filter={b > 0.5 ? 'url(#ns-b)' : undefined}>{fs.lines.join(' ')}</text>
    </Stage>
  );
};

const NeonWires: React.FC<SceneProps> = ({ palette, at = 0, items = ['PHONE', 'TOWER', 'CLOUD'] }) => {
  const t = useT(at), p = usePalette(NEON_SIGN, palette);
  const xs = items.map((_, i) => W * (0.2 + (0.6 * i) / Math.max(1, items.length - 1)));
  const cols = [p.paper, p.ink, p.accent];
  return (
    <Stage bg={p.ground}>
      <Glow id="nw-0" color={cols[0]} /><Glow id="nw-1" color={cols[1]} /><Glow id="nw-2" color={cols[2]} />
      {/* a slow push in while the signs strike and the wires run */}
      <Cam zoom={lerp(1, 1.08, ramp(t, 0, 4.5, inOut))} cx={W / 2 + 10 * Math.sin(t * 0.8)} cy={H / 2 + 30}>
      {xs.slice(0, -1).map((x, i) => {
        // each wire is a glowing tube that sags between its signs (a curve, so the glow filter has a box to draw in;
        // a flat line has none and drew nothing); it runs out from the left sign, then a spark travels along it
        const u = ramp(t, 0.8 + i * 0.7, 0.6, inOut), a = x + 140, b = xs[i + 1] - 140, sag = 46;
        const q = (v: number) => { const mx = (a + b) / 2, my = H / 2 + sag * 2; return [(1 - v) ** 2 * a + 2 * (1 - v) * v * mx + v * v * b, (1 - v) ** 2 * (H / 2) + 2 * (1 - v) * v * my + v * v * (H / 2)]; };
        const d = Array.from({ length: 25 }, (_, k) => { const [px, py] = q((k / 24) * u); return `${k ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`; }).join(' ');
        const pulse = (t * 0.8 + i * 0.3) % 1, [sx, sy] = q(pulse);
        return <g key={i}><path d={d} fill="none" stroke="#fff6d6" strokeWidth={7} strokeLinecap="round" filter="url(#nw-2)" opacity={0.9 + 0.1 * Math.sin(t * 40 + i)} />
          {u >= 1 && <circle cx={sx} cy={sy} r={13} fill="#fff" filter="url(#nw-2)" />}</g>;
      })}
      {items.map((it, i) => {
        const on = flick(t, 0.1 + i * 0.5, i * 5);
        return <g key={i} filter={on > 0.5 ? `url(#nw-${i % 3})` : undefined} stroke={on > 0.5 ? '#ffffff' : p.dim} strokeWidth={6} fill="none">
          <rect x={xs[i] - 130} y={H / 2 - 130} width={260} height={260} rx={40} />
          {/* a tube glyph inside each sign: a handset, a mast with waves, a cloud (the default chain); other items keep the frame */}
          {['PHONE', 'TOWER', 'CLOUD'].includes(it.toUpperCase()) && <g transform={`translate(${xs[i]} ${H / 2})`} strokeLinecap="round" strokeLinejoin="round">
            {it.toUpperCase() === 'PHONE' && <><rect x={-42} y={-74} width={84} height={148} rx={16} /><path d="M -14 52 L 14 52" /></>}
            {it.toUpperCase() === 'TOWER' && <><path d="M -36 74 L 0 -40 L 36 74 M -22 30 L 22 30" /><path d="M -40 -62 Q -56 -40 -40 -18 M 40 -62 Q 56 -40 40 -18 M -64 -78 Q -88 -40 -64 -2 M 64 -78 Q 88 -40 64 -2" /></>}
            {it.toUpperCase() === 'CLOUD' && <path d="M -70 34 Q -92 34 -92 10 Q -92 -16 -64 -16 Q -58 -56 -16 -56 Q 22 -56 32 -24 Q 76 -28 80 8 Q 82 34 56 34 Z" />}
          </g>}
          <text x={xs[i]} y={H / 2 + 230} textAnchor="middle" fontFamily={GROT} fontSize={56} strokeWidth={3} letterSpacing={8}>{it}</text>
        </g>;
      })}
      </Cam>
    </Stage>
  );
};

/** the-exception: black modules snap onto the grid one per eighth note; one module in the signal red drifts in
 *  linearly, pauses halfway, and settles just off the grid beside the cell left for it; the corner readout turns from
 *  ON GRID to OFF GRID. The one thing that breaks the rule is the point. */
const TheException: React.FC<SceneProps> = ({ palette, at = 0, title = 'One of these does not follow the rule', sub = 'the outlier', values = [23] }) => {
  const t = useT(at), p = usePalette(SWISS_GRID, palette);
  const cols = 12, gw = W / cols, m = gw, bs = gw * 0.72, gx0 = gw * 5.5 + (m - bs) / 2, gy0 = 260, R = 4, C = 6;
  const n = Math.max(8, Math.min(23, Math.round(values[0] ?? 23))), hole = 15; // the cell left for the exception
  const cells = Array.from({ length: R * C }, (_, i) => i).filter((i) => i !== hole).slice(0, n);
  const at8 = (k: number) => 0.3 + k * 0.075; // one per sixteenth at 200 bpm: the field sets in under two seconds
  const hx = gx0 + (hole % C) * m, hy = gy0 + Math.floor(hole / C) * m;
  // the drift: linear in from beyond the right edge, a held pause at half way, then on to just off the cell
  const ex = hx + bs * 0.17, ey = hy - bs * 0.15, sx = W + 40, sy = ey - 180;
  const a = ramp(t, 2.2, 0.7), b = ramp(t, 3.3, 0.7), u = a * 0.5 + b * 0.5, rx = lerp(sx, ex, u), ry = lerp(sy, ey, u), rot = lerp(-18, 7, u);
  const off = ramp(t, 4.0, 0.15), tf = fitTitle(title, 84, gw * 4.2, { family: GROT, weight: 700, spacing: -2 }, 0.6);
  return (
    <Stage bg={p.ground}>
      <SwissPress id="sg-press-theexception" paper={p.ground} over="multiply">
      {Array.from({ length: cols + 1 }, (_, i) => <line key={i} x1={i * gw} x2={i * gw} y1={0} y2={H * ramp(t, i * 0.02, 0.4)} stroke={p.ground2} strokeWidth={2} />)}
      {Array.from({ length: R + 1 }, (_, i) => <line key={`r${i}`} x1={gx0 - 20} x2={W - 20} y1={gy0 + i * m - (m - bs) / 2} y2={gy0 + i * m - (m - bs) / 2} stroke={p.ground2} strokeWidth={2} opacity={ramp(t, 0.2, 0.3)} />)}
      {/* the title in the left four columns, a rule above it, set like the other scenes */}
      <line x1={gw * 0.5} x2={gw * 0.5 + gw * 3.8 * ramp(t, 0.2, 0.5)} y1={gy0 - 30} y2={gy0 - 30} stroke={p.ink} strokeWidth={10} />
      {tf.lines.map((l, i) => <text key={i} x={gw * 0.5} y={gy0 + 40 + tf.size + i * tf.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={tf.size} letterSpacing={-2} fill={p.ink} opacity={ramp(t, 0.4 + i * 0.12, 0.25)}>{l}</text>)}
      {cells.map((c, k) => { const on = t >= at8(k), x = gx0 + (c % C) * m, y = gy0 + Math.floor(c / C) * m, s = on ? 1 + 0.06 * (1 - clamp((t - at8(k)) / 0.12)) : 0;
        return on && <rect key={c} x={x + bs * (1 - s) / 2} y={y + bs * (1 - s) / 2} width={bs * s} height={bs * s} fill={p.ink} />; })}
      {/* the empty cell, marked by crop corners and a tint of the red: the place the rule says it should go */}
      <rect x={hx} y={hy} width={bs} height={bs} fill={tintOf(p.accent, p.ground, 0.22)} opacity={ramp(t, 2.0, 0.3)} />
      <g stroke={p.dim} strokeWidth={3} fill="none" opacity={ramp(t, 2.0, 0.3)}>
        {[[0, 0, 1, 1], [bs, 0, -1, 1], [0, bs, 1, -1], [bs, bs, -1, -1]].map(([x, y, dx, dy], i) => <path key={i} d={`M ${hx + x} ${hy + y + dy * 24} L ${hx + x} ${hy + y} L ${hx + x + dx * 24} ${hy + y}`} />)}
      </g>
      {t >= 2.2 && <rect x={rx} y={ry} width={bs} height={bs} fill={p.accent} transform={`rotate(${rot} ${rx + bs / 2} ${ry + bs / 2})`} />}
      {/* the corner readout: on grid until the red lands, then off grid */}
      <g fontFamily={MONO} fontWeight={700} fontSize={40} opacity={ramp(t, 0.6, 0.3)}>
        <text x={gw * 0.5} y={H - 90} fill={off > 0.5 ? p.accent : p.ink}>{off > 0.5 ? 'OFF GRID  1' : `ON GRID  ${cells.filter((_, k) => t >= at8(k)).length}`}</text>
        <rect x={gw * 0.5} y={H - 150} width={gw * 3.2} height={6} fill={off > 0.5 ? p.accent : p.ink} />
      </g>
      {sub && (() => { const f = fitTitle(sub, 44, gw * 3.6, { family: INTER, weight: 500 }, 0.8);
        return f.lines.map((l, i) => <text key={i} x={W - gw * 0.5} y={H - 70 - (f.lines.length - 1 - i) * f.size * 1.2} textAnchor="end" fontFamily={INTER} fontWeight={500} fontSize={f.size} fill={p.accent} opacity={ramp(t, 4.2, 0.3)}>{l}</text>); })()}
      </SwissPress>
      <Grain id={`sg-paper-${PAPER_SEED}`} seed={PAPER_SEED} op={0.22} freq={0.75} />
      <Grain id="sg-fibre" seed={3} op={0.08} freq={0.06} />
    </Stage>
  );
};

/** knife-delete: a list set on the grid; the row being removed is held, an 8 px knife line in the signal red crosses
 *  it in 0.25 s, it collapses to its midline, and the rows below close the gap nearest first. Counts down in the corner. */
const KnifeDelete: React.FC<SceneProps> = ({ palette, at = 0, title = 'What we cut', sub = 'one step fewer', items = ['Sign up', 'Confirm email', 'Choose a plan', 'Add a card', 'Start'], values = [1] }) => {
  const t = useT(at), p = usePalette(SWISS_GRID, palette);
  const cols = 12, gw = W / cols, rows = items.slice(0, 6), n = rows.length, cut = Math.max(0, Math.min(n - 1, Math.round(values[0] ?? 1)));
  const rh = Math.min(160, 720 / Math.max(1, n)), y0 = 220, x0 = gw * 5, x1 = W - gw * 0.5;
  const knife = ramp(t, 1.5, 0.25), squash = 1 - ramp(t, 1.75, 0.5, inOut), gone = t >= 2.25;
  const lf = { family: GROT, weight: 700, spacing: -1 }, ls = Math.min(...rows.map((r) => fitTitle(r, 84, x1 - x0 - gw * 1.2, lf, 0.6).size));
  const tf = fitTitle(title, 96, gw * 4.2, { family: GROT, weight: 700, spacing: -2 }, 0.6);
  const left = gone ? n - 1 : n;
  return (
    <Stage bg={p.ground}>
      <SwissPress id="sg-press-knifedelete" paper={p.ground} over="multiply">
      {Array.from({ length: cols + 1 }, (_, i) => <line key={i} x1={i * gw} x2={i * gw} y1={0} y2={H * ramp(t, i * 0.02, 0.4)} stroke={p.ground2} strokeWidth={2} />)}
      <line x1={gw * 0.5} x2={gw * 0.5 + gw * 3.8 * ramp(t, 0.2, 0.5)} y1={y0 - 30} y2={y0 - 30} stroke={p.ink} strokeWidth={10} />
      {tf.lines.map((l, i) => <text key={i} x={gw * 0.5} y={y0 + 40 + tf.size + i * tf.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={tf.size} letterSpacing={-2} fill={p.ink} opacity={ramp(t, 0.3 + i * 0.12, 0.25)}>{l}</text>)}
      <line x1={x0} x2={x0 + (x1 - x0) * ramp(t, 0.2, 0.5)} y1={y0} y2={y0} stroke={p.ink} strokeWidth={6} />
      {rows.map((r, i) => {
        // rows below the cut close the gap, nearest first; the cut row itself collapses to its midline
        const close = i > cut ? ramp(t, 2.25 + (i - cut - 1) * 0.15, 0.5, inOut) : 0, y = y0 + i * rh - close * rh, on = ramp(t, 0.4 + i * 0.1, 0.25);
        const isCut = i === cut, sy = isCut ? squash : 1, mid = y + rh / 2;
        if (isCut && sy <= 0.001) return null;
        return <g key={i} opacity={on} transform={`translate(0 ${mid}) scale(1 ${sy}) translate(0 ${-mid})`}>
          {isCut && t >= 0.9 && <rect x={x0} y={y + 6} width={(x1 - x0) * ramp(t, 0.9, 0.35, inOut)} height={rh - 12} fill={tintOf(p.accent, p.ground, 0.2)} />}
          <text x={x0 + 12} y={y + rh / 2 + 14} fontFamily={MONO} fontWeight={700} fontSize={40} fill={isCut ? p.accent : p.dim}>{String(i + 1).padStart(2, '0')}</text>
          <text x={x0 + gw * 1.1} y={y + rh / 2 + ls * 0.36} fontFamily={GROT} fontWeight={700} fontSize={ls} letterSpacing={-1} fill={p.ink}>{r}</text>
          <line x1={x0} x2={x1} y1={y + rh} y2={y + rh} stroke={p.ink} strokeWidth={2} />
        </g>; })}
      {/* the knife: an 8 px line in the signal red, across the held row at its midline, left to right in a quarter second */}
      {t >= 1.5 && squash > 0 && (() => { const mid = y0 + cut * rh + rh / 2; return <rect x={x0 - 30} y={mid - 4} width={(x1 - x0 + 60) * knife} height={8} fill={p.accent} />; })()}
      <g fontFamily={MONO} fontWeight={700} fontSize={40} opacity={ramp(t, 0.6, 0.3)}>
        <text x={gw * 0.5} y={H - 90} fill={gone ? p.accent : p.ink}>{`${left} OF ${n}`}</text>
        <rect x={gw * 0.5} y={H - 150} width={gw * 3.2} height={6} fill={gone ? p.accent : p.ink} />
      </g>
      {sub && (() => { const f = fitTitle(sub, 44, gw * 5.5, { family: INTER, weight: 500 }, 0.8);
        return f.lines.map((l, i) => <text key={i} x={W - gw * 0.5} y={H - 70 - (f.lines.length - 1 - i) * f.size * 1.2} textAnchor="end" fontFamily={INTER} fontWeight={500} fontSize={f.size} fill={p.accent} opacity={ramp(t, 3.6, 0.3)}>{l}</text>); })()}
      </SwissPress>
      <Grain id={`sg-paper-${PAPER_SEED}`} seed={PAPER_SEED} op={0.22} freq={0.75} />
      <Grain id="sg-fibre" seed={3} op={0.08} freq={0.06} />
    </Stage>
  );
};

/** programme: rules land on the left page one per bar; the poster on the right obeys each as it lands (one red shape,
 *  everything snaps to the grid, sizes in thirds); then the camera pulls back and the same rules have made a wall of nine
 *  posters, all different, all plainly one system. */
const Programme: React.FC<SceneProps> = ({ palette, at = 0, title = 'Three rules', sub = 'nine posters, one system', items = ['One shape in red', 'Everything on the grid', 'Sizes in thirds'] }) => {
  const t = useT(at), p = usePalette(SWISS_GRID, palette);
  const cols = 12, gw = W / cols, rules = items.slice(0, 3), r = (k: number) => ramp(t, 0.6 + k * 0.9, 0.35, inOut);
  const red = r(0), snap = r(1), thirds = r(2), pull = ramp(t, 3.6, 1.2, inOut), TS = 600, cx = gw * 8.5, cy = 560;
  const tf = fitTitle(title, 96, gw * 4.2, { family: GROT, weight: 700, spacing: -2 }, 0.6);
  const rf = { family: GROT, weight: 700 }, rs = Math.min(...rules.map((l) => fitTitle(l, 60, gw * 3.6, rf, 0.6).size));
  // one poster: a square, a circle and a bar on a 3x3 module grid. Seed k picks the layout; the rules bring it to order:
  // free sizes and loose placement first, then on the grid, then sizes in thirds (the square two modules, the bar the
  // full measure), laid out so no two shapes ever share a module
  const Poster: React.FC<{ k: number; mark?: number }> = ({ k, mark = 0 }) => { const M = TS / 3, pad = 30, q = M * 0.08;
    const bx = Math.floor(rnd(k * 7 + 1) * 2), by = Math.floor(rnd(k * 7 + 2) * 2), cc = bx === 0 ? 2 : 0, cr = by + Math.floor(rnd(k * 7 + 3) * 2), br = by === 0 ? 2 : 0;
    const j8 = (n: number) => lerp((rnd(k * 31 + n) - 0.5) * 110, 0, snap);
    const sq = lerp(M * (0.55 + rnd(k * 5) * 0.3), 2 * M - 2 * q, thirds), ci = lerp(M * (0.4 + rnd(k * 5 + 1) * 0.4), M - 2 * q, thirds);
    const bw = lerp(M * (0.9 + rnd(k * 5 + 2) * 0.5), 3 * M - 2 * q, thirds), bh = lerp(M * 0.22, M * 0.34, thirds);
    const shapes = [
      { x: bx * M + q + j8(1), y: by * M + q + j8(2), w: sq, h: sq },
      { x: cc * M + q + j8(3), y: cr * M + q + j8(4), w: ci, h: ci },
      { x: q + lerp(M * 0.4, 0, thirds) + j8(5), y: br * M + (M - bh) / 2 + j8(6), w: bw, h: bh },
    ];
    const hot = k % 3;
    return <g>
      <rect x={-pad} y={-pad} width={TS + pad * 2} height={TS + pad * 2} fill={p.paper} />
      {/* the poster we watched being made keeps a tint of the red behind it in the wall, so the eye finds it among the nine */}
      {mark > 0 && <rect x={-pad} y={-pad} width={TS + pad * 2} height={TS + pad * 2} fill={tintOf(p.accent, p.paper, 0.2)} opacity={mark} />}
      {snap > 0 && Array.from({ length: 4 }, (_, i) => <g key={i} stroke={p.ground2} strokeWidth={2} opacity={snap}><line x1={i * M} x2={i * M} y1={0} y2={TS} /><line y1={i * M} y2={i * M} x1={0} x2={TS} /></g>)}
      {shapes.map((sh, j) => { const fill = j === hot && red > 0.5 ? p.accent : p.ink;
        return j === 1 ? <circle key={j} cx={sh.x + sh.w / 2} cy={sh.y + sh.h / 2} r={sh.w / 2} fill={fill} />
          : <rect key={j} x={sh.x} y={sh.y} width={sh.w} height={sh.h} fill={fill} />; })}
    </g>; };
  const sc = lerp(1, 0.4, pull), gap = 90;
  return (
    <Stage bg={p.ground}>
      <SwissPress id="sg-press-programme" paper={p.ground} over="multiply">
      {Array.from({ length: cols + 1 }, (_, i) => <line key={i} x1={i * gw} x2={i * gw} y1={0} y2={H * ramp(t, i * 0.02, 0.4)} stroke={p.ground2} strokeWidth={2} />)}
      {/* the wall: the centre poster is the one we watched; the other eight fade in as the camera pulls back */}
      <g transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-TS / 2} ${-TS / 2})`}>
        {Array.from({ length: 9 }, (_, i) => i).map((i) => { const gx = (i % 3) - 1, gy = Math.floor(i / 3) - 1, centre = i === 4;
          return <g key={i} opacity={centre ? ramp(t, 0.1, 0.4) : pull} transform={`translate(${gx * (TS + gap)} ${gy * (TS + gap)})`}><Poster k={centre ? 4 : i + 10} mark={centre ? pull : 0} /></g>; })}
      </g>
      <rect x={0} y={0} width={gw * 4.75} height={H} fill={p.ground} />
      <line x1={gw * 0.5} x2={gw * 0.5 + gw * 3.8 * ramp(t, 0.2, 0.5)} y1={190} y2={190} stroke={p.ink} strokeWidth={10} />
      {tf.lines.map((l, i) => <text key={i} x={gw * 0.5} y={230 + tf.size + i * tf.size * 1.05} fontFamily={GROT} fontWeight={700} fontSize={tf.size} letterSpacing={-2} fill={p.ink} opacity={ramp(t, 0.3, 0.25)}>{l}</text>)}
      {rules.map((l, k) => { const y = 230 + tf.size * (tf.lines.length + 0.2) * 1.05 + 70 + k * (rs * 1.9);
        return <g key={k} opacity={ramp(t, 0.6 + k * 0.9, 0.12)} transform={`translate(${lerp(-30, 0, ramp(t, 0.6 + k * 0.9, 0.25))} 0)`}>
          <text x={gw * 0.5} y={y} fontFamily={MONO} fontWeight={700} fontSize={40} fill={k === 0 ? p.accent : p.dim}>{String(k + 1).padStart(2, '0')}</text>
          <text x={gw * 0.5 + 100} y={y} fontFamily={GROT} fontWeight={700} fontSize={rs} fill={p.ink}>{l}</text>
          <line x1={gw * 0.5} x2={gw * 4.3} y1={y + rs * 0.6} y2={y + rs * 0.6} stroke={p.ink} strokeWidth={2} />
        </g>; })}
      {sub && (() => { const f = fitTitle(sub, 44, gw * 4, { family: INTER, weight: 500 }, 0.8);
        return f.lines.map((l, i) => <text key={i} x={gw * 0.5} y={H - 80 - (f.lines.length - 1 - i) * f.size * 1.2} fontFamily={INTER} fontWeight={500} fontSize={f.size} fill={p.accent} opacity={ramp(t, 4.6, 0.3)}>{l}</text>); })()}
      </SwissPress>
      <Grain id={`sg-paper-${PAPER_SEED}`} seed={PAPER_SEED} op={0.22} freq={0.75} />
      <Grain id="sg-fibre" seed={3} op={0.08} freq={0.06} />
    </Stage>
  );
};

export const TITLE_LOOKS = [SECRET_AGENT, SWISS_GRID, WORD_FLASH, SILHOUETTE_BEAT, PRINT_SCROLL, NEON_SIGN];
export const TITLE_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'secret-agent/iris-title': IrisTitle,
  'secret-agent/dossier': Dossier,
  'swiss-grid/grid-chapter': GridChapter,
  'swiss-grid/big-number': BigNumber,
  'swiss-grid/the-exception': TheException,
  'swiss-grid/knife-delete': KnifeDelete,
  'swiss-grid/programme': Programme,
  'word-flash/word-cuts': WordCuts,
  'word-flash/word-stack': WordStack,
  'silhouette-beat/silhouette-walk': SilhouetteWalk,
  'silhouette-beat/silhouette-count': SilhouetteCount,
  'print-scroll/paper-scroll': PaperScroll,
  'print-scroll/press-reveal': PressReveal,
  'neon-sign/neon-title': NeonTitle,
  'neon-sign/neon-wires': NeonWires,
};
