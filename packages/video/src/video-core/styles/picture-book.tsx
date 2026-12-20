// Picture Book: a children's storybook that moves. Soft watercolour washes with wet, darker rims and wax-crayon lines
// that skip on the tooth of a cotton paper, rounded friendly characters with big eyes, warm daylight colours, and a
// page that turns between scenes. Words are set like a picture book: big, round, one short sentence a page, readable
// by a five-year-old; the one accent (a tomato red) marks only the word or number the child learns on this page.
// Motion is slow and bouncy: characters bob as they walk, things pop in with a soft squash, nothing is ever fast.
//   page-turn       a book's page turns over to a double spread: the title pops in word by word, the girl walks on
//   walk-together   the girl and her baby elephant walk while the land scrolls by in four parallax layers
//   wonder          at dusk the girl looks up as a huge moon rises over the hills and the stars pop out
//   count-together  the girl counts on her fingers as mangoes pop in, a red numeral under each, the total held
// Pictures (`images`, cut-outs with transparency, painted in crayon and watercolour), in this order:
//   [0] the girl walking right, [1] the girl looking up with her hands raised, [2] the girl sitting cross-legged
//   counting on her fingers, [3] a baby elephant walking right. Any missing picture is drawn in code (same pose).
import React from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import { W, H, HeroImage, back, clamp, inOut, lerp, rnd, useT, usePalette, type Look, type Palette, type SceneProps } from './shared.tsx';
import { blob, fit, glyphs, isIndic, mix } from './type.ts';

const CLOUD_INK = '#8db0c8';
const ROUND = '"Alegreya Sans", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
export const PICTURE_BOOK: Look = { id: 'picture-book', title: 'Picture Book', fonts: { display: ROUND, text: ROUND, mono: ROUND },
  // ground = cotton paper, ground2 = the paper in shade (page gutter, table), ink = brown wax crayon (lines and words),
  // paper = the whitest page (halo behind words), accent = the word or number to learn, dim = soft pencil (page edges, small print)
  palette: { ground: '#f7eedb', ground2: '#e6d6b4', ink: '#4b3326', paper: '#fffaf0', accent: '#d9412f', dim: '#9a8670' },
  feel: { ease: 'overshoot', maxSpeed: 0.1 } };

/** The watercolour box: daylight washes. Never the accent. */
const C = { sky: '#a8d4ee', skyLow: '#e3f1f2', cloud: '#ffffff', sun: '#f7c948', far: '#a9c9cf', hill: '#9cc96f', hill2: '#79b05a', grass: '#b6d77a',
  path: '#ecd3a0', leaf: '#5d9a49', trunk: '#a06e48', flowerA: '#f29bb0', flowerB: '#ffffff', flowerC: '#f6d04d', ele: '#a7abb8', earIn: '#f0b3b0',
  skin: '#c98a5e', frock: '#f6d55c', hair: '#3a2a24', ribbon: '#ef7a63', cheek: '#f2a08c', mango: '#f4b63c', blush: '#f08a4b', dusk: ['#3f4f93', '#8c78b8', '#e8a6b4', '#f8cfa0'], moon: '#fbeeb8', night: '#2f5a63' };

// ---------------------------------------------------------------- the medium, baked once
// Every noise the medium needs (wash wobble, mottling, granulation, crayon wobble and tooth, paper grain and blots) is
// computed once per page in JS with the SVG spec's own feTurbulence algorithm (same seeds and frequencies, stitched into
// seamless tiles at device resolution) and handed to the filters as images. Per frame the filters only sample those
// images, instead of re-running 3-4 octave turbulence (and a lit, full-page paper) over every painted area.

