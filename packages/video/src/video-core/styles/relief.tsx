// Real relief for the 3D Map and 3D Scan scenes: an elevation grid (data/relief.ts) drawn by WebGL as a lit surface or
// as a cloud of points, under one perspective camera that the 2D overlay (labels, glowing data, leaders) shares through
// `project`. Shadows from a low sun are baked once per grid; everything is deterministic (no time inside the GPU, only
// the uniforms a scene passes for its frame).
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AbsoluteFill } from 'remotion';
import { W, H, clamp, lerp } from './shared.tsx';
import type { Grid } from './data/relief.ts';

// ---------------------------------------------------------------- the field

export type Field = { id: string; w: number; h: number; z: Float32Array; kmX: number; kmZ: number; west: number; east: number; north: number; south: number; min: number; max: number; credit: string; up: number };
const FIELDS = new Map<string, Field>();

/** Rows of differences: a signed byte, or 0x80 then the value as int16 little-endian (see data/relief.ts). */
const decode = (b64: string, w: number, h: number) => {
  const bin = atob(b64), out = new Float32Array(w * h); let i = 0;
  for (let r = 0; r < h; r++) {
    let prev = 0;
    for (let c = 0; c < w; c++) {
      const x = bin.charCodeAt(i++);
      if (x === 128) { const v = bin.charCodeAt(i) | (bin.charCodeAt(i + 1) << 8); i += 2; prev = v >= 32768 ? v - 65536 : v; } else prev += x > 127 ? x - 256 : x;
      out[r * w + c] = prev;
    }
  }
  return out;
};
/** Catmull-Rom weight. */
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));

/** The grid in kilometres (x east from the west edge, z south from the north edge). `up` > 1 resamples it smoothly
 *  (bicubic) so a coarse grid shades without facets; it adds no detail. */
export const fieldOf = (g: Grid, up = 1): Field => {
  const key = `${g.id}@${up}`, hit = FIELDS.get(key); if (hit) return hit;
  const w0 = g.w, h0 = g.h, src = decode(g.b64, w0, h0);
  const w = (w0 - 1) * up + 1, h = (h0 - 1) * up + 1, z = new Float32Array(w * h);
  const S = (i: number, j: number) => src[Math.min(h0 - 1, Math.max(0, j)) * w0 + Math.min(w0 - 1, Math.max(0, i))];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const fx = i / up, fy = j / up, ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy;
    if (up === 1) { z[j * w + i] = S(ix, iy); continue; }
    const row = (k: number) => cr(S(ix - 1, iy + k), S(ix, iy + k), S(ix + 1, iy + k), S(ix + 2, iy + k), ux);
    z[j * w + i] = cr(row(-1), row(0), row(1), row(2), uy);
  }
  // a resampled grid is softened by about one source cell, so coastlines follow the data instead of its cell squares
  if (up > 1) for (let pass = 0; pass < 3; pass++) for (const horiz of [true, false]) {
    const tmp = Float32Array.from(z), r = Math.ceil(up / 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let sum = 0, c = 0; for (let k = -r; k <= r; k++) { const ii = horiz ? Math.min(w - 1, Math.max(0, i + k)) : i, jj = horiz ? j : Math.min(h - 1, Math.max(0, j + k)); sum += tmp[jj * w + ii]; c++; } z[j * w + i] = sum / c; }
  }
  let min = Infinity, max = -Infinity; for (const v of z) { if (v < min) min = v; if (v > max) max = v; }
  const lat0 = (g.north + g.south) / 2;
  const f: Field = { id: g.id, w, h, z, kmX: (g.east - g.west) * 111.32 * Math.cos((lat0 * Math.PI) / 180), kmZ: (g.north - g.south) * 110.57, west: g.west, east: g.east, north: g.north, south: g.south, min, max, credit: g.credit, up };
  FIELDS.set(key, f); return f;
};
/** Longitude/latitude to field kilometres [x, z]. */
export const geo = (f: Field, lon: number, lat: number): [number, number] => [((lon - f.west) / (f.east - f.west)) * f.kmX, ((f.north - lat) / (f.north - f.south)) * f.kmZ];
/** Height in metres at field kilometres (bilinear). */
export const heightAt = (f: Field, x: number, z: number) => {
  const fx = clamp(x / f.kmX) * (f.w - 1), fz = clamp(z / f.kmZ) * (f.h - 1), i = Math.min(f.w - 2, Math.floor(fx)), j = Math.min(f.h - 2, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = f.z[j * f.w + i], b = f.z[j * f.w + i + 1], c = f.z[(j + 1) * f.w + i], d = f.z[(j + 1) * f.w + i + 1];
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
};

// ---------------------------------------------------------------- camera

export type Camera = { target: [number, number, number]; dist: number; /** deg, 0 = looking north */ yaw: number; /** deg above the horizon */ pitch: number; fov?: number };
type M4 = Float32Array;
const perspective = (fovy: number, aspect: number, n: number, f: number): M4 => { const t = 1 / Math.tan(fovy / 2), m = new Float32Array(16); m[0] = t / aspect; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; };
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lookAt = (eye: number[], at: number[], up: number[]): M4 => {
  const zA = norm(sub(eye, at)), xA = norm(cross(up, zA)), yA = cross(zA, xA), m = new Float32Array(16);
  m[0] = xA[0]; m[4] = xA[1]; m[8] = xA[2]; m[1] = yA[0]; m[5] = yA[1]; m[9] = yA[2]; m[2] = zA[0]; m[6] = zA[1]; m[10] = zA[2];
  m[12] = -dot(xA, eye); m[13] = -dot(yA, eye); m[14] = -dot(zA, eye); m[15] = 1; return m;
};
const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };

export type View = { vp: M4; eye: [number, number, number]; cam: Camera };
export const viewOf = (cam: Camera): View => {
  const yaw = (cam.yaw * Math.PI) / 180, p = (cam.pitch * Math.PI) / 180, [tx, ty, tz] = cam.target;
  const eye: [number, number, number] = [tx - Math.sin(yaw) * Math.cos(p) * cam.dist, ty + Math.sin(p) * cam.dist, tz + Math.cos(yaw) * Math.cos(p) * cam.dist];
  const up = cam.pitch > 89.5 ? [Math.sin(yaw), 0, -Math.cos(yaw)] : [0, 1, 0];
  const proj = perspective(((cam.fov ?? 34) * Math.PI) / 180, W / H, Math.max(0.05, cam.dist * 0.02), cam.dist * 40);
  return { vp: mul(proj, lookAt(eye, cam.target, up)), eye, cam };
};
/** World (km, y in km already exaggerated) to stage pixels [x, y] and clip w (depth); w <= 0 is behind the camera. */
export const project = (v: View, p: [number, number, number]): [number, number, number] => {
  const m = v.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [((x / w) * 0.5 + 0.5) * W, (1 - ((y / w) * 0.5 + 0.5)) * H, w];
};
/** A point on the ground (field km) with its height, exaggerated, projected. */
export const ground = (v: View, f: Field, exag: number, x: number, z: number, lift = 0, sea = true) => project(v, [x, ((sea ? Math.max(0, heightAt(f, x, z)) : heightAt(f, x, z)) / 1000) * exag + lift, z]);

// ---------------------------------------------------------------- baked light

