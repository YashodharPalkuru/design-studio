// Real map, rendered frame by frame: MapLibre GL + OpenStreetMap vector tiles (OpenFreeMap, no key) in a Monodot dark style.
// Licence ODbL: OSM_ATTRIBUTION is drawn on screen and goes in the video description.
// Frame-exact: each frame sets the camera with jumpTo and holds the render (delayRender) until the map is idle.
// maplibre-gl is imported lazily in the browser, so Node can import this module.
// Needs the MapLibre worker at public/<workerPath> (copy node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs there).
import React, { useEffect, useRef, useState } from 'react';
import { continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useVideo, useEnter, useProgress, useSpring, type At, tokens } from '../video-core/index.ts';
import { Phone } from './device.tsx';
import { mapStyle, metersPerPixel, OSM_ATTRIBUTION, phoneGeometry, type MapPalette } from './geo.ts';
import { clamp, frameOf, Stage, STAGE } from './kit.tsx';

export type MapCamera = { center: [number, number]; zoom: number; bearing?: number; pitch?: number };

/** A MapLibre map sized to its box, with the camera set every frame. */
export function MonoMap({ width, height, camera, workerPath = 'vendor/maplibre/maplibre-gl-worker.mjs', colors }: { width: number; height: number; camera: MapCamera; workerPath?: string; /** Map palette (default Monodot dark greys). */ colors?: Partial<MapPalette> }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [boot] = useState(() => delayRender('map: load style and tiles', { timeoutInMilliseconds: 60000 }));
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod: any = await import('maplibre-gl');
      const maplibre = mod.default ?? mod;
      maplibre.setWorkerUrl(new URL(staticFile(workerPath), window.location.href).href);
      if (cancelled || !ref.current) return;
      const map = new maplibre.Map({
        container: ref.current, style: mapStyle({ colors }) as any, center: camera.center, zoom: camera.zoom, bearing: camera.bearing ?? 0, pitch: camera.pitch ?? 0,
        interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
      } as any);
      mapRef.current = map;
      let booted = false;
      const release = () => { if (!booted) { booted = true; setReady(true); continueRender(boot); } };
      map.once('idle', release);
      map.on('error', (e: any) => { console.error('[map]', e?.error?.message ?? e); release(); });
    })();
    return () => { cancelled = true; mapRef.current?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = `${camera.center.join(',')}|${camera.zoom}|${camera.bearing ?? 0}|${camera.pitch ?? 0}`;
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const h = delayRender('map: frame', { timeoutInMilliseconds: 60000 });
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(h); } };
    map.jumpTo({ center: camera.center, zoom: camera.zoom, bearing: camera.bearing ?? 0, pitch: camera.pitch ?? 0 });
    map.once('idle', finish);
    map.triggerRepaint();
    const tm = setTimeout(finish, 20000); // never hang a render on one slow tile
    return () => clearTimeout(tm);
  }, [key, ready]);
  return <div ref={ref} style={{ position: 'absolute', left: 0, top: 0, width, height }} />;
}

export type MapPhoneProps = {
  /** [longitude, latitude] of the user. Default: a generic US downtown street grid (Chicago Loop). */
  center?: [number, number];
  zoomFrom?: number; zoomTo?: number;
  /** Accuracy ring radius in metres (drawn to scale). */
  accuracy?: number; accuracyAt?: At;
  dotAt?: At;
  big?: string; bigAt?: At;
  sub?: string; subAt?: At;
  /** The dot slides away (drift) at `at`, by dx/dy screen px, with a red label. */
  drift?: { at: At; dx: number; dy: number; label?: string };
  /** Signals arrive from the sky. */
  listenAt?: At;
  /** An outgoing signal leaves the phone, then gets crossed out ("it never sends"). */
  sendAt?: At; crossAt?: At;
  at?: At;
  /** Scene length in frames for the slow camera (default: the composition's). */
  dur?: number;
  workerPath?: string;
  /** Street-map palette (default Monodot dark greys). */
  mapColors?: Partial<MapPalette>;
};