/** feTurbulence, as in the Filter Effects spec's reference code (fractalNoise), stitched to a `tw` x `th` tile at 0,0. */
const turbulence = (seed: number, freq: number, octaves: number, tw: number, th: number) => {
  const BS = 256, BM = 255, PN = 4096, M = 2147483647;
  const lat = new Int32Array(BS + BS + 2), grad = Array.from({ length: 4 }, () => new Float64Array((BS + BS + 2) * 2));
  let s = Math.round(seed); if (s <= 0) s = -(s % (M - 1)) + 1; if (s > M - 1) s = M - 1;
  const rand = () => { s = 16807 * (s % 127773) - 2836 * Math.floor(s / 127773); if (s <= 0) s += M; return s; };
  for (let k = 0; k < 4; k++) for (let i = 0; i < BS; i++) {
    lat[i] = i; const g = grad[k];
    g[i * 2] = ((rand() % (BS + BS)) - BS) / BS; g[i * 2 + 1] = ((rand() % (BS + BS)) - BS) / BS;
    const n = Math.hypot(g[i * 2], g[i * 2 + 1]) || 1; g[i * 2] /= n; g[i * 2 + 1] /= n;
  }
  for (let i = BS - 1; i > 0; i--) { const k = lat[i], j = rand() % BS; lat[i] = lat[j]; lat[j] = k; }
  for (let i = 0; i < BS + 2; i++) { lat[BS + i] = lat[i]; for (let k = 0; k < 4; k++) { grad[k][(BS + i) * 2] = grad[k][i * 2]; grad[k][(BS + i) * 2 + 1] = grad[k][i * 2 + 1]; } }
  const adj = (f: number, t: number) => { const lo = Math.floor(t * f) / t, hi = Math.ceil(t * f) / t; return lo > 0 && f / lo < hi / f ? lo : hi; };
  const fx = adj(freq, tw), fy = adj(freq, th);
  /** value of channel `c` (0 R, 1 G, 2 B, 3 A) at user-space point x, y, in 0..1 */
  return (c: number, x: number, y: number) => {
    const g = grad[c]; let w = Math.round(tw * fx), h = Math.round(th * fy), wx = PN + w, wy = PN + h;
    let vx = x * fx, vy = y * fy, sum = 0, ratio = 1;
    for (let o = 0; o < octaves; o++) {
      const tx = vx + PN, ty = vy + PN, ix = Math.floor(tx), iy = Math.floor(ty);
      let bx0 = ix, bx1 = ix + 1, by0 = iy, by1 = iy + 1;
      if (bx0 >= wx) bx0 -= w; if (bx1 >= wx) bx1 -= w; if (by0 >= wy) by0 -= h; if (by1 >= wy) by1 -= h;
      bx0 &= BM; bx1 &= BM; by0 &= BM; by1 &= BM;
      const rx0 = tx - ix, rx1 = rx0 - 1, ry0 = ty - iy, ry1 = ry0 - 1;
      const i = lat[bx0], j = lat[bx1], b00 = lat[i + by0], b10 = lat[j + by0], b01 = lat[i + by1], b11 = lat[j + by1];
      const sx = rx0 * rx0 * (3 - 2 * rx0), sy = ry0 * ry0 * (3 - 2 * ry0);
      let u = rx0 * g[b00 * 2] + ry0 * g[b00 * 2 + 1], v = rx1 * g[b10 * 2] + ry0 * g[b10 * 2 + 1];
      const a = u + sx * (v - u);
      u = rx0 * g[b01 * 2] + ry1 * g[b01 * 2 + 1]; v = rx1 * g[b11 * 2] + ry1 * g[b11 * 2 + 1];
      const b = u + sx * (v - u);
      sum += (a + sy * (b - a)) / ratio;
      vx *= 2; vy *= 2; ratio *= 2; w *= 2; wx = 2 * wx - PN; h *= 2; wy = 2 * wy - PN;
    }
    return Math.min(1, Math.max(0, (sum + 1) / 2));
  };
};
const toSrgb = (l: number) => { const c = Math.min(1, Math.max(0, l)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
type Tex = { url: string; tw: number; th: number };
/** Paints an `n` x `m` pixel tile covering `tw` x `th` user units; `px(x, y)` gets user-space pixel centres, returns 0..1 RGBA. */
const bake = (n: number, m: number, tw: number, th: number, px: (x: number, y: number, i: number, j: number) => [number, number, number, number]): Tex => {
  const cv = document.createElement('canvas'); cv.width = n; cv.height = m;
  const cx = cv.getContext('2d')!, im = cx.createImageData(n, m), d = im.data;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const p = px(((i + 0.5) * tw) / n, ((j + 0.5) * th) / m, i, j), o = (j * n + i) * 4;
    d[o] = p[0] * 255 + 0.5; d[o + 1] = p[1] * 255 + 0.5; d[o + 2] = p[2] * 255 + 0.5; d[o + 3] = p[3] * 255 + 0.5;
  }
  cx.putImageData(im, 0, 0);
  return { url: cv.toDataURL('image/png'), tw, th };
};
let baked: { dpr: number; wash: Tex; washS: Tex; crayon: Tex; tooth: Tex; grain: Tex; paper: Tex; blot: Tex } | null = null;
/** All textures, made on first use at the page's device scale (Remotion's `scale`), then reused for every frame. */
const textures = () => {
  const dpr = Math.min(2, Math.max(0.5, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1));
  if (baked && baked.dpr === dpr) return baked;
  const N = Math.round(960 * dpr), T = N / dpr; // big tiles (~960 user units) for the slow noises: no visible repeat
  const n2 = Math.round(256 * dpr), t2 = n2 / dpr; // small tiles for the fine grain
  const washFq = (k: number) => 0.012 * (22 / Math.max(6, k)) ** 0.5;
  // wash: R G = edge wobble (displacement), B = mottling; A = granulation (kept opaque: granulation goes in its own tile)
  const wash = (k: number, seed: number) => {
    const n = turbulence(seed, washFq(k), 3, T, T), m = turbulence(seed + 5, 0.03, 4, T, T), g = turbulence(seed + 2, 0.05, 3, T, T);
    return { a: bake(N, N, T, T, (x, y) => [n(0, x, y), n(1, x, y), m(0, x, y), 1]), g };
  };
  const big = wash(26, 4), small = wash(7, 8);
  const w = turbulence(3, 0.045, 2, T, T), tooth = turbulence(12, 0.6, 3, t2, t2);
  // crayon: R G = line wobble.  granulation tile: R = big wash, G = small wash
  const crayon = bake(N, N, T, T, (x, y) => [w(0, x, y), w(1, x, y), 0, 1]);
  // the tooth is a mask (grey = how much wax holds) baked on the fine tile, so it stays crisp at device pixels
  const toothT = bake(n2, n2, t2, t2, (x, y) => { const v = Math.min(1, Math.max(0, 5 * tooth(0, x, y) - 1.45)); return [v, v, v, 1]; });
  const grainT = bake(N, N, T, T, (x, y) => [big.g(0, x, y), small.g(0, x, y), 0, 1]);
  // paper: fibre noise under a raking light (feDiffuseLighting, Sobel normals in device pixels), lifted, in linear light
  const fib = turbulence(21, 0.45, 3, t2, t2), A = new Float32Array(n2 * n2);
  for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) A[j * n2 + i] = fib(3, ((i + 0.5) * t2) / n2, ((j + 0.5) * t2) / n2);
  const az = (225 * Math.PI) / 180, el = (52 * Math.PI) / 180, L = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)], ss = 1.6;
  const a = (i: number, j: number) => A[((j + n2) % n2) * n2 + ((i + n2) % n2)];
  const paper = bake(n2, n2, t2, t2, (_x, _y, i, j) => {
    const nx = -ss * 0.25 * (a(i + 1, j - 1) + 2 * a(i + 1, j) + a(i + 1, j + 1) - a(i - 1, j - 1) - 2 * a(i - 1, j) - a(i - 1, j + 1));
    const ny = -ss * 0.25 * (a(i - 1, j + 1) + 2 * a(i, j + 1) + a(i + 1, j + 1) - a(i - 1, j - 1) - 2 * a(i, j - 1) - a(i + 1, j - 1));
    const l = (1.05 * (nx * L[0] + ny * L[1] + L[2])) / Math.hypot(nx, ny, 1);
    return [toSrgb(1.22 * l + 0.02), toSrgb(1.2 * l + 0.02), toSrgb(1.16 * l + 0.02), 1];
  });
  // blots: big soft stains, slow enough to bake at quarter resolution over the whole page
  const bl = turbulence(30, 0.004, 3, W, H), bc = [toSrgb(0.55), toSrgb(0.42), toSrgb(0.25)];
  const blot = bake(W / 4, H / 4, W, H, (x, y) => [bc[0], bc[1], bc[2], Math.min(1, Math.max(0, 1.6 * bl(3, x, y) - 0.75))]);
  baked = { dpr, wash: big.a, washS: small.a, crayon, tooth: toothT, grain: grainT, paper, blot };
  return baked;
};

// ---------------------------------------------------------------- the medium: paper, washes, crayon

/** Watercolour wash: wobbly wet edge, mottled pigment, a darker rim where the water dried. `k` = how wet (edge wobble);
 *  `nz` = the baked noise (R G wobble, B mottling), `g` = which channel of the granulation tile (0 R, 1 G). */