/** Sun from `az` degrees (0 = north, 90 = east) at `alt` degrees. */
export const sunDir = (az: number, alt: number): [number, number, number] => { const a = (az * Math.PI) / 180, e = (alt * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
const BAKED = new Map<string, { pos: Float32Array; nrm: Float32Array; shade: Float32Array; idx: Uint32Array }>();
/** Vertices (x, h metres, z), normals of the exaggerated surface, a soft sun shadow (0 = shade, 1 = lit) and triangles. */
const bake = (f: Field, exag: number, sun: [number, number, number], sea: boolean) => {
  const key = `${f.id}@${f.up}|${exag}|${sun.map((v) => v.toFixed(3)).join(',')}|${sea}`, hit = BAKED.get(key); if (hit) return hit;
  const { w, h, z } = f, dx = f.kmX / (w - 1), dz = f.kmZ / (h - 1), Y = (i: number, j: number) => ((sea ? Math.max(0, z[j * w + i]) : z[j * w + i]) / 1000) * exag;
  const pos = new Float32Array(w * h * 3), nrm = new Float32Array(w * h * 3), shade = new Float32Array(w * h);
  const sl = Math.hypot(sun[0], sun[2]), sx = sun[0] / sl, sz = sun[2] / sl, tanE = sun[1] / sl, step = Math.min(dx, dz), maxY = (f.max / 1000) * exag;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, y0 = Y(i, j);
    pos[3 * k] = i * dx; pos[3 * k + 1] = z[k]; pos[3 * k + 2] = j * dz;
    const gx = (Y(Math.min(w - 1, i + 1), j) - Y(Math.max(0, i - 1), j)) / (dx * (Math.min(w - 1, i + 1) - Math.max(0, i - 1)));
    const gz = (Y(i, Math.min(h - 1, j + 1)) - Y(i, Math.max(0, j - 1))) / (dz * (Math.min(h - 1, j + 1) - Math.max(0, j - 1)));
    const n = norm([-gx, 1, -gz]); nrm[3 * k] = n[0]; nrm[3 * k + 1] = n[1]; nrm[3 * k + 2] = n[2];
    // march toward the sun; the largest overshoot (terrain above the ray) gives a soft edge
    let lit = 1;
    for (let s = 2; s < 400; s++) {
      const d = s * step, px = i * dx + sx * d, pz = j * dz + sz * d, ray = y0 + tanE * d + 0.004;
      if (px < 0 || pz < 0 || px > f.kmX || pz > f.kmZ || ray > maxY) break;
      const fx = px / dx, fz = pz / dz, ii = Math.min(w - 2, Math.floor(fx)), jj = Math.min(h - 2, Math.floor(fz)), u = fx - ii, v = fz - jj;
      const th = lerp(lerp(Y(ii, jj), Y(ii + 1, jj), u), lerp(Y(ii, jj + 1), Y(ii + 1, jj + 1), u), v);
      lit = Math.min(lit, clamp(1 - ((th - ray) / (d * 0.22 + 0.03))));
      if (lit <= 0) break;
    }
    shade[k] = lit;
  }
  const idx = new Uint32Array((w - 1) * (h - 1) * 6); let q = 0;
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const out = { pos, nrm, shade, idx }; BAKED.set(key, out); return out;
};

// ---------------------------------------------------------------- the GL drawing

const hex3 = (c: string): [number, number, number] => { const n = parseInt(c.replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/** One draw of the field. `surface` = lit terrain (colour ramp, sea by depth, or stone with contours), `points` = the
 *  cloud. Fronts and cuts are planes along `axis` (unit vector in x/z): the surface shows only where
 *  dot(xz, axis) < `front`, points brighten near it. */
export type Layer = {
  kind: 'surface' | 'points';
  /** land ramp low -> high (3 colours), or one stone colour */ land?: string[]; stone?: string; contour?: number;
  sea?: { shallow: string; deep: string } | null;
  /** points: height ramp low/mid/high, front glow colour, size in px at 1 km */ ramp?: string[]; frontColor?: string; size?: number;
  axis?: [number, number]; front?: number; band?: number; /** points ahead of the front: 0 hidden .. 1 shown */ ahead?: number;
  /** cut: hide where z > cutZ and x < cutX (the near side swept away) */ cutZ?: number; cutX?: number;
  /** points above this height (m) fade and lift away */ peel?: number;
  /** a window (field km) outside which the layer dims to `outside` */ win?: [number, number, number, number]; outside?: number;
  opacity?: number; dim?: number; grey?: number;
};
export type ReliefProps = { field: Field; view: View; exag: number; sun: [number, number, number]; layers: Layer[]; fog: string; fogNear?: number; fogFar?: number; bg?: string; scale?: number };

const VS = `#version 300 es
in vec3 aP; in vec3 aN; in float aS;
uniform mat4 uVP; uniform float uExag; uniform float uSea; uniform float uPt; uniform float uPeel; uniform vec3 uEye;
out vec3 vW; out vec3 vN; out float vS; out float vH; out float vLift;
void main(){
  float h = aP.y; float y = (uSea > .5 ? max(h, 0.) : h) / 1000. * uExag;
  float lift = uPeel > -9000. ? smoothstep(0., 60., h - uPeel) : 0.;
  vec3 w = vec3(aP.x, y + lift * 1.2, aP.z);
  vW = w; vN = aN; vS = aS; vH = h; vLift = lift;
  gl_Position = uVP * vec4(w, 1.);
  float d = distance(uEye, w);
  gl_PointSize = clamp(uPt / d, 1.2, 7.);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vS; in float vH; in float vLift;
uniform int uKind; uniform vec3 uSun; uniform vec3 uEye; uniform vec3 uFog; uniform float uFogN; uniform float uFogF;
uniform vec3 uL0; uniform vec3 uL1; uniform vec3 uL2; uniform float uMin; uniform float uMax; uniform int uStone; uniform vec3 uStoneC; uniform float uContour;
uniform int uHasSea; uniform vec3 uSeaS; uniform vec3 uSeaD;
uniform vec3 uR0; uniform vec3 uR1; uniform vec3 uR2; uniform vec3 uFrontC;
uniform vec2 uAxis; uniform float uFront; uniform float uBand; uniform float uAhead; uniform float uCutZ; uniform float uCutX;
uniform vec4 uWin; uniform float uOutside; uniform float uOpacity; uniform float uDim; uniform float uGrey; uniform vec2 uExt;
out vec4 o;
vec3 rampL(float t){ return t < .5 ? mix(uL0, uL1, t * 2.) : mix(uL1, uL2, t * 2. - 1.); }
vec3 rampP(float t){ return t < .5 ? mix(uR0, uR1, t * 2.) : mix(uR1, uR2, t * 2. - 1.); }
void main(){
  float along = dot(vW.xz, uAxis);
  if (vW.z > uCutZ && vW.x < uCutX) discard;
  float inWin = (vW.x >= uWin.x && vW.x <= uWin.z && vW.z >= uWin.y && vW.z <= uWin.w) ? 1. : uOutside;
  float edge = smoothstep(0., uExt.x * .035, min(min(vW.x, uExt.x - vW.x), min(vW.z, uExt.y - vW.z)));
  float dist = distance(uEye, vW);
  float fog = smoothstep(uFogN, uFogF, dist);
  vec3 n = normalize(vN);
  float diff = max(dot(n, uSun), 0.);
  vec3 c;
  if (uKind == 0) {
    if (along > uFront) discard;
    vec3 sunC = vec3(1.0, .86, .66), sky = vec3(.24, .30, .40);
    if (uStone == 1) {
      float l = .22 + .95 * diff * (.35 + .65 * vS);
      c = uStoneC * l;
      if (uContour > 0.) { float k = abs(fract(vH / uContour) - .5); float line = 1. - smoothstep(.0, .06, .5 - k); c *= 1. - .18 * line; }
      float seam = 1. - smoothstep(0., uBand, uFront - along); c = mix(c, uFrontC, seam * .9);
    } else {
      float t = clamp((vH - uMin) / max(1., uMax - uMin), 0., 1.);
      vec3 base = rampL(pow(t, .8));
      float slope = 1. - n.y;
      base = mix(base, base * vec3(.86, .8, .74), smoothstep(.15, .6, slope));
      c = base * (sky * .5 + sunC * 1.2 * diff * vS);
      if (uHasSea == 1) {
        float dep = clamp(-vH / 900., 0., 1.);
        vec3 sea = mix(uSeaS, uSeaD, pow(dep, .5)) * (.85 + .25 * diff * vS);
        c = mix(c, sea, smoothstep(8., -12., vH));
      }
    }
    if (uGrey > 0.) { float g = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(g), uGrey); }
    c *= inWin;
    c = mix(c, uFog, fog);
    c = mix(uFog, c, edge);
    o = vec4(c * uDim, uOpacity);
  } else {
    vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard;
    float t = clamp((vH - uMin) / max(1., uMax - uMin), 0., 1.);
    float shade = .45 + .75 * diff;
    vec3 base = rampP(t) * shade;
    float d = uFront - along;
    float a = d >= 0. ? 1. : uAhead;
    float seam = d >= 0. ? exp(-d / max(.001, uBand)) : 0.;
    vec3 col = mix(base, uFrontC, clamp(seam, 0., 1.));
    a *= 1. - vLift; a *= (1. - r * .6); a *= inWin; a *= 1. - fog * .85; a *= edge;
    o = vec4(col * (1. + seam * .8) * uDim, a * uOpacity);
  }
}`;

type GLState = { gl: WebGL2RenderingContext; prog: WebGLProgram; key: string; vao: WebGLVertexArrayObject; count: number; nV: number };
const compile = (gl: WebGL2RenderingContext) => {
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
  const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link'); return p;
};

/** The relief canvas. Draws synchronously on every frame (layout effect), so the frame is complete when Remotion
 *  takes it. `scale` sets the backing resolution against 1920x1080. */
export const Relief: React.FC<ReliefProps> = ({ field: f, view, exag, sun, layers, fog, fogNear = 1e9, fogFar = 2e9, bg, scale = 0.75 }) => {
  const ref = useRef<HTMLCanvasElement>(null), st = useRef<GLState | null>(null);
  const seaOn = layers.some((l) => l.kind === 'surface' && !!l.sea);
  const baked = useMemo(() => bake(f, exag, sun, seaOn), [f, exag, sun, seaOn]);
  useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    let s = st.current;
    if (!s) {
      const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: false });
      if (!gl) return;
      s = { gl, prog: compile(gl), key: '', vao: gl.createVertexArray()!, count: 0, nV: 0 }; st.current = s;
    }
    const { gl, prog } = s;
    const key = `${f.id}@${f.up}|${exag}|${sun.join(',')}|${seaOn}`;
    if (s.key !== key) {
      gl.bindVertexArray(s.vao);
      const buf = (data: Float32Array, loc: string, size: number) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, loc); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
      buf(baked.pos, 'aP', 3); buf(baked.nrm, 'aN', 3); buf(baked.shade, 'aS', 1);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, baked.idx, gl.STATIC_DRAW);
      s.count = baked.idx.length; s.nV = f.w * f.h; s.key = key;
    }
    gl.viewport(0, 0, cv.width, cv.height);
    const [br, bgc, bb] = hex3(bg ?? fog); gl.clearColor(br, bgc, bb, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog); gl.bindVertexArray(s.vao);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniformMatrix4fv(U('uVP'), false, view.vp); gl.uniform3fv(U('uEye'), view.eye); gl.uniform1f(U('uExag'), exag); gl.uniform3fv(U('uSun'), sun);
    gl.uniform3fv(U('uFog'), hex3(fog)); gl.uniform1f(U('uFogN'), fogNear); gl.uniform1f(U('uFogF'), fogFar);
    gl.uniform1f(U('uMin'), Math.max(0, f.min)); gl.uniform1f(U('uMax'), f.max); gl.uniform2f(U('uExt'), f.kmX, f.kmZ);
    for (const L of layers) {
      const pts = L.kind === 'points';
      gl.uniform1i(U('uKind'), pts ? 1 : 0); gl.uniform1f(U('uSea'), L.sea || seaOn ? 1 : 0);
      const land = L.land ?? ['#8c8a68', '#c9b48a', '#efe0bd'], ramp = L.ramp ?? ['#1f3f35', '#5c9a7a', '#dcefd6'];
      gl.uniform3fv(U('uL0'), hex3(land[0])); gl.uniform3fv(U('uL1'), hex3(land[1])); gl.uniform3fv(U('uL2'), hex3(land[2]));
      gl.uniform3fv(U('uR0'), hex3(ramp[0])); gl.uniform3fv(U('uR1'), hex3(ramp[1])); gl.uniform3fv(U('uR2'), hex3(ramp[2]));
      gl.uniform1i(U('uStone'), L.stone ? 1 : 0); gl.uniform3fv(U('uStoneC'), hex3(L.stone ?? '#bcb4a6')); gl.uniform1f(U('uContour'), L.contour ?? 0);
      gl.uniform1i(U('uHasSea'), L.sea ? 1 : 0); gl.uniform3fv(U('uSeaS'), hex3(L.sea?.shallow ?? '#215a5a')); gl.uniform3fv(U('uSeaD'), hex3(L.sea?.deep ?? '#0d2130'));
      gl.uniform3fv(U('uFrontC'), hex3(L.frontColor ?? '#d6fff1'));
      gl.uniform2fv(U('uAxis'), L.axis ?? [1, 0]); gl.uniform1f(U('uFront'), L.front ?? 1e9); gl.uniform1f(U('uBand'), L.band ?? 0.4); gl.uniform1f(U('uAhead'), L.ahead ?? 1);
      gl.uniform1f(U('uCutZ'), L.cutZ ?? 1e9); gl.uniform1f(U('uCutX'), L.cutX ?? -1e9); gl.uniform1f(U('uPeel'), L.peel ?? -1e4);
      gl.uniform4fv(U('uWin'), L.win ?? [-1e9, -1e9, 1e9, 1e9]); gl.uniform1f(U('uOutside'), L.outside ?? 1);
      gl.uniform1f(U('uOpacity'), L.opacity ?? 1); gl.uniform1f(U('uDim'), L.dim ?? 1); gl.uniform1f(U('uGrey'), L.grey ?? 0);
      gl.uniform1f(U('uPt'), (L.size ?? 3) * (cv.width / W));
      if (pts) {
        gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, s.nV);
      } else {
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
        if ((L.opacity ?? 1) < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
        gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, 0);
      }
    }
    gl.finish();
  });
  return <AbsoluteFill><canvas ref={ref} width={Math.round(W * scale)} height={Math.round(H * scale)} style={{ width: '100%', height: '100%' }} /></AbsoluteFill>;
};