/** Hero device shot: a big generic phone, whole in frame, showing a real street map with the red location dot. */
export function MapPhone({ center = [-87.6278, 41.8819], zoomFrom = 15.2, zoomTo = 16.4, accuracy, accuracyAt, dotAt, big, bigAt, sub, subAt, drift, listenAt, sendAt, crossAt, at, dur, workerPath, mapColors }: MapPhoneProps) {
  const t = useVideo(); const c = t.c;
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const D = dur ?? durationInFrames;
  const start = frameOf(t, at, 0);
  const dotF = frameOf(t, dotAt, start + 12);
  const PW = 460, PH = 950, PX = 330, PY = 65; // whole phone in frame, big
  const { sw: SW, sh: SH } = phoneGeometry(PW, PH);
  const enter = useProgress(start, tokens.motion.duration.slow);
  const p = interpolate(f, [0, Math.max(1, D)], [0, 1], { ...clamp, easing: t.ease.draw });
  const zoom = zoomFrom + (zoomTo - zoomFrom) * p;
  const bearing = -6 + 12 * p; // slow continuous camera: motion in every frame
  const dK = useSpring(dotF, 'pop');
  const driftF = drift ? frameOf(t, drift.at, start) : 0;
  const dp = drift ? interpolate(f, [driftF, driftF + t.ms(2500)], [0, 1], { ...clamp, easing: t.ease.draw }) : 0;
  const cx = SW / 2 + (drift ? drift.dx * dp : 0), cy = SH / 2 + (drift ? drift.dy * dp : 0);
  const pulse = ((((f - dotF) % 45) + 45) % 45) / 45;
  const accR = accuracy ? accuracy / metersPerPixel(center[1], zoom) : 0;
  const accF = frameOf(t, accuracyAt, dotF + 10);
  const accK = accuracy ? interpolate(f, [accF, accF + 18], [0, 1], { ...clamp, easing: t.ease.enter }) : 0;
  const bigK = useEnter(frameOf(t, bigAt, start + 20));
  const subK = useEnter(frameOf(t, subAt, start + 30));
  return (
    <Stage>
      <div style={{ opacity: enter, transform: `translateY(${(1 - enter) * 60}px)` }}>
        <Phone x={PX} y={PY} w={PW} h={PH}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH }}>
            <MonoMap width={SW} height={SH} camera={{ center, zoom, bearing }} workerPath={workerPath} colors={mapColors} />
          </div>
          <svg width={SW} height={SH} style={{ position: 'absolute', left: 0, top: 0 }}>
            {accR > 0 ? <circle cx={SW / 2} cy={SH / 2} r={accR * accK} fill={c.accent} fillOpacity={0.16} stroke={c.accent} strokeOpacity={0.7} strokeWidth={2} /> : null}
            {drift && dp > 0 ? <line x1={SW / 2} y1={SH / 2} x2={cx} y2={cy} stroke={c.accent} strokeWidth={5} strokeDasharray="4 12" strokeLinecap="round" /> : null}
            {f > dotF ? <circle cx={cx} cy={cy} r={16 + pulse * 46} fill="none" stroke={c.accent} strokeWidth={3} opacity={1 - pulse} /> : null}
            <circle cx={cx} cy={cy} r={17 * dK} fill={c.accent} stroke="#fff" strokeWidth={5} />
          </svg>
          <div style={{ position: 'absolute', right: 18, bottom: 26, fontFamily: t.font.sans, fontSize: 13, color: 'rgba(255,255,255,.55)' }}>{OSM_ATTRIBUTION}</div>
        </Phone>
      </div>
      {listenAt !== undefined ? <Incoming x={PX + PW - 30} y={PY + 120} start={frameOf(t, listenAt, start)} /> : null}
      {sendAt !== undefined ? <Outgoing x={PX + PW + 10} y={PY + 160} sendAt={frameOf(t, sendAt, start)} crossAt={crossAt === undefined ? undefined : frameOf(t, crossAt, start)} /> : null}
      {big ? <div style={{ position: 'absolute', left: 980, right: STAGE.margin, top: 380, fontFamily: t.font.sans, fontWeight: 500, fontSize: 112, letterSpacing: '-0.035em', lineHeight: 1.02, color: c.ink, ...bigK }}>{big}</div> : null}
      {sub ? <div style={{ position: 'absolute', left: 980, right: STAGE.margin, top: 640, ...t.text('labelS'), fontSize: 30, color: c.ink2, ...subK }}>{sub}</div> : null}
      {drift?.label ? <div style={{ position: 'absolute', left: Math.min(PX + cx + 60, 1500), top: PY + cy - 20, ...t.text('labelS'), fontSize: 30, color: c.accentText, opacity: dp }}>{drift.label}</div> : null}
    </Stage>
  );
}

/** Signals arriving at the phone from the sky (top right): three staggered wave trains. */
function Incoming({ x, y, start }: { x: number; y: number; start: number }) {
  const t = useVideo(); const f = useCurrentFrame();
  const src = [[1460, -40], [1800, 140], [1180, -60]];
  return (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: 'absolute', inset: 0 }}>
      {src.map(([sx, sy], i) => {
        const p = interpolate(f, [start + i * 6, start + i * 6 + 30], [0, 1], clamp);
        return [0, 1, 2].map((k) => {
          const q = ((f - start - i * 6 - k * 10) % 30 + 30) % 30 / 30;
          if (p <= 0) return null;
          return <circle key={`${i}-${k}`} cx={sx + (x - sx) * q} cy={sy + (y + i * 30 - sy) * q} r={6} fill={i === 0 ? t.c.accent : t.c.ink2} opacity={p * (1 - q * 0.6)} />;
        });
      })}
    </svg>
  );
}

/** A signal that would leave the phone, crossed out in red. */
function Outgoing({ x, y, sendAt, crossAt }: { x: number; y: number; sendAt: number; crossAt?: number }) {
  const t = useVideo(); const f = useCurrentFrame();
  const ex = x + 300, ey = y - 150;
  const k = crossAt === undefined ? 0 : interpolate(f, [crossAt, crossAt + 10], [0, 1], clamp);
  const mx = (x + ex) / 2, my = (y + ey) / 2;
  const d = useProgress(sendAt, tokens.motion.duration.draw, 'draw');
  const tx = x + (ex - x) * d, ty = y + (ey - y) * d, a = Math.atan2(ey - y, ex - x), hs = 22;
  return (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: 'absolute', inset: 0 }}>
      {d > 0 ? (
        <g stroke={t.c.ink2} strokeWidth={tokens.stroke.base} strokeLinecap="round" fill="none">
          <line x1={x} y1={y} x2={tx} y2={ty} />
          <polyline points={`${tx - hs * Math.cos(a - 0.5)},${ty - hs * Math.sin(a - 0.5)} ${tx},${ty} ${tx - hs * Math.cos(a + 0.5)},${ty - hs * Math.sin(a + 0.5)}`} />
        </g>
      ) : null}
      {k > 0 ? (
          <g stroke={t.c.accentText} strokeWidth={10} strokeLinecap="round">
            <line x1={mx - 40 * k} y1={my - 40 * k} x2={mx + 40 * k} y2={my + 40 * k} />
            <line x1={mx + 40 * k} y1={my - 40 * k} x2={mx - 40 * k} y2={my + 40 * k} />
          </g>
      ) : null}
    </svg>
  );
}