const WashFilter: React.FC<{ id: string; k: number; nz: string; g: 0 | 1 }> = ({ id, k, nz, g }) => (
  <filter id={id} x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
    <feImage href={`#${nz}`} result="n" />
    <feDisplacementMap in="SourceGraphic" in2="n" scale={k} xChannelSelector="R" yChannelSelector="G" result="d" />
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0.5 0 0.62" result="mm" />
    <feComposite in="d" in2="mm" operator="arithmetic" k1={1} result="mot0" />
    <feImage href="#pb-nz-grain" result="g" />
    <feColorMatrix in="g" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${g ? '0 1.1' : '1.1 0'} 0 0 -0.5`} result="gw" />
    <feColorMatrix in="d" type="matrix" values="0.8 0 0 0 0  0 0.78 0 0 0  0 0 0.82 0 0  0 0 0 1 0" result="dd" />
    <feComposite in="dd" in2="gw" operator="in" result="gl" />
    <feMerge result="mot"><feMergeNode in="mot0" /><feMergeNode in="gl" /></feMerge>
    <feMorphology in="d" operator="erode" radius={Math.max(1.5, k / 6)} result="er" />
    <feComposite in="d" in2="er" operator="out" result="rim" />
    <feColorMatrix in="rim" type="matrix" values="0.7 0 0 0 0  0 0.68 0 0 0  0 0 0.72 0 0  0 0 0 0.55 0" result="rimd" />
    <feGaussianBlur in="rimd" stdDeviation={1.2} result="rimb" />
    <feMerge><feMergeNode in="mot" /><feMergeNode in="rimb" /></feMerge>
  </filter>
);
/** A baked tile repeated over user space from 0,0, and (with `rect`) a big rect of it for `feImage` to sample. */
const Tile: React.FC<{ id: string; tex: Tex; pixel?: boolean; rect?: boolean; done: () => void }> = ({ id, tex, pixel, rect, done }) => (
  <>
    <pattern id={`${id}-p`} width={tex.tw} height={tex.th} patternUnits="userSpaceOnUse">
      <image href={tex.url} width={tex.tw} height={tex.th} preserveAspectRatio="none" style={pixel ? { imageRendering: 'pixelated' } : undefined} onLoad={done} onError={done} />
    </pattern>
    {rect ? <rect id={id} x={-W / 2} y={-H / 2} width={W * 2.5} height={H * 2.5} fill={`url(#${id}-p)`} /> : null}
  </>
);
const Defs: React.FC = () => {
  const tx = textures();
  // hold the frame until the seven baked tiles are decoded (they load once per page, then stay cached)
  const [handle] = React.useState(() => delayRender('picture-book textures'));
  const left = React.useRef(7), held = React.useRef(true);
  const release = React.useCallback(() => { if (held.current) { held.current = false; continueRender(handle); } }, [handle]);
  const done = React.useCallback(() => { if (--left.current <= 0) release(); }, [release]);
  React.useEffect(() => { const t = setTimeout(release, 15000); return () => clearTimeout(t); }, [release]);
  return (
  <defs>
    <Tile id="pb-nz-wash" tex={tx.wash} rect done={done} />
    <Tile id="pb-nz-wash-s" tex={tx.washS} rect done={done} />
    <Tile id="pb-nz-grain" tex={tx.grain} rect done={done} />
    <Tile id="pb-nz-crayon" tex={tx.crayon} rect done={done} />
    <Tile id="pb-tooth" tex={tx.tooth} pixel done={done} />
    <mask id="pb-tooth" maskUnits="userSpaceOnUse" x={-W / 2} y={-H / 2} width={W * 2.5} height={H * 2.5}><rect x={-W / 2} y={-H / 2} width={W * 2.5} height={H * 2.5} fill="url(#pb-tooth-p)" /></mask>
    <Tile id="pb-paper" tex={tx.paper} pixel done={done} />
    <Tile id="pb-blot" tex={tx.blot} done={done} />
    <WashFilter id="pb-wash" k={26} nz="pb-nz-wash" g={0} />
    <WashFilter id="pb-wash-s" k={7} nz="pb-nz-wash-s" g={1} />
    {/* wax crayon: a slightly shaky line (this filter) whose wax skips on the paper tooth (the pb-tooth mask: use CRAYON) */}
    <filter id="pb-crayon" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
      <feImage href="#pb-nz-crayon" result="w" />
      <feDisplacementMap in="SourceGraphic" in2="w" scale={5} xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <linearGradient id="pb-daysky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fc6ea" /><stop offset="0.55" stopColor={C.sky} /><stop offset="1" stopColor={C.skyLow} /></linearGradient>
    <linearGradient id="pb-dusk" x1="0" y1="0" x2="0" y2="1">{C.dusk.map((c, i) => <stop key={i} offset={[0.05, 0.3, 0.52, 0.7][i]} stopColor={c} />)}</linearGradient>
    <linearGradient id="pb-mango" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0.05" stopColor="#bcc94e" /><stop offset="0.4" stopColor={C.mango} /><stop offset="0.95" stopColor="#ee7a3a" /></linearGradient>
    {/* crayon hatching laid over a wash (grass, hill shade) */}
    {([['pb-h-grass', C.hill2], ['pb-h-ink', '#6b4a36'], ['pb-h-white', '#ffffff'], ['pb-h-far', '#8db2ba'], ['pb-h-night', '#24464e']] as const).map(([id, c]) => (
      <pattern key={id} id={id} width={16} height={16} patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><path d="M -2 8 L 18 8" stroke={c} strokeWidth={4.5} strokeLinecap="round" /></pattern>))}
  </defs>
  );
};
/** Paper texture over the whole page (inside the camera, so it belongs to the page): baked grain under a raking light, and blots. */
const Paper: React.FC<{ x?: number; y?: number; w?: number; h?: number; op?: number }> = ({ x = 0, y = 0, w = W, h = H, op = 0.55 }) => (
  <g style={{ mixBlendMode: 'multiply' }} pointerEvents="none">
    <rect x={x} y={y} width={w} height={h} fill="url(#pb-paper-p)" opacity={op} />
    <rect x={x} y={y} width={w} height={h} fill="url(#pb-blot-p)" opacity={0.35} />
  </g>
);

/** Crayon: the wobble filter, then the paper tooth as a mask. Spread on the group: `<g {...CRAYON}>`. */
const CRAYON = { filter: 'url(#pb-crayon)', mask: 'url(#pb-tooth)' };

type Pt = [number, number];
type Sh = { d: string; f?: string; o?: boolean; lc?: string; lw?: number; hatch?: string; ho?: number };
/** Shapes painted as washes, then outlined in crayon: `f` fill, `o` false = no outline, `lc`/`lw` a painted stroke, `hatch` crayon hatching. */
const Drawn: React.FC<{ sh: Sh[]; ink: string; lw?: number; wet?: 'big' | 'small'; sil?: boolean }> = ({ sh, ink, lw = 7, wet = 'small', sil }) => sil ? (
  <g>
    <g {...CRAYON}>{sh.map((s, i) => s.o === false ? null : <path key={i} d={s.d} fill="none" stroke={ink} strokeWidth={s.lc ? (s.lw ?? 10) + lw * 2 : lw * 2} strokeLinecap="round" strokeLinejoin="round" />)}</g>
    <g filter={`url(#${wet === 'big' ? 'pb-wash' : 'pb-wash-s'})`}>{sh.map((s, i) => s.f ? <path key={i} d={s.d} fill={s.f} /> : s.lc ? <path key={i} d={s.d} fill="none" stroke={s.lc} strokeWidth={s.lw ?? 10} strokeLinecap="round" strokeLinejoin="round" /> : null)}</g>
    <g {...CRAYON}>{sh.map((s, i) => s.hatch ? <path key={i} d={s.d} fill={`url(#${s.hatch})`} opacity={s.ho ?? 0.45} /> : null)}</g>
  </g>
) : (
  <g>
    <g filter={`url(#${wet === 'big' ? 'pb-wash' : 'pb-wash-s'})`}>
      {sh.map((s, i) => s.f ? <path key={i} d={s.d} fill={s.f} /> : s.lc ? <path key={i} d={s.d} fill="none" stroke={s.lc} strokeWidth={s.lw ?? 10} strokeLinecap="round" strokeLinejoin="round" /> : null)}
    </g>
    <g {...CRAYON}>
      {sh.map((s, i) => s.hatch ? <path key={`h${i}`} d={s.d} fill={`url(#${s.hatch})`} opacity={s.ho ?? 0.45} /> : null)}
      {sh.map((s, i) => s.o === false ? null : <path key={i} d={s.d} fill="none" stroke={ink} strokeWidth={s.lc ? 0 : lw} strokeLinecap="round" strokeLinejoin="round" />)}
    </g>
  </g>
);

/** A hand-drawn round shape: a wobbly ellipse. */
const roundish = (cx: number, cy: number, rx: number, ry: number, seed = 1, j = 0.05, n = 11) =>
  blob(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 1 + (rnd(seed * 17 + i) - 0.5) * j * 2; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as Pt; }));
/** A ridge of rolling hills from x0 to x1, closed down to `floor`. */
const ridge = (x0: number, x1: number, top: number, amp: number, n: number, seed: number, floor = H + 80) => {
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), top + (i === 0 || i === n ? amp * 0.5 : rnd(seed + i * 3) * amp)]);
  return `${blob(pts, false)} L ${x1} ${floor} L ${x0} ${floor} Z`;
};
/** A bumpy round crown (tree tops, bushes): alternating radii, smoothed. */
const bumpy = (cx: number, cy: number, rx: number, ry: number, seed: number, n = 9) =>
  blob(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.86 : 1.04 + rnd(seed + i) * 0.08; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as Pt; }));