/** A path through projected points (skips points behind the camera). */
export const pathOf = (pts: Array<[number, number, number]>) => { let d = '', pen = false; for (const [x, y, w] of pts) { if (w <= 0) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `; pen = true; } return d.trim(); };
/** Cumulative lengths of a polyline in field km. */
export const lengths = (pts: Array<[number, number]>) => pts.reduce<number[]>((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); return a; }, []);
/** The part of a polyline up to distance `d` (km), with the head point last. */
export const upTo = (pts: Array<[number, number]>, d: number): Array<[number, number]> => {
  const L = lengths(pts), out: Array<[number, number]> = [pts[0]];
  for (let i = 1; i < pts.length; i++) { if (L[i] <= d) { out.push(pts[i]); continue; } const u = (d - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]); break; }
  return out;
};

/** A valley floor traced from the grid: walk the straight line between two ends (fractions of the field) and keep the
 *  lowest point across the valley at each step (a small penalty keeps it from jumping), then smooth. Field km. */
const TRACES = new Map<string, Array<[number, number]>>();
export const traceValley = (f: Field, A: [number, number], B: [number, number], n = 60) => {
  const key = `${f.id}|${A}|${B}|${n}`, hit = TRACES.get(key); if (hit) return hit;
  const a: [number, number] = [A[0] * f.kmX, A[1] * f.kmZ], b: [number, number] = [B[0] * f.kmX, B[1] * f.kmZ];
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), px = -dz / L, pz = dx / L, raw: Array<[number, number]> = [];
  let off = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, cx = a[0] + dx * u, cz = a[1] + dz * u;
    let best = Infinity, bo = off;
    for (let k = -6; k <= 6; k++) { const o = off + k * 0.1; if (Math.abs(o) > 1.6) continue; const hgt = heightAt(f, cx + px * o, cz + pz * o) + Math.abs(k) * 1.5; if (hgt < best) { best = hgt; bo = o; } }
    off = bo; raw.push([cx + px * off, cz + pz * off]);
  }
  const out = raw.map((_, i) => { let sx = 0, sz = 0, c = 0; for (let k = -3; k <= 3; k++) { const q = raw[Math.min(raw.length - 1, Math.max(0, i + k))]; sx += q[0]; sz += q[1]; c++; } return [sx / c, sz / c] as [number, number]; });
  TRACES.set(key, out); return out;
};
