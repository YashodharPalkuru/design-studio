// Music School: a painted picture of a village singing class, with the voice's notes over the sky and the song's words on
// the stone below. The picture is given (`images`): first the whole scene, then see-through layers that fit on top of it
// (the teacher's mouth half open and wide open, her hand, the children's mouths). They come and go with the voice.
import React, { useMemo } from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { W, H, clamp, inOut, back, lerp, rnd, type Look, type SceneProps } from './shared.tsx';
import { Canvas, EN, glow, layer, Letter, Letters, Lyric, TAU, TE, useSong } from './song-canvas.tsx';
import { ENGLISH, TELUGU, type Score, type Song, type SongAbout } from './song-notes.ts';

export const MUSIC_SCHOOL: Look = { id: 'music-school', title: 'Music School', palette: { ground: '#2a1020', ground2: '#7a3b2a', ink: '#fff8e8', paper: '#ffd890', accent: '#ffb040', dim: '#e9c9a0' }, fonts: { display: TE, text: EN, mono: EN }, feel: { ease: 'in-out', maxSpeed: 430 } };

const EDGE = { stroke: 'rgba(30,8,22,.78)', strokeLinejoin: 'round' as const, paintOrder: 'stroke' as const };

type Stage = NonNullable<SceneProps['stage']>;
const NOBODY: Stage = { seats: [], lamps: [] };
/** Everyone sways a little from the waist: a soft map of who moves (red = the teacher, green = the children, neighbours opposite ways). */
const swayMap = (seats: Stage['seats']) => layer(`sway ${seats.join()}`, W / 4, H / 4, (q) => {
  const w = W / 4, h = H / 4, d = q.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0;
    seats.forEach(([sx, sy, tall], i) => { const up = (sy - y * 4) / tall, side = (x * 4 - sx) / (tall * 0.42), v = Math.exp(-side * side) * (up <= 0 ? 0 : up < 0.8 ? up / 0.8 : Math.max(0, 1 - (up - 1.05) * 2.2 > 1 ? 1 : 1 - (up - 1.05) * 2.2)); if (i === 0) r += v; else g += v * (i % 2 ? 1 : -0.7); });
    const k = (y * w + x) * 4; d.data[k] = 128 + 120 * clamp(r); d.data[k + 1] = 128 + 120 * clamp(g, -1, 1); d.data[k + 2] = 128; d.data[k + 3] = 255;
  }
  q.putImageData(d, 0, 0);
}).toDataURL();
/** The class: the camera breathes slowly on the song's clock, so a cut does not jump. */
const Class: React.FC<{ images?: string[]; stage?: Stage; song?: Song; t: number; sc?: Score; dim?: number }> = ({ images = [], stage = NOBODY, song, t, sc, dim = 0 }) => {
  const [scene, half, wide, hand, children] = images, z = 1.03 + 0.02 * Math.sin(t * 0.13 - 1.2), x = 10 * Math.sin(t * 0.09), y = 4 * Math.sin(t * 0.11 + 2);
  const map = useMemo(() => (stage.seats.length ? swayMap(stage.seats) : ''), [stage]);
  // how open her mouth is: the voice's loudness while a note sounds, closing a little where one note meets the next
  const now = sc?.notes[sc.at(t)], in_ = now ? t - now.t : 0, live = !!now && in_ < now.d + 0.06;
  const m = live && sc && now ? clamp((sc.loud(t) - 0.08) / 0.42) * (0.55 + 0.45 * Math.sin(Math.PI * clamp(in_ / Math.min(now.d, 0.5), 0.12, 0.88))) : 0;
  // her hand opens for the high notes, and stays long enough to be seen
  const high = (at: number) => !!sc?.notes.some((n) => n.semi >= 9 && at > n.t - 0.35 && at < n.t + Math.max(n.d, 1.1) + 0.5);
  let up = 0; for (let i = -4; i <= 4; i++) up += high(t + i * 0.035) ? 1 / 9 : 0;
  // the children join in when a line comes round again
  const k = song?.lyrics?.findIndex((l) => t >= l.from && t < l.to) ?? -1, again = k > 0 && song!.lyrics!.slice(0, k).some((l) => l.te === song!.lyrics![k].te);
  const of = [1, clamp(m * 2.4), clamp(m * 2.2 - 0.9), inOut(up), again ? clamp(m * 1.8) : 0];
  const beat = (a: number, b: number) => Math.sin(t * a) * 0.7 + Math.sin(t * b + 1) * 0.3;
  return (
    <AbsoluteFill style={{ background: '#2a1020', transform: `translate(${x}px, ${y}px) scale(${z})` }}>
      {map && <svg width={0} height={0} style={{ position: 'absolute' }}><filter id="sway" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB" filterUnits="objectBoundingBox">
        <feImage href={map} x="0" y="0" width={W} height={H} preserveAspectRatio="none" result="who" />
        <feDisplacementMap in="SourceGraphic" in2="who" scale={11 * beat(1.15, 0.47)} xChannelSelector="R" yChannelSelector="B" result="one" />
        <feDisplacementMap in="one" in2="who" scale={8 * beat(1.5, 0.71)} xChannelSelector="G" yChannelSelector="B" />
      </filter></svg>}
      <AbsoluteFill style={{ filter: map ? 'url(#sway)' : undefined }}>
        {[scene, half, wide, hand, children].map((src, i) => src && <Img key={i} src={src} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: of[i] }} />)}
      </AbsoluteFill>
      <Canvas draw={(c) => stage.lamps.forEach(([lx, ly], i) => { const f = 0.8 + 0.12 * Math.sin(t * 11 + i * 2) + 0.08 * Math.sin(t * 17.3 + i); glow(c, lx, ly, 110 * f, '#ffb040', 0.32 * f); glow(c, lx, ly, 20 * f, '#fff0b8', 0.6 * f); })} />
      {dim > 0 && <AbsoluteFill style={{ background: `rgba(26,8,20,${dim})` }} />}
    </AbsoluteFill>
  );
};
/** Darker above for the notes, darker below for the words. */
const Shade: React.FC<{ op?: number }> = ({ op = 1 }) => <AbsoluteFill style={{ opacity: op, background: 'linear-gradient(180deg, rgba(38,12,58,.74) 0, rgba(38,12,58,.5) 260px, rgba(38,12,58,0) 470px), linear-gradient(0deg, rgba(26,8,16,.88) 0, rgba(26,8,16,.62) 150px, rgba(26,8,16,0) 300px)' }} />;
/** Dust in the light and falling flower petals. */
const air = (c: CanvasRenderingContext2D, t: number) => {
  for (let i = 0; i < 34; i++) { const x = ((((rnd(i) * W + t * (6 + rnd(i + 5) * 10)) % (W + 40)) + W + 40) % (W + 40)) - 20, y = 300 + rnd(i + 9) * 620 + 26 * Math.sin(t * 0.5 + i); glow(c, x, y, 7 + rnd(i + 3) * 9, '#ffe2a0', 0.25 + 0.25 * Math.sin(t * 1.3 + i * 2)); }
  for (let i = 0; i < 9; i++) {
    const life = (100 + t * (0.055 + rnd(i) * 0.03) + rnd(i + 60)) % 1, x = rnd(i + 20 + Math.floor(t * 0.06 + rnd(i + 60))) * W + 90 * Math.sin(t * 0.7 + i), y = -40 + life * (H + 80);
    c.save(); c.translate(x, y); c.rotate(t * 0.8 + i); c.globalAlpha = 0.75 * Math.sin(Math.PI * life); c.fillStyle = i % 2 ? '#f7a02c' : '#fbe3ea'; c.beginPath(); c.ellipse(0, 0, 9, 4.5 + 2 * Math.sin(t * 2 + i), 0, 0, TAU); c.fill(); c.restore();
  }
};