const cloud = (cx: number, cy: number, s: number, seed: number) => {
  const pts: Pt[] = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, bump = i % 2 ? 1 : 1.18 + rnd(seed + i) * 0.2; pts.push([cx + Math.cos(a) * 120 * s * bump, cy + Math.sin(a) * 48 * s * (a > 0 && a < Math.PI ? 0.75 : bump)]); }
  return blob(pts);
};
const flower = (x: number, y: number, r: number, c: string): Sh[] => [
  ...[0, 1, 2, 3, 4].map((i) => ({ d: roundish(x + Math.cos(i * 1.2566) * r, y + Math.sin(i * 1.2566) * r, r * 0.72, r * 0.72, i + x, 0.08, 7), f: c, o: false })),
  { d: roundish(x, y, r * 0.5, r * 0.5, x, 0.05, 7), f: C.sun, o: false },
];
const Tree: React.FC<{ x: number; base: number; s: number; seed: number; ink: string; lw?: number }> = ({ x, base, s, seed, ink, lw = 7 }) => {
  const crowns: Array<[number, number, number]> = [[0, -300, 92], [-82, -250, 74], [84, -255, 78], [-40, -205, 70], [46, -200, 72], [-10, -360, 62]];
  return (
    <g>
      <Drawn ink={ink} lw={lw} sh={[{ d: `M ${x - 18 * s} ${base} Q ${x - 10 * s} ${base - 120 * s} ${x - 7 * s} ${base - 210 * s} L ${x + 9 * s} ${base - 210 * s} Q ${x + 12 * s} ${base - 110 * s} ${x + 20 * s} ${base} Z`, f: C.trunk, hatch: 'pb-h-ink', ho: 0.25 }]} />
      <Drawn sil wet="small" ink={ink} lw={lw} sh={crowns.map(([dx, dy, r], i) => ({ d: roundish(x + dx * s, base + dy * s, r * s, r * s * 0.92, seed + i, 0.06, 9), f: i % 2 ? C.leaf : '#6aa653', hatch: 'pb-h-grass', ho: 0.35 }))} />
      <Drawn ink={ink} sh={[{ d: roundish(x - 30 * s, base - 320 * s, 40 * s, 26 * s, seed + 9, 0.1, 8), f: C.hill, o: false }]} />
    </g>
  );
};
const Sun: React.FC<{ x: number; y: number; r: number; t: number; ink: string }> = ({ x, y, r, t, ink }) => (
  <g>
    <Drawn wet="big" ink={ink} lw={8} sh={[{ d: roundish(x, y, r, r, 2, 0.03, 12), f: C.sun }]} />
    <g {...CRAYON} transform={`rotate(${t * 4} ${x} ${y})`}>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, r0 = r * 1.22, r1 = r * (i % 2 ? 1.5 : 1.65); return <path key={i} d={`M ${x + Math.cos(a) * r0} ${y + Math.sin(a) * r0} L ${x + Math.cos(a) * r1} ${y + Math.sin(a) * r1}`} stroke="#e9a823" strokeWidth={10} strokeLinecap="round" />; })}
    </g>
  </g>
);

// ---------------------------------------------------------------- motion: bob and squash

/** A walk's bounce: 0 at a step's contact, up to 1 between steps. `rate` steps a second. */
const bob = (t: number, rate = 1.6, ph = 0) => Math.abs(Math.sin((t * rate + ph) * Math.PI));
/** A pop-in with a soft squash, anchored at the bottom: [sx, sy] (0 before `on`). */
const pop = (t: number, on: number, d = 0.55): [number, number] => {
  const u = (t - on) / d; if (u <= 0) return [0, 0];
  const s = back(u), w = Math.sin(clamp(u) * Math.PI * 2) * (1 - clamp(u)) * 0.22;
  return [s * (1 + w), s * (1 - w)];
};
const popT = (x: number, y: number, [sx, sy]: [number, number]) => `translate(${x} ${y}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-x} ${-y})`;

// ---------------------------------------------------------------- words, set like a picture book

const capFirst = (s: string) => (isIndic(s) ? s : s.charAt(0).toUpperCase() + s.slice(1));
/** Lines and size for a sentence: wraps at `maxW`, shrinks so it never needs more than two lines. */
const layout = (text: string, size: number, maxW: number) => {
  const clean = text.replace(/\*/g, ''), k = isIndic(clean) ? 0.62 : 0.5;
  const sz = fit(clean, size, maxW * 1.9, k), perLine = Math.max(6, Math.floor(maxW / (sz * k)));
  const lines = text.split(' ').reduce<string[]>((a, w) => { const l = a[a.length - 1]; if (l && glyphs((l + ' ' + w).replace(/\*/g, '')) <= perLine) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
  return { sz, lines };
};
/** One sentence, word by word: each word rises with a little bounce. A word wrapped in *stars* prints in the accent. */
const Words: React.FC<{ text: string; x: number; y: number; size: number; t: number; on: number; p: Palette; anchor?: 'start' | 'middle' | 'end'; per?: number; maxW?: number; lineH?: number; halo?: number }> = ({ text, x, y, size, t, on, p, anchor = 'middle', per = 0.16, maxW = 1500, lineH = 1.2, halo = 0.18 }) => {
  const { sz, lines } = layout(text, size, maxW);
  let n = 0;
  return (
    <g>
      {lines.map((line, li) => (
        <text key={li} x={x} y={y + li * sz * lineH} textAnchor={anchor} fontFamily={ROUND} fontWeight={700} fontSize={sz} fill={p.ink}
          stroke={p.paper} strokeWidth={sz * halo} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>
          {(() => { let prev = 0; return line.split(' ').map((w, wi, arr) => {
            const i = n++, u = clamp((t - on - i * per) / 0.5), acc = w.includes('*');
            const off = (1 - back(u)) * sz * 0.35, dy = off - prev; prev = off;
            return <tspan key={wi} dy={dy.toFixed(2)} fill={acc ? p.accent : p.ink} fillOpacity={clamp(u * 3)} strokeOpacity={clamp(u * 3) * (halo < 0.1 ? 0.75 : 0.9)}>{w.replace(/\*/g, '') + (wi < arr.length - 1 ? '\u00a0' : '')}</tspan>;
          }); })()}
        </text>))}
    </g>
  );
};

// ---------------------------------------------------------------- the cast, drawn in code (stand-ins for the pictures)

type Pose = 'walk' | 'wonder' | 'sit';
/** The girl: red-ribboned plaits, yellow frock, big eyes. Feet at (x, y), height h. */
const Girl: React.FC<{ x: number; y: number; h: number; pose: Pose; t: number; ink: string }> = ({ x, y, h, pose, t, ink }) => {
  const u = h / 100, sw = pose === 'walk' ? Math.sin(t * 1.6 * Math.PI) : 0;
  const P = (dx: number, dy: number) => `${(x + dx * u).toFixed(1)} ${(y + dy * u).toFixed(1)}`;
  const headY = pose === 'sit' ? -62 : -82, hx = pose === 'wonder' ? 1 : 3, look = pose === 'wonder' ? -1.6 : 0;
  const leg = (dir: number): Sh => { const a = dir * sw * 0.32; return { d: `M ${P(dir * 5, -36)} L ${P(dir * 5 + Math.sin(a) * 34, -36 + Math.cos(a) * 34)}`, lc: C.skin, lw: 7.5 * u }; };
  const arm = (dir: number): Sh => pose === 'wonder'
    ? { d: `M ${P(dir * 11, -64)} Q ${P(dir * 20, -78)} ${P(dir * 22, -100)}`, lc: C.skin, lw: 5.5 * u }
    : pose === 'sit' ? { d: `M ${P(dir * 11, -46)} Q ${P(dir * 14, -32)} ${P(dir * 4 + 6, -30)}`, lc: C.skin, lw: 5.5 * u }
    : { d: `M ${P(dir * 11, -64)} L ${P(dir * 11 - dir * sw * 9 * -1 + sw * 7 * dir, -40)}`, lc: C.skin, lw: 5.5 * u };
  const body: Sh[] = pose === 'sit' ? [
    { d: blob([[x - 34 * u, y - 2 * u], [x - 28 * u, y - 12 * u], [x, y - 10 * u], [x + 28 * u, y - 12 * u], [x + 34 * u, y - 2 * u], [x, y + 2 * u]]), f: C.skin },
    { d: `M ${P(-11, -46)} Q ${P(0, -49)} ${P(11, -46)} L ${P(14, -26)} Q ${P(30, -16)} ${P(32, -8)} Q ${P(0, -2)} ${P(-32, -8)} Q ${P(-30, -16)} ${P(-14, -26)} Z`, f: C.frock, hatch: 'pb-h-white', ho: 0.3 },
  ] : [leg(-1), leg(1),
    { d: `M ${P(-12, -68)} Q ${P(0, -72)} ${P(12, -68)} L ${P(24, -34)} Q ${P(12, -30)} ${P(0, -33)} Q ${P(-12, -30)} ${P(-24, -34)} Z`, f: C.frock, hatch: 'pb-h-white', ho: 0.3 }];
  const plait = (dir: number): Sh[] => [
    { d: `M ${P(dir * 13, headY + 2)} Q ${P(dir * 19, headY + 12)} ${P(dir * 16, headY + 22)}`, lc: C.hair, lw: 5 * u },
    { d: roundish(x + dir * 17 * u, y + (headY + 18) * u, 4.2 * u, 2.6 * u, dir + 7, 0.08, 7), f: C.ribbon },
  ];
  const sh: Sh[] = [
    ...plait(-1), ...plait(1), arm(-1), ...body, arm(1),
    { d: roundish(x - 1 * u, y + (headY - 3) * u, 19 * u, 18.5 * u, 4, 0.03, 12), f: C.hair, o: false },
    { d: roundish(x, y + headY * u, 16.5 * u, 17 * u, 3, 0.02, 12), f: C.skin },
    { d: `M ${P(-18, headY + 1)} Q ${P(-19, headY - 21)} ${P(0, headY - 20)} Q ${P(19, headY - 21)} ${P(18, headY + 1)} Q ${P(15, headY - 10)} ${P(6, headY - 11)} Q ${P(2, headY - 6)} ${P(-4, headY - 11)} Q ${P(-14, headY - 10)} ${P(-18, headY + 1)} Z`, f: C.hair },
  ];
  const ey = y + (headY + 1) * u, ex = (d: number) => x + (hx + d) * u;
  return (
    <g>
      <Drawn sil sh={sh} ink={ink} lw={Math.max(4, 0.8 * u)} />
      {[-6, 6].map((d) => <g key={d}>
        <ellipse cx={ex(d)} cy={ey} rx={3.6 * u} ry={4.4 * u} fill="#fffdf6" stroke={ink} strokeWidth={0.6 * u} />
        <circle cx={ex(d) + 0.9 * u} cy={ey + (look + 0.4) * u} r={2.7 * u} fill="#2b1d17" />
        <circle cx={ex(d) + 1.7 * u} cy={ey + (look - 0.6) * u} r={0.95 * u} fill="#fff" />
        <circle cx={ex(d) + (d < 0 ? -1.5 : 2) * u} cy={ey + 6.4 * u} r={2.6 * u} fill={C.cheek} opacity={0.6} />
      </g>)}
      {pose === 'wonder'
        ? <ellipse cx={x + (hx + 0.5) * u} cy={y + (headY + 10) * u} rx={2.4 * u} ry={3 * u} fill="#9a3b30" stroke={ink} strokeWidth={0.5 * u} />
        : <path d={`M ${P(hx - 4, headY + 9)} Q ${P(hx + 0.5, headY + 13.5)} ${P(hx + 5, headY + 9)}`} fill="#9a3b30" stroke={ink} strokeWidth={0.6 * u} strokeLinecap="round" />}
    </g>
  );
};
/** A baby elephant facing right: feet at (x, y), height h. */
const Elephant: React.FC<{ x: number; y: number; h: number; t: number; ink: string }> = ({ x, y, h, t, ink }) => {
  const u = h / 100, sw = Math.sin(t * 1.6 * Math.PI + 1.2), tr = Math.sin(t * 1.3) * 4;
  const P = (dx: number, dy: number) => `${(x + dx * u).toFixed(1)} ${(y + dy * u).toFixed(1)}`;
  const leg = (lx: number, ph: number, f: string): Sh => { const o = sw * ph * 4; return { d: `M ${P(lx - 7, -42)} L ${P(lx - 7 + o, -3)} Q ${P(lx + o, 1)} ${P(lx + 7 + o, -3)} L ${P(lx + 7, -42)} Z`, f }; };
  const back2 = mix(C.ele, '#6d7280', 0.25);
  const sh: Sh[] = [
    { d: `M ${P(-44, -52)} Q ${P(-54, -44)} ${P(-52, -34)}`, lc: C.ele, lw: 2.4 * u },
    leg(-34, -1, back2), leg(6, 1, back2),
    { d: roundish(x - 6 * u, y - 54 * u, 42 * u, 30 * u, 5, 0.03, 12), f: C.ele, hatch: 'pb-h-ink', ho: 0.18 },
    leg(-22, 1, C.ele), leg(18, -1, C.ele),
    { d: `M ${P(44, -60)} Q ${P(62 + tr * 0.3, -40)} ${P(56 + tr, -18)} Q ${P(54 + tr, -10)} ${P(62 + tr, -12)}`, lc: C.ele, lw: 11 * u },
    { d: roundish(x + 30 * u, y - 70 * u, 24 * u, 23 * u, 9, 0.03, 12), f: C.ele },
    { d: blob([[x + 8 * u, y - 86 * u], [x - 10 * u, y - 84 * u], [x - 16 * u, y - 64 * u], [x - 8 * u, y - 44 * u], [x + 10 * u, y - 48 * u], [x + 18 * u, y - 66 * u]]), f: mix(C.ele, '#ffffff', 0.12) },
    { d: blob([[x + 4 * u, y - 80 * u], [x - 8 * u, y - 76 * u], [x - 10 * u, y - 62 * u], [x - 4 * u, y - 52 * u], [x + 8 * u, y - 56 * u], [x + 11 * u, y - 68 * u]]), f: C.earIn, o: false },
  ];
  return (
    <g>
      <Drawn sil sh={sh.slice(0, -1)} ink={ink} lw={Math.max(4, 0.8 * u)} />
      <Drawn sh={sh.slice(-1)} ink={ink} />
      <ellipse cx={x + 38 * u} cy={y - 74 * u} rx={3.4 * u} ry={4.2 * u} fill="#fffdf6" stroke={ink} strokeWidth={0.6 * u} />
      <circle cx={x + 39 * u} cy={y - 73.5 * u} r={2.5 * u} fill="#2b1d17" /><circle cx={x + 39.8 * u} cy={y - 74.8 * u} r={0.9 * u} fill="#fff" />
      <circle cx={x + 42 * u} cy={y - 63 * u} r={3 * u} fill={C.cheek} opacity={0.55} />
      <path d={`M ${P(37, -58)} Q ${P(41, -55)} ${P(45, -58)}`} fill="none" stroke={ink} strokeWidth={0.7 * u} strokeLinecap="round" />
    </g>
  );
};

/** A picture from `images` standing with its feet at (x, y), height h; or the code stand-in when there is none. */
const Cast: React.FC<{ src?: string; id: string; x: number; y: number; h: number; aspect: number; stand: React.ReactNode }> = ({ src, id, x, y, h, aspect, stand }) =>
  src ? <HeroImage href={src} id={id} x={x - (h * aspect) / 2} y={y - h} w={h * aspect} h={h} align="xMidYMax" /> : <>{stand}</>;
const Shadow: React.FC<{ x: number; y: number; w: number; op?: number }> = ({ x, y, w, op = 0.22 }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={w * 0.07} fill="#5a4636" opacity={op} filter="url(#pb-wash-s)" />
);

const Frame: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => (
  <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%"><Defs />{children}</svg>
  </AbsoluteFill>
);
const Cam: React.FC<{ cx: number; cy: number; z: number; children: React.ReactNode }> = ({ cx, cy, z, children }) => (
  <g transform={`translate(${W / 2} ${H / 2}) scale(${z}) translate(${-cx} ${-cy})`}>{children}</g>
);

// ---------------------------------------------------------------- page-turn: the book opens on the title spread

const BX0 = 80, BX1 = 1840, BY0 = 70, BY1 = 1010, SPINE = 960;
/** The title spread: a meadow under a big sky, a tree on the left page, the title above it, the girl on the right page. */
const TitleSpread: React.FC<{ p: Palette; t: number; title: string; sub: string; girl?: string }> = ({ p, t, title, sub, girl }) => {
  const walk = clamp((t - 2.3) / 3.2), gx = lerp(1160, 1400, inOut(walk)), gb = bob(t, 1.5) * 12;
  return (
    <g>
      <rect x={BX0} y={BY0} width={BX1 - BX0} height={BY1 - BY0} fill={p.ground} />
      <Drawn wet="big" ink={p.ink} sh={[{ d: `M ${BX0 + 30} ${BY0 + 30} L ${BX1 - 30} ${BY0 + 30} L ${BX1 - 30} 780 L ${BX0 + 30} 780 Z`, f: 'url(#pb-daysky)', o: false }]} />
      <Sun x={1620} y={230} r={78} t={t} ink={p.ink} />
      {[[1180, 200, 0.75, 2], [1470, 430, 0.6, 3], [760, 480, 0.5, 1]].map(([cx, cy, s, sd], i) => <Drawn key={i} wet="big" ink={CLOUD_INK} lw={6} sh={[{ d: cloud(cx + t * 6, cy, s, sd), f: C.cloud }]} />)}
      <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(BX0 + 30, BX1 - 30, 560, 110, 6, 11, BY1 - 30), f: C.far, hatch: 'pb-h-far', ho: 0.35, o: false }]} />
      <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(BX0 + 30, BX1 - 30, 680, 90, 5, 23, BY1 - 30), f: C.hill, hatch: 'pb-h-grass', ho: 0.4 }]} />
      <Drawn ink={p.ink} sh={[{ d: `M ${BX0 + 30} 900 Q 700 840 1100 880 T ${BX1 - 30} 860 L ${BX1 - 30} ${BY1 - 30} L ${BX0 + 30} ${BY1 - 30} Z`, f: C.path, o: false }]} />
      <Tree x={250} base={885} s={0.9} seed={5} ink={p.ink} />
      <Drawn ink={p.ink} sh={[...flower(560, 900, 16, C.flowerA), ...flower(640, 940, 13, C.flowerB), ...flower(1720, 930, 16, C.flowerC), ...flower(1640, 960, 12, C.flowerA)]} />
      <Shadow x={gx} y={950} w={240} />
      <g transform={`translate(0 ${-gb})`}>
        <Cast src={girl} id="pb-girl-pt" x={gx} y={955} h={700} aspect={491 / 859} stand={<Girl x={gx} y={955} h={700} pose="walk" t={t} ink={p.ink} />} />
      </g>
      {/* the title block sits high on the left page, clear of the tree's crown (top ~ y 500, x < 380) */}
      <Words text={title} x={(BX0 + SPINE) / 2 + 60} y={215} size={112} t={t} on={2.35} p={p} maxW={720} per={0.2} />
      {/* the sub: big enough to read (>= 44 px), with only a thin tight paper edge, not a cloud-like halo */}
      <Words text={sub} x={(BX0 + SPINE) / 2 + 60} y={215 + layout(title, 112, 720).sz * 1.2 * (layout(title, 112, 720).lines.length - 1) + 100} size={66} t={t} on={3.4} p={p} maxW={720} per={0.12} halo={0.06} />
    </g>
  );
};
/** The end-papers: crayon stars and flowers on cream, and one line on the first page. */
const Endpaper: React.FC<{ p: Palette; x0: number; x1: number; label?: string; t: number; spot?: string }> = ({ p, x0, x1, label, t, spot }) => (
  <g>
    <rect x={x0} y={BY0} width={x1 - x0} height={BY1 - BY0} fill={p.paper} />
    <g {...CRAYON} opacity={0.55}>
      {Array.from({ length: 36 }, (_, i) => { const cx = lerp(x0 + 70, x1 - 70, rnd(i * 3 + x0)), cy = lerp(BY0 + 70, BY1 - 70, rnd(i * 7 + 1)); const r = 14 + rnd(i) * 10;
        if (label && Math.abs(cx - (x0 + x1) / 2) < 330 && cy > BY0 + 110 && cy < BY1 - 90) return null;
        return i % 3 ? <path key={i} d={`M ${cx - r} ${cy} L ${cx + r} ${cy} M ${cx} ${cy - r} L ${cx} ${cy + r} M ${cx - r * 0.7} ${cy - r * 0.7} L ${cx + r * 0.7} ${cy + r * 0.7}`} stroke={i % 2 ? C.sun : C.flowerA} strokeWidth={6} strokeLinecap="round" />
          : <circle key={i} cx={cx} cy={cy} r={r * 0.6} fill="none" stroke={C.leaf} strokeWidth={6} />; })}
    </g>
    {label && <>
      {/* a small spot picture above the first line: a wash puddle with the elephant standing in it */}
      <Drawn wet="big" ink={p.ink} sh={[{ d: roundish((x0 + x1) / 2, 560, 250, 46, 6, 0.08, 12), f: C.grass, o: false }]} />
      <Drawn ink={p.ink} lw={6} sh={[...flower((x0 + x1) / 2 - 190, 560, 13, C.flowerA), ...flower((x0 + x1) / 2 + 200, 572, 11, C.flowerC)]} />
      <Cast src={spot} id="pb-spot" x={(x0 + x1) / 2} y={590} h={360} aspect={733 / 610} stand={<Elephant x={(x0 + x1) / 2 - 20} y={590} h={330} t={t} ink={p.ink} />} />
      <Words text={label} x={(x0 + x1) / 2} y={760} size={84} t={t + 10} on={0} p={p} maxW={x1 - x0 - 160} />
    </>}
  </g>
);