/** The notes run right to left over the sky, faster when they are quick. */
const stave = (sc: Score) => {
  const short = [...sc.notes.map((n) => n.d)].sort((a, b) => a - b)[Math.floor(sc.notes.length * 0.2)] ?? 0.5;
  const speed = clamp(125 / Math.max(short, 0.1), 250, 430), step = Math.min(24, 166 / Math.max(1, sc.hi - sc.lo));
  return { now: W / 2, x: (at: number, t: number) => W / 2 + (at - t) * speed, y: (semi: number) => 318 - (semi - sc.lo) * step, speed };
};
const ClassSings: React.FC<SceneProps> = ({ song: given, images, stage, at }) => {
  const { song, score: sc, t, letters } = useSong(given, at), s = useMemo(() => stave(sc), [sc]);
  const k = sc.at(t), loud = sc.loud(t), first = sc.notes[0]?.t ?? 0;
  return (
    <AbsoluteFill>
      <Class images={images} stage={stage} song={song} t={t} sc={sc} />
      <Shade />
      <Canvas draw={(c) => {
        air(c, t); c.lineCap = 'round'; c.lineJoin = 'round';
        const path = (a: number, b: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = a; x <= b; x += 0.016) c.lineTo(s.x(x, t), s.y(sc.pitch(x))); c.stroke(); };
        const a = Math.max(first + 0.05, t - 4.2), b = Math.min(t, sc.end);
        if (b > a) { path(a, b, 26, 'rgba(255,170,70,.18)'); path(a, b, 14, 'rgba(255,196,96,.4)'); path(a, b, 6, '#fff3cf'); }
        c.fillStyle = 'rgba(255,240,215,.5)'; for (let x = Math.max(t, first + 0.05); x < Math.min(t + 4, sc.end); x += 0.07) { c.beginPath(); c.arc(s.x(x, t), s.y(sc.pitch(x)), 2.4, 0, TAU); c.fill(); }
        if (t > first && t < sc.end) { const y = s.y(sc.pitch(t)); glow(c, s.now, y, 46 + 60 * loud, '#ffd27a', 0.9); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.now, y, 11 + 5 * loud, 0, TAU); c.fill(); }
      }} />
      <Letters>
        {sc.notes.map((n, i) => {
          const x = s.x(n.t + Math.min(n.d, 0.62) / 2, t); const edge = clamp((Math.min(x, W - x) - 60) / 90); if (!edge) return null; // letters fade at the sides, none is cut
          const room = Math.min(1, (n.d * s.speed) / 112), now = i === k && t < n.t + n.d, past = t >= n.t;
          const size = now ? lerp(76, 112, back((t - n.t) / 0.3)) * lerp(0.75, 1, room) : (past ? 88 : 76) * room;
          return <Letter key={i} note={n} op={edge} x={x} y={s.y(n.semi) - 34} size={size} letters={letters} fill={now ? '#ffffff' : past ? '#ffe9c4' : 'rgba(255,238,215,.5)'} small={{ y: s.y(n.semi) + 50, size: now ? 42 : 40 * Math.max(0.72, room), fill: now ? '#ffffff' : past ? '#ffd79a' : 'rgba(255,226,180,.5)' }} />;
        })}
        <Lyric song={song} t={t} y={944} />
      </Letters>
    </AbsoluteFill>
  );
};

/** The song before it is sung: its name, its raga with the scale lit note by note, then the rest. `parts` of the time are fixed in seconds. */
export const ABOUT = { raga: 4, scale: 5.2, step: 0.42, more: 12.6, end: 19 };
const Text: React.FC<{ y: number; size: number; fill?: string; font?: string; op?: number; x?: number; anchor?: 'start' | 'middle' | 'end'; children: React.ReactNode }> = ({ y, size, fill = '#fff8e8', font = EN, op = 1, x = W / 2, anchor = 'middle', children }) => <text x={x} y={y} textAnchor={anchor} fontFamily={font} fontSize={size} fill={fill} opacity={op} strokeWidth={size * 0.1} {...EDGE}>{children}</text>;
const Scale: React.FC<{ name: { te: string; en: string }; notes: SongAbout['up']; y: number; u: number }> = ({ name, notes, y, u }) => (
  <g>
    <Text x={300} y={y - 6} size={58} font={TE} anchor="start" fill="#ffd890" op={clamp(u * 4 + 1.6)}>{name.te}</Text><Text x={300} y={y + 44} size={40} anchor="start" fill="#e9c9a0" op={clamp(u * 4 + 1.6)}>{name.en}</Text>
    {notes.map((n, i) => {
      const age = u - i * ABOUT.step, lit = age >= 0, now = lit && age < ABOUT.step, x = 720 + i * 128;
      return <g key={i} opacity={lit ? 1 : 0.35}>
        {now && <circle cx={x} cy={y - 10} r={74} fill="rgba(255,176,64,.42)" />}
        <Text x={x} y={y + 10} size={now ? 92 * back(age / 0.25) : 78} font={TE} fill={now ? '#ffffff' : '#ffe9c4'}>{TELUGU[n.n]}</Text>
        {n.step && <Text x={x + 48} y={y + 26} size={40} fill="#ffd890">{n.step}</Text>}
        {!!n.oct && <circle cx={x} cy={y - 74} r={6} fill="#ffe9c4" />}
        <Text x={x} y={y + 66} size={40} fill="#ffd79a">{ENGLISH[n.n]}</Text>
      </g>;
    })}
  </g>
);
const AboutSong: React.FC<SceneProps> = ({ song: given, images, stage, at }) => {
  const { song, u } = useSong(given, at), a: SongAbout = song.about ?? DEMO_ABOUT;
  const on = (from: number, to: number) => clamp((u - from) / 0.6) * clamp((to - u) / 0.5), one = on(0.3, ABOUT.raga), two = on(ABOUT.raga, ABOUT.more), three = on(ABOUT.more, ABOUT.end), down = a.up.length * ABOUT.step + 0.4;
  return (
    <AbsoluteFill>
      <Class images={images} stage={stage} t={u - ABOUT.end} dim={0.76 * inOut((u + 0.2) / 1.2) * inOut((ABOUT.end - u) / 0.9)} />
      <Shade op={inOut((u - ABOUT.end + 1) / 0.9)} />
      <Canvas draw={(c) => air(c, u - ABOUT.end)} />
      <Letters>
        {one > 0 && <g opacity={one}><Text y={520} size={176} font={TE}>{a.title.te}</Text><Text y={640} size={84} fill="#ffd890">{a.title.en}</Text><Text y={730} size={50} fill="#f3dcc0">{a.kind}</Text></g>}
        {two > 0 && <g opacity={two}>
          <Text y={150} size={46} fill="#ffd890">రాగం · Raga</Text><Text y={290} size={140} font={TE}>{a.raga.te}</Text><Text y={376} size={66} fill="#ffe9c4">{a.raga.en}</Text><Text y={446} size={46} fill="#e9c9a0">{a.raga.note}</Text>
          <Scale name={{ te: 'ఆరోహణ', en: 'Going up' }} notes={a.up} y={620} u={u - ABOUT.scale} /><Scale name={{ te: 'అవరోహణ', en: 'Coming down' }} notes={a.down} y={840} u={u - ABOUT.scale - down} />
        </g>}
        {three > 0 && <g opacity={three}>
          <Text y={190} size={92} font={TE}>{a.title.te}</Text>
          {a.rows.map((r, i) => { const op = clamp((u - ABOUT.more - 0.3 - i * 0.45) / 0.4), y = 330 + i * 150; return <g key={i} opacity={op}>
            <Text x={620} y={y} size={52} font={TE} anchor="end" fill="#ffd890">{r.te}</Text><Text x={620} y={y + 50} size={40} anchor="end" fill="#e9c9a0">{r.en}</Text>
            <Text x={690} y={y} size={54} anchor="start">{r.value[0]}</Text>{r.value[1] && <Text x={690} y={y + 54} size={42} anchor="start" fill="#f3dcc0">{r.value[1]}</Text>}
          </g>; })}
        </g>}
      </Letters>
    </AbsoluteFill>
  );
};
const DEMO_ABOUT: SongAbout = { title: { te: 'మోహన', en: 'Mohana' }, kind: 'A raga of five notes', raga: { te: 'మోహన', en: 'Mohana', note: 'Five notes' }, up: [{ n: 'S', oct: 0 }, { n: 'R', oct: 0, step: '2' }, { n: 'G', oct: 0, step: '3' }, { n: 'P', oct: 0 }, { n: 'D', oct: 0, step: '2' }, { n: 'S', oct: 1 }], down: [{ n: 'S', oct: 1 }, { n: 'D', oct: 0, step: '2' }, { n: 'P', oct: 0 }, { n: 'G', oct: 0, step: '3' }, { n: 'R', oct: 0, step: '2' }, { n: 'S', oct: 0 }], rows: [] };

export const SCHOOL_LOOKS: Look[] = [MUSIC_SCHOOL];
export const SCHOOL_COMPONENTS: Record<string, React.FC<SceneProps>> = {
  'music-school/class-sings': ClassSings,
  'music-school/about-song': AboutSong,
};