const PageTurn: React.FC<SceneProps> = ({ palette, at = 0, title = 'The Little *Elephant*', sub = 'A story for bedtime', label = 'Once upon a time...', images = [] }) => {
  const p = usePalette(PICTURE_BOOK, palette), t = useT(at);
  const th = Math.PI * inOut(clamp((t - 0.6) / 1.8)), c = Math.cos(th), s = Math.sin(th);
  const push = inOut(clamp((t - 3.6) / 1.9)), z = lerp(1, 1.1, push), cx = lerp(W / 2, 990, push), cy = lerp(H / 2, 556, push);
  const table = mix(p.ground2, p.ink, 0.35);
  const flip = (front: boolean) => { const k = front ? c : -c; const lift = 0.1 * s; return `translate(${SPINE} 0) matrix(${k.toFixed(4)} ${(front ? -lift : lift).toFixed(4)} 0 1 0 0) translate(${-SPINE} 0)`; };
  const spread = <TitleSpread p={p} t={t} title={title} sub={sub} girl={images[0]} />;
  return (
    <Frame bg={table}>
      <Cam cx={cx} cy={cy} z={z}>
        <rect width={W} height={H} fill={table} />
        <rect width={W} height={H} fill="url(#pb-h-ink)" opacity={0.08} {...CRAYON} />
        {/* the book: cover board, page stack, then the pages */}
        <rect x={BX0 - 26} y={BY0 - 22} width={BX1 - BX0 + 52} height={BY1 - BY0 + 54} rx={18} fill="#b5523f" />
        {[3, 2, 1].map((i) => <rect key={i} x={BX0 - i * 4} y={BY0 + i * 3} width={BX1 - BX0 + i * 8} height={BY1 - BY0 + i * 2} rx={6} fill={mix(p.paper, p.ground2, 0.25 + i * 0.12)} />)}
        <defs>
          <clipPath id="pb-left"><rect x={BX0} y={BY0 - 60} width={SPINE - BX0} height={BY1 - BY0 + 120} /></clipPath>
          <clipPath id="pb-right"><rect x={SPINE} y={BY0 - 60} width={BX1 - SPINE} height={BY1 - BY0 + 120} /></clipPath>
          <linearGradient id="pb-gutter" x1="0" x2="1"><stop offset="0.42" stopColor="#5a4030" stopOpacity={0} /><stop offset="0.5" stopColor="#5a4030" stopOpacity={0.32} /><stop offset="0.58" stopColor="#5a4030" stopOpacity={0} /></linearGradient>
          <linearGradient id="pb-turnshade" x1="0" x2="1"><stop offset="0" stopColor="#3a2a20" stopOpacity={0.35} /><stop offset="1" stopColor="#3a2a20" stopOpacity={0} /></linearGradient>
        </defs>
        {/* under the turning page: old left page, new right page */}
        <g clipPath="url(#pb-left)">{th < Math.PI * 0.999 ? <Endpaper p={p} x0={BX0} x1={SPINE} t={t} /> : spread}</g>
        <g clipPath="url(#pb-right)">{th > 0.001 ? spread : <Endpaper p={p} x0={SPINE} x1={BX1} label={label} t={t} spot={images[3]} />}</g>
        {/* the shadow the lifted page casts */}
        {th > 0.01 && th < Math.PI - 0.01 && <rect x={c > 0 ? SPINE : SPINE + c * (BX1 - SPINE) - 60} y={BY0} width={Math.abs(c) * (BX1 - SPINE) + 60} height={BY1 - BY0} fill="#3a2a20" opacity={0.12 * s} />}
        {/* the turning page */}
        {th > 0.001 && th < Math.PI * 0.999 && (c > 0
          ? <g transform={flip(true)}><Endpaper p={p} x0={SPINE} x1={BX1} label={label} t={t} spot={images[3]} /><rect x={SPINE} y={BY0} width={BX1 - SPINE} height={BY1 - BY0} fill="url(#pb-turnshade)" opacity={0.4 + s * 0.6} /><rect x={SPINE} y={BY0} width={BX1 - SPINE} height={BY1 - BY0} fill="#3a2a20" opacity={0.18 * s} /></g>
          : <g transform={flip(false)}><g clipPath="url(#pb-left)">{spread}</g><rect x={BX0} y={BY0} width={SPINE - BX0} height={BY1 - BY0} fill="#fff8e8" opacity={0.25 * s} /></g>)}
        <rect x={SPINE - 140} y={BY0} width={280} height={BY1 - BY0} fill="url(#pb-gutter)" />
        <Paper x={BX0} y={BY0} w={BX1 - BX0} h={BY1 - BY0} />
      </Cam>
    </Frame>
  );
};

// ---------------------------------------------------------------- walk-together: the land scrolls past in layers

const WalkTogether: React.FC<SceneProps> = ({ palette, at = 0, title = 'Meena and Gajju go for a *walk*.', images = [] }) => {
  const p = usePalette(PICTURE_BOOK, palette), t = useT(at);
  const go = 150 * t; // near ground, px a second (0.08 of the frame)
  const layer = (rate: number, children: React.ReactNode) => <g transform={`translate(${(-go * rate).toFixed(1)} 0)`}>{children}</g>;
  const gb = bob(t, 1.6) * 12, eb = bob(t, 1.6, 0.5) * 9;
  return (
    <Frame bg={p.ground}>
      <Drawn wet="big" ink={p.ink} sh={[{ d: `M -60 -60 L ${W + 60} -60 L ${W + 60} 760 L -60 760 Z`, f: 'url(#pb-daysky)', o: false }]} />
      <Sun x={300} y={190} r={80} t={t} ink={p.ink} />
      {layer(0.12, [[700, 170, 0.9, 1], [1300, 290, 0.7, 2], [1900, 150, 0.8, 3], [2400, 260, 0.6, 4]].map(([cx, cy, s, sd], i) => <Drawn key={i} wet="big" ink={CLOUD_INK} lw={6} sh={[{ d: cloud(cx, cy, s, sd), f: C.cloud }]} />))}
      {layer(0.25, <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(-100, 2400, 470, 150, 9, 31), f: C.far, hatch: 'pb-h-far', ho: 0.35, o: false }]} />)}
      {layer(0.5, <>
        <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(-100, 2700, 600, 120, 9, 47), f: C.hill, hatch: 'pb-h-grass', ho: 0.35 }]} />
        {[260, 820, 1500, 2150].map((x, i) => <Tree key={i} x={x} base={700 + (i % 2) * 30} s={0.7 + (i % 3) * 0.1} seed={i + 9} ink={p.ink} lw={6} />)}
      </>)}
      {layer(1, <>
        <Drawn wet="big" ink={p.ink} sh={[{ d: `M -100 780 Q 400 750 900 770 T 1900 765 T 2900 775 L 2900 ${H + 80} L -100 ${H + 80} Z`, f: C.grass, hatch: 'pb-h-grass', ho: 0.3, o: false }]} />
        <Drawn ink={p.ink} sh={[{ d: `M -100 900 Q 500 870 1000 895 T 2000 890 T 2900 895 L 2900 990 Q 2000 1010 1000 985 T -100 995 Z`, f: C.path, o: false }]} />
        <Drawn ink={p.ink} lw={6} sh={Array.from({ length: 22 }, (_, i) => flower(i * 130 + rnd(i) * 60, 810 + rnd(i * 5) * 60, 11 + rnd(i * 3) * 6, [C.flowerA, C.flowerB, C.flowerC][i % 3])).flat()} />
      </>)}
      {/* the pair: the elephant a step ahead, the girl beside him */}
      <Shadow x={1210} y={962} w={460} />
      <Shadow x={760} y={975} w={230} />
      <g transform={`translate(0 ${-eb})`}>
        <Cast src={images[3]} id="pb-ele-w" x={1220} y={968} h={480} aspect={733 / 610} stand={<Elephant x={1150} y={965} h={470} t={t} ink={p.ink} />} />
      </g>
      <g transform={`translate(0 ${-gb})`}>
        <Cast src={images[0]} id="pb-girl-w" x={760} y={985} h={640} aspect={491 / 859} stand={<Girl x={760} y={985} h={640} pose="walk" t={t} ink={p.ink} />} />
      </g>
      {layer(1.35, <g {...CRAYON}>{Array.from({ length: 34 }, (_, i) => { const x = i * 96 + rnd(i * 9) * 70, y = 1070, k = 0.7 + rnd(i * 4) * 0.7; return <path key={i} d={`M ${x} ${y} q ${6 * k} ${-40 * k} ${-10 * k} ${-64 * k} M ${x + 10} ${y} q ${4 * k} ${-30 * k} ${20 * k} ${-50 * k} M ${x + 4} ${y} l ${2 * k} ${-56 * k}`} stroke={i % 3 ? C.hill2 : C.leaf} strokeWidth={8} fill="none" strokeLinecap="round" />; })}</g>)}
      <Words text={title} x={W / 2} y={150} size={92} t={t} on={0.5} p={p} maxW={1500} />
      <Paper />
    </Frame>
  );
};

// ---------------------------------------------------------------- wonder: a big moon rises over the hills at dusk

const Wonder: React.FC<SceneProps> = ({ palette, at = 0, title = 'Look up! The *moon*!', images = [] }) => {
  const p = usePalette(PICTURE_BOOK, palette), t = useT(at);
  const rise = inOut(clamp((t - 0.2) / 3.2)), my = lerp(820, 430, rise), tilt = lerp(30, -20, inOut(clamp(t / 5.5)));
  const breathe = 1 + Math.sin(t * 2.2) * 0.008, glow = 0.35 + 0.5 * rise;
  const stars = Array.from({ length: 30 }, (_, i) => ({ x: 100 + rnd(i * 5) * 1720, y: 60 + rnd(i * 11) * 420, r: 13 + rnd(i * 3) * 13 })).filter((s) => Math.hypot(s.x - 1290, s.y - 430) > 380 && !(s.x < 1080 && s.y < 250) && !(s.x > 220 && s.x < 720 && s.y > 220)).slice(0, 14).map((s, i) => ({ ...s, on: 1.2 + i * 0.16 }));
  return (
    <Frame bg={C.dusk[0]}>
      <g transform={`translate(0 ${tilt})`}>
        <Drawn wet="big" ink={p.ink} sh={[{ d: `M -60 -120 L ${W + 60} -120 L ${W + 60} ${H + 100} L -60 ${H + 100} Z`, f: 'url(#pb-dusk)', o: false }]} />
        {stars.map((s, i) => { const [sx, sy] = pop(t, s.on, 0.5); if (sx <= 0) return null;
          const d = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? s.r * 0.45 : s.r; return `${k ? 'L' : 'M'} ${s.x + Math.cos(a) * r} ${s.y + Math.sin(a) * r}`; }).join(' ') + ' Z';
          return <g key={i} transform={popT(s.x, s.y + s.r, [sx, sy])}><Drawn ink="#c79b2c" lw={6} sh={[{ d, f: '#fff1a8' }]} /></g>; })}
        {/* the moon: a pale wash with a halo and crayon craters */}
        <defs><radialGradient id="pb-glow"><stop offset="0.45" stopColor="#fff3c4" stopOpacity={0.9} /><stop offset="1" stopColor="#fff3c4" stopOpacity={0} /></radialGradient></defs>
        <circle cx={1290} cy={my} r={520} fill="url(#pb-glow)" opacity={glow} />
        <Drawn wet="big" ink="#b89a52" lw={9} sh={[{ d: roundish(1290, my, 250, 250, 4, 0.015, 14), f: C.moon }]} />
        <Drawn ink="#c7ab68" lw={6} sh={[[1210, my - 70, 46], [1350, my + 40, 64], [1240, my + 120, 30], [1370, my - 110, 24]].map(([x, y, r], i) => ({ d: roundish(x, y, r, r * 0.9, i + 2, 0.08, 9), f: '#f1dc97' }))} />
        <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(-100, 2100, 700, 130, 7, 61), f: '#5d7fa0', hatch: 'pb-h-night', ho: 0.3, o: false }]} />
        <Drawn wet="big" ink={p.ink} sh={[{ d: ridge(-100, 2100, 820, 90, 6, 73), f: C.night, hatch: 'pb-h-night', ho: 0.4 }]} />
        {Array.from({ length: 9 }, (_, i) => { const x = 980 + rnd(i * 13) * 900, y = 860 + rnd(i * 7) * 160, a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
          return <circle key={i} cx={x} cy={y + Math.sin(t * 1.4 + i) * 10} r={8} fill="#fff3a0" opacity={a * clamp((t - 1.8) * 2)} filter="url(#pb-wash-s)" />; })}
        <Drawn wet="big" ink={p.ink} sh={[{ d: `M -100 1000 Q 300 820 760 880 Q 980 920 1100 ${H + 120} L -100 ${H + 120} Z`, f: '#4f7d56', hatch: 'pb-h-night', ho: 0.35 }]} />
        <Shadow x={470} y={955} w={250} op={0.3} />
        <g transform={`translate(470 955) scale(1 ${breathe}) translate(-470 -955)`}>
          <Cast src={images[1]} id="pb-girl-wo" x={470} y={960} h={700} aspect={552 / 912} stand={<Girl x={470} y={960} h={680} pose="wonder" t={t} ink={p.ink} />} />
        </g>
      </g>
      <Words text={title} x={110} y={150} anchor="start" size={100} t={t} on={2.9} p={p} maxW={900} per={0.2} />
      <Paper op={0.45} />
    </Frame>
  );
};

// ---------------------------------------------------------------- count-together: mangoes pop in, one, two, three...

const mango = (x: number, y: number, s: number, seed: number): Sh[] => [
  { d: blob([[x - 10 * s, y - 62 * s], [x + 34 * s, y - 52 * s], [x + 60 * s, y - 8 * s], [x + 56 * s, y + 40 * s], [x + 24 * s, y + 70 * s], [x - 10 * s, y + 62 * s], [x - 28 * s, y + 34 * s], [x - 26 * s, y + 6 * s], [x - 42 * s, y - 24 * s], [x - 34 * s, y - 52 * s]]), f: 'url(#pb-mango)', hatch: 'pb-h-white', ho: 0.18 },
  { d: `M ${x - 6 * s} ${y - 62 * s} Q ${x - 2 * s} ${y - 80 * s} ${x + 4 * s} ${y - 88 * s}`, lc: C.trunk, lw: 8 * s },
  { d: blob([[x + 4 * s, y - 84 * s], [x + 40 * s, y - 104 * s], [x + 78 * s, y - 96 * s], [x + 44 * s, y - 76 * s]]), f: C.leaf },
];
const CountTogether: React.FC<SceneProps> = ({ palette, at = 0, title = "Let's count!", items = ['one', 'two', 'three', 'four', 'five'], label = 'mangoes', values, images = [] }) => {
  const p = usePalette(PICTURE_BOOK, palette), t = useT(at);
  const n = clamp(Math.round(values?.[0] ?? items.length), 1, 5), on = (i: number) => 1.0 + i * 0.7, done = on(n - 1) + 0.6;
  const count = Array.from({ length: n }).filter((_, i) => t >= on(i)).length;
  const xs = Array.from({ length: n }, (_, i) => lerp(830, 1700, n === 1 ? 0.5 : i / (n - 1)));
  const nod = count > 0 ? Math.sin(clamp((t - on(count - 1)) / 0.5) * Math.PI) * 2.5 : 0;
  const word = count > 0 ? items[count - 1] ?? String(count) : '';
  const total = `${capFirst(items[n - 1] ?? String(n))} *${label}*!`;
  return (
    <Frame bg={p.ground}>
      {/* a spot illustration: the meadow and sky fade into the page at ragged watercolour edges */}
      <Drawn wet="big" ink={p.ink} sh={[{ d: roundish(980, 330, 1060, 330, 8, 0.04, 14), f: C.sky, o: false }]} />
      <Drawn wet="big" ink={p.ink} sh={[{ d: roundish(980, 900, 1100, 330, 3, 0.04, 14), f: C.grass, hatch: 'pb-h-grass', ho: 0.35 }]} />
      <Drawn wet="big" ink={CLOUD_INK} lw={6} sh={[{ d: cloud(1500, 200, 0.6, 7), f: C.cloud }, { d: cloud(330, 210, 0.45, 9), f: C.cloud }]} />
      <Drawn ink={p.ink} lw={6} sh={[...flower(150, 900, 14, C.flowerA), ...flower(1800, 940, 14, C.flowerB), ...flower(1180, 990, 12, C.flowerC)]} />
      <Shadow x={400} y={960} w={420} op={0.25} />
      <g transform={`rotate(${nod} 400 960)`}>
        <Cast src={images[2]} id="pb-girl-c" x={400} y={985} h={690} aspect={539 / 816} stand={<Girl x={400} y={975} h={720} pose="sit" t={t} ink={p.ink} />} />
      </g>
      {xs.map((x, i) => { const y = 560 + (i % 2 ? -70 : 0) + Math.sin(t * 2 + i) * 4, pp = pop(t, on(i)); if (pp[0] <= 0) return null;
        return <g key={i}>
          <g transform={popT(x, y + 60, pp)}><Shadow x={x} y={y + 88} w={110} op={0.2} /><Drawn ink={p.ink} lw={7} sh={mango(x, y, 1.05, i + 3)} /></g>
          <g transform={popT(x, y + 200, pop(t, on(i) + 0.12))}><text x={x} y={y + 200} textAnchor="middle" fontFamily={ROUND} fontWeight={700} fontSize={110} fill={p.accent} stroke={p.paper} strokeWidth={18} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>{i + 1}</text></g>
        </g>; })}
      <Words text={title} x={W / 2} y={150} size={96} t={t} on={0.2} p={p} />
      {/* the counting word, replaced at each pop; the total lands last and holds */}
      {t < done && count > 0 && <g transform={popT(1265, 1010, pop(t, on(count - 1) + 0.05, 0.45))}>
        <text x={1265} y={1010} textAnchor="middle" fontFamily={ROUND} fontWeight={700} fontSize={isIndic(word) ? 76 : 92} fill={p.ink} stroke={p.paper} strokeWidth={16} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>{capFirst(word)}</text></g>}
      {t >= done && <Words text={total} x={1265} y={1010} size={glyphs(total) > 22 ? 72 : 92} t={t} on={done} p={p} maxW={1100} per={0.14} />}
      <Paper />
    </Frame>
  );
};

export const PICTURE_BOOK_LOOKS: Look[] = [PICTURE_BOOK];
export const PICTURE_BOOK_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'picture-book/page-turn': PageTurn,
  'picture-book/walk-together': WalkTogether,
  'picture-book/wonder': Wonder,
  'picture-book/count-together': CountTogether,
};
