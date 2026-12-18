// Video kit object + icon library. Original line art, drawn in code on a 48 × 48 grid (live area 4–44).
// One style: round caps and joins, no fills except small dots, stroke 3 at 48 px (scales with size), one optional
// red part per icon. Pure data, so tests and the SVG exporter can read it without React.
import { color } from '../tokens.ts';
//
// Part syntax (one SVG element per string):
//   "M …"            path            "c cx cy r"        circle      "e cx cy rx ry"   ellipse
//   "r x y w h [rx]" rect            "d cx cy"          small filled dot
//   prefix "!"  = accent (red);  prefix "*" = filled;  prefix "{transform}" = SVG transform, e.g. "{rotate(120 24 24)}"

export const CATEGORIES = ['electronics', 'computing', 'mechanical', 'civil', 'energy', 'transport', 'science', 'data'] as const;
export type Category = (typeof CATEGORIES)[number];
export type IconDef = { cat: Category; parts: string[] };

const f = (n: number) => Math.round(n * 100) / 100;
/** Spur gear outline: n teeth between radii rIn and rOut. */
export function gear(cx: number, cy: number, rIn: number, rOut: number, n: number) {
  const pts: string[] = []; const step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    const seq: Array<[number, number]> = [[a - step * 0.28, rIn], [a - step * 0.16, rOut], [a + step * 0.16, rOut], [a + step * 0.28, rIn]];
    for (const [ang, r] of seq) pts.push(`${f(cx + Math.cos(ang) * r)} ${f(cy + Math.sin(ang) * r)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}
/** Saw blade: n hooked teeth. */
function sawBlade(cx: number, cy: number, rIn: number, rOut: number, n: number) {
  const pts: string[] = []; const step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * step;
    pts.push(`${f(cx + Math.cos(a) * rIn)} ${f(cy + Math.sin(a) * rIn)}`, `${f(cx + Math.cos(a + step * 0.75) * rOut)} ${f(cy + Math.sin(a + step * 0.75) * rOut)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}
const ring = (cx: number, cy: number, r: number, n: number, rr: number, pre = '') =>
  Array.from({ length: n }, (_, i) => `${pre}c ${f(cx + Math.cos((i / n) * Math.PI * 2) * r)} ${f(cy + Math.sin((i / n) * Math.PI * 2) * r)} ${rr}`);
const blade = 'M 24 21 C 19 16 19 8 23 6 C 28 6 29 14 26 21';
const turbineBlade = 'M 24 15 C 21 11 22 6.5 25 5 C 27 8 27 12 24 15';
const fanBlade = 'M 24 18.5 C 20 15 20 10 23 8 C 27 8 28 13 26 18.5';

const I = (cat: Category, ...parts: string[]): IconDef => ({ cat, parts });

export const ICONS: Record<string, IconDef> = {
  // ---------- electronics ----------
  chip: I('electronics', 'r 14 6 20 36 3', 'M 14 12 H 8 M 14 20 H 8 M 14 28 H 8 M 14 36 H 8 M 34 12 H 40 M 34 20 H 40 M 34 28 H 40 M 34 36 H 40', '!M 20 6 A 4 4 0 0 0 28 6'),
  cpu: I('electronics', 'r 11 11 26 26 4', 'r 18 18 12 12 2', '!d 24 24', 'M 17 11 V 5 M 24 11 V 5 M 31 11 V 5 M 17 37 V 43 M 24 37 V 43 M 31 37 V 43 M 11 17 H 5 M 11 24 H 5 M 11 31 H 5 M 37 17 H 43 M 37 24 H 43 M 37 31 H 43'),
  transistor: I('electronics', 'c 24 24 16', 'M 20 15 V 33', 'M 6 24 H 20', 'M 20 20 L 30 13 V 6', 'M 20 28 L 30 35 V 42', '!M 24 35 L 30 35 L 28 29'),
  resistor: I('electronics', 'M 4 24 H 10 L 13 17 L 18 31 L 23 17 L 28 31 L 33 17 L 36 24 H 44'),
  capacitor: I('electronics', 'M 4 24 H 20 M 28 24 H 44', 'M 20 12 V 36', '!M 28 12 V 36'),
  diode: I('electronics', 'M 4 24 H 44', 'M 16 14 V 34 L 30 24 Z', '!M 31 14 V 34'),
  led: I('electronics', 'M 4 30 H 44', 'M 16 20 V 40 L 30 30 Z', 'M 31 20 V 40', '!M 26 15 L 31 10 M 28 10 H 31 V 13 M 33 18 L 38 13 M 35 13 H 38 V 16'),
  inductor: I('electronics', 'M 4 28 H 9 A 5 5 0 0 1 19 28 A 5 5 0 0 1 29 28 A 5 5 0 0 1 39 28 H 44'),
  transformer: I('electronics', 'M 12 6 V 10 A 4 4 0 0 1 12 18 A 4 4 0 0 1 12 26 A 4 4 0 0 1 12 34 A 4 4 0 0 1 12 42', 'M 36 6 V 10 A 4 4 0 0 0 36 18 A 4 4 0 0 0 36 26 A 4 4 0 0 0 36 34 A 4 4 0 0 0 36 42', '!M 22 8 V 40 M 26 8 V 40'),
  battery: I('electronics', 'r 6 14 32 20 3', 'M 38 20 H 42 V 28 H 38', '!r 10 18 12 12 1'),
  batteryCharge: I('electronics', 'r 6 14 32 20 3', 'M 38 20 H 42 V 28 H 38', '!M 24 16 L 18 25 H 26 L 20 32'),
  cell: I('electronics', 'M 4 24 H 18 M 26 24 H 44', '!M 18 12 V 36', 'M 26 18 V 30', 'M 8 12 H 14 M 11 9 V 15'),
  plug: I('electronics', 'M 17 4 V 12 M 31 4 V 12', 'M 10 12 H 38 V 22 A 14 14 0 0 1 10 22 Z', 'M 24 36 V 44', '!d 24 24'),
  socket: I('electronics', 'r 6 6 36 36 8', 'c 24 24 12', '!d 24 18', 'd 19 28', 'd 29 28'),
  cable: I('electronics', 'r 28 8 12 10 2', 'M 31 8 V 4 M 37 8 V 4', 'M 34 18 V 24 C 34 36 14 28 14 40 V 44', '!M 30 13 H 38'),
  usb: I('electronics', 'r 16 4 16 14 2', 'M 20 10 H 23 M 25 10 H 28', 'r 12 18 24 18 4', 'M 24 36 V 44', '!d 24 27'),
  switch: I('electronics', 'M 4 30 H 14 M 34 30 H 44', 'c 16 30 2', 'c 32 30 2', '!M 18 29 L 32 17'),
  bulb: I('electronics', 'M 18 32 V 30 C 12 27 10 22 10 18 A 14 14 0 0 1 38 18 C 38 22 36 27 30 30 V 32 Z', 'M 18 37 H 30 M 20 42 H 28', '!M 20 25 L 24 19 L 28 25'),
  motherboard: I('electronics', 'r 6 6 36 36 3', 'r 12 12 12 12 1', 'M 30 12 H 36 M 30 18 H 36 M 12 30 H 36 M 12 36 H 28', '!d 35 36'),
  ram: I('electronics', 'r 4 14 40 16 2', 'r 9 18 7 8 1', 'r 20.5 18 7 8 1', 'r 32 18 7 8 1', 'M 10 30 V 34 M 16 30 V 34 M 22 30 V 34 M 28 30 V 34 M 34 30 V 34 M 40 30 V 34', '!M 23 26 V 30'),
  gpu: I('electronics', 'r 4 12 40 22 3', 'c 17 23 6', 'c 33 23 6', '!d 17 23', 'd 33 23', 'M 10 34 V 40 M 16 34 V 40 M 22 34 V 40'),
  antenna: I('electronics', 'M 24 22 L 16 44 M 24 22 L 32 44 M 19 36 H 29', 'c 24 18 3', '!M 15 9 A 11 11 0 0 0 15 27 M 33 9 A 11 11 0 0 1 33 27'),
  wifi: I('electronics', 'M 6 20 A 26 26 0 0 1 42 20', 'M 12 27 A 17 17 0 0 1 36 27', 'M 18 34 A 8.5 8.5 0 0 1 30 34', '!d 24 40'),
  bluetooth: I('electronics', '!M 16 15 L 32 32 L 24 40 V 8 L 32 16 L 16 33'),
  signal: I('electronics', 'r 7 32 6 10 1', 'r 17 24 6 18 1', 'r 27 16 6 26 1', '!r 37 8 6 34 1'),
  oscilloscope: I('electronics', 'r 4 8 40 30 3', 'r 9 13 22 20 1', '!M 11 23 C 15 14 17 14 20 23 S 25 32 29 23', 'c 37 18 2', 'c 37 28 2', 'M 12 38 V 42 M 36 38 V 42'),
  multimeter: I('electronics', 'r 12 4 24 40 4', 'r 16 9 16 10 1', 'c 24 29 6', '!M 24 29 L 28 25', 'd 18 39', 'd 30 39'),
  solderingIron: I('electronics', 'M 6 38 L 18 26 L 22 30 L 10 42 Z', 'M 20 28 L 34 14', '!M 34 14 L 42 6', 'M 30 36 Q 33 33 30 30 M 36 38 Q 39 35 36 32'),
  magnet: I('electronics', 'M 10 6 V 24 A 14 14 0 0 0 38 24 V 6 H 28 V 24 A 4 4 0 0 1 20 24 V 6 Z', '!M 10 13 H 20 M 28 13 H 38'),
  fuse: I('electronics', 'r 10 17 28 14 7', 'M 4 24 H 10 M 38 24 H 44', '!M 14 24 C 18 19 20 29 24 24 S 30 19 34 24'),
  speaker: I('electronics', 'M 6 18 H 14 L 24 10 V 38 L 14 30 H 6 Z', '!M 30 18 A 8 8 0 0 1 30 30 M 35 12 A 15 15 0 0 1 35 36'),
  microphone: I('electronics', 'r 18 4 12 22 6', 'M 12 20 A 12 12 0 0 0 36 20', 'M 24 32 V 42 M 18 42 H 30', '!M 18 14 H 22'),
  radar: I('electronics', 'c 24 24 18', 'c 24 24 10', '!M 24 24 L 37 11', 'd 30 31', 'd 15 17'),
  ground: I('electronics', 'M 24 6 V 24', 'M 10 24 H 38 M 16 31 H 32 M 22 38 H 26', '!d 24 6'),
  laser: I('electronics', 'r 4 17 20 14 2', 'M 9 31 V 36 M 19 31 V 36', '!M 26 24 H 44', 'M 30 16 L 33 13 M 30 32 L 33 35'),
  sensor: I('electronics', 'r 12 12 24 24 4', 'c 24 24 5', '!M 6 18 A 9 9 0 0 1 6 30 M 42 18 A 9 9 0 0 0 42 30', 'M 18 36 V 42 M 30 36 V 42'),

  // ---------- computing ----------
  server: I('computing', 'r 8 6 32 10 2', 'r 8 19 32 10 2', 'r 8 32 32 10 2', '!d 14 11', 'd 14 24', 'd 14 37', 'M 28 11 H 34 M 28 24 H 34 M 28 37 H 34'),
  rack: I('computing', 'r 10 4 28 40 2', 'M 10 12 H 38 M 10 20 H 38 M 10 28 H 38 M 10 36 H 38', '!d 15 8', 'd 15 16', 'd 15 24', 'd 15 32', 'M 26 8 H 33 M 26 16 H 33 M 26 24 H 33'),
  database: I('computing', 'e 24 11 14 5', 'M 10 11 V 37 A 14 5 0 0 0 38 37 V 11', 'M 10 24 A 14 5 0 0 0 38 24', '!d 32 31'),
  cloud: I('computing', 'M 14 36 A 8 8 0 0 1 13 20 A 11 11 0 0 1 34 17 A 9.5 9.5 0 0 1 35 36 Z', '!M 24 33 V 23 M 20 27 L 24 23 L 28 27'),
  laptop: I('computing', 'r 10 10 28 20 2', 'M 4 36 L 8 30 H 40 L 44 36 Z', '!M 17 17 L 14 20 L 17 23 M 31 17 L 34 20 L 31 23'),
  phone: I('computing', 'r 14 4 20 40 4', 'M 21 9 H 27', '!d 24 38'),
  monitor: I('computing', 'r 4 8 40 26 3', 'M 24 34 V 40 M 16 40 H 32', '!M 12 26 L 18 20 L 24 24 L 34 16'),
  keyboard: I('computing', 'r 4 14 40 22 3', 'M 10 20 H 12 M 16 20 H 18 M 22 20 H 24 M 28 20 H 30 M 34 20 H 38 M 10 25 H 12 M 16 25 H 18 M 22 25 H 24 M 28 25 H 30 M 34 25 H 38', 'M 14 30 H 34', '!M 34 30 H 38'),
  mouse: I('computing', 'r 14 6 20 34 10', 'M 24 6 V 18 M 14 18 H 34', '!M 24 10 V 14'),
  router: I('computing', 'r 6 26 36 12 3', 'M 14 26 L 12 12 M 34 26 L 36 12', 'd 13 32', '!d 20 32', 'd 27 32', 'M 32 32 H 36'),
  network: I('computing', 'c 24 10 4', 'c 10 37 4', 'c 38 37 4', 'M 24 14 V 21 M 22 26 L 13 34 M 26 26 L 35 34', '!c 24 24 3'),
  code: I('computing', 'M 16 14 L 6 24 L 16 34', 'M 32 14 L 42 24 L 32 34', '!M 27 10 L 21 38'),
  terminal: I('computing', 'r 4 8 40 32 3', 'M 12 18 L 18 24 L 12 30', '!M 22 30 H 32'),
  bug: I('computing', 'e 24 29 9 12', 'M 18 13 A 6 6 0 0 1 30 13', 'M 15 25 H 6 M 15 33 L 8 39 M 16 20 L 10 14 M 33 25 H 42 M 33 33 L 40 39 M 32 20 L 38 14', 'M 24 19 V 41', '!d 20 27'),
  lock: I('computing', 'r 10 20 28 22 3', 'M 16 20 V 14 A 8 8 0 0 1 32 14 V 20', '!M 24 28 V 34'),
  key: I('computing', 'c 14 24 8', 'M 22 24 H 42 M 36 24 V 31 M 30 24 V 29', '!d 14 24'),
  shield: I('computing', 'M 24 4 L 40 10 V 22 C 40 32 33 40 24 44 C 15 40 8 32 8 22 V 10 Z', '!M 17 24 L 22 29 L 32 19'),
  globe: I('computing', 'c 24 24 18', 'e 24 24 8 18', 'M 6 24 H 42 M 9 15 H 39 M 9 33 H 39', '!d 30 18'),
  satelliteDish: I('computing', 'M 10 12 L 36 38 A 18 18 0 0 1 10 12 Z', 'M 23 25 L 33 15', '!c 35 13 3', 'M 18 40 L 14 44 H 30'),
  hardDrive: I('computing', 'r 6 8 36 32 3', 'c 22 24 10', '!M 22 24 L 35 33', 'd 22 24', 'd 37 13'),
  ssd: I('computing', 'r 6 12 36 24 3', 'r 11 17 11 14 1', 'r 26 17 11 14 1', '!M 42 20 H 44 V 28 H 42'),
  cpuFan: I('computing', 'r 6 6 36 36 4', 'c 24 24 3', blade, '{rotate(90 24 24)}' + blade, '{rotate(180 24 24)}' + blade, '{rotate(270 24 24)}' + blade, '!d 24 24'),
  sdCard: I('computing', 'M 12 4 H 30 L 38 12 V 44 H 12 Z', 'M 18 4 V 12 M 23 4 V 12 M 28 4 V 12', '!M 18 34 H 32'),
  qrCode: I('computing', 'r 6 6 14 14 2', 'r 28 6 14 14 2', 'r 6 28 14 14 2', 'd 13 13', 'd 35 13', 'd 13 35', '!r 28 28 6 6', 'r 36 36 6 6'),
  neuralNet: I('computing', 'c 10 12 3', 'c 10 36 3', 'c 38 12 3', 'c 38 36 3', 'M 13 13 L 21 22 M 13 35 L 21 26 M 27 22 L 35 13 M 27 26 L 35 35', '!c 24 24 4'),
  cursor: I('computing', 'M 12 6 L 36 26 L 25 28 L 31 40 L 27 42 L 21 30 L 13 37 Z', '!d 12 6'),
  camera: I('computing', 'M 6 16 H 14 L 18 10 H 30 L 34 16 H 42 V 38 H 6 Z', 'c 24 26 8', '!d 36 21'),
  printer3d: I('computing', 'r 6 4 36 40 2', 'M 6 12 H 42 M 24 12 V 20', '!M 20 20 L 24 26 L 28 20 Z', 'r 16 30 16 8 1', 'M 12 38 H 36'),
  smartwatch: I('computing', 'r 14 12 20 24 5', 'M 18 12 L 20 4 H 28 L 30 12 M 18 36 L 20 44 H 28 L 30 36', '!M 24 18 V 24 H 28'),
  api: I('computing', 'r 4 16 12 16 3', 'r 32 16 12 16 3', '!M 16 21 H 32 M 27 17 L 32 21 L 27 25', 'M 32 28 H 16 M 21 24 L 16 28 L 21 32'),

  // ---------- mechanical ----------
  gear: I('mechanical', gear(24, 24, 15, 20, 10), 'c 24 24 7', '!d 24 24'),
  gears: I('mechanical', gear(18, 18, 9.5, 13.5, 9), 'c 18 18 4', gear(33, 33, 6.5, 10, 7), '!c 33 33 2.5'),
  bolt: I('mechanical', 'M 16 4 H 32 L 36 10 L 32 16 H 16 L 12 10 Z', 'M 18 16 V 40 L 24 44 L 30 40 V 16', 'M 18 22 L 30 26 M 18 28 L 30 32 M 18 34 L 30 38', '!M 20 10 H 28'),
  nut: I('mechanical', 'M 14 7 H 34 L 43 24 L 34 41 H 14 L 5 24 Z', '!c 24 24 8'),
  screw: I('mechanical', 'M 12 12 A 12 8 0 0 1 36 12 Z', '!M 24 6 V 12', 'M 18 12 V 36 L 24 44 L 30 36 V 12', 'M 18 18 L 30 22 M 18 25 L 30 29 M 18 32 L 30 36'),
  spring: I('mechanical', 'M 24 4 V 8 L 36 12 L 12 18 L 36 24 L 12 30 L 36 36 L 24 40 V 44', '!M 16 4 H 32'),
  bearing: I('mechanical', 'c 24 24 19', 'c 24 24 7', ...ring(24, 24, 13, 6, 3), '!d 24 24'),
  piston: I('mechanical', 'M 10 4 V 26 M 38 4 V 26', 'r 14 6 20 14 2', 'M 14 11 H 34 M 14 15 H 34', '!c 24 20 2.5', 'M 24 22 L 20 38', 'c 20 40 4'),
  engine: I('mechanical', 'M 8 16 H 16 V 12 H 30 V 16 H 38 V 22 H 42 V 30 H 38 V 38 H 16 L 10 32 H 6 V 22 H 8 Z', 'M 21 12 V 6 M 16 6 H 26', '!c 27 27 4'),
  jetEngine: I('mechanical', 'e 12 24 4 12', 'M 12 12 H 32 L 42 18 V 30 L 32 36 H 12', 'M 12 24 H 36', 'M 12 16 L 16 24 L 12 32', '!M 38 21 H 42 M 38 27 H 42'),
  propeller: I('mechanical', 'c 24 24 3', blade, '{rotate(120 24 24)}' + blade, '{rotate(240 24 24)}' + blade, '!d 24 24'),
  fan: I('mechanical', 'c 24 20 16', 'c 24 20 2', fanBlade, '{rotate(120 24 20)}' + fanBlade, '{rotate(240 24 20)}' + fanBlade, 'M 24 36 V 42 M 16 44 H 32', '!d 24 20'),
  pulley: I('mechanical', 'M 6 4 H 42 M 24 4 V 6', 'c 24 14 8', 'c 24 14 2', 'M 16 14 V 38 M 32 14 V 28', '!r 26 28 12 10 2', 'M 12 38 H 20'),
  lever: I('mechanical', 'M 4 32 L 44 18', '!M 24 25 L 18 38 H 30 Z', 'r 6 20 9 9 1'),
  wrench: I('mechanical', 'M 29 7 A 11 11 0 0 0 25 23 L 8 38.5 A 2.8 2.8 0 0 0 12 42.5 L 28 26 A 11 11 0 0 0 41 19 L 35 23 L 29 19 V 13 L 35 9 Z', '!d 10 40.5'),
  hammer: I('mechanical', 'M 8 8 H 32 L 40 12 V 18 H 8 Z', 'r 19 18 6 26 2', '!M 8 8 V 18'),
  screwdriver: I('mechanical', 'r 18 4 12 18 4', 'M 24 22 V 38', '!M 21 38 L 24 44 L 27 38 Z', 'M 22 8 V 18 M 26 8 V 18'),
  pliers: I('mechanical', 'M 19 4 C 19 14 22 18 22 24 L 14 44', 'M 29 4 C 29 14 26 18 26 24 L 34 44', '!c 24 24 2'),
  sawBlade: I('mechanical', sawBlade(24, 24, 15, 20, 14), 'c 24 24 5', '!d 24 24'),
  drill: I('mechanical', 'M 6 12 H 30 V 26 H 6 Z', 'M 30 16 H 34 M 34 19 H 44', 'M 12 26 L 10 42 H 22 L 22 26', '!M 22 30 H 26', 'M 34 16 V 22'),
  valve: I('mechanical', 'M 6 16 V 34 L 42 16 V 34 Z', 'M 24 25 V 10 M 16 10 H 32', '!c 24 25 2'),
  pipe: I('mechanical', 'M 4 14 H 26 A 14 14 0 0 1 40 28 V 44', 'M 4 26 H 26 A 2 2 0 0 1 28 28 V 44', '!M 10 12 V 28 M 26 36 H 42'),
  pump: I('mechanical', 'c 20 26 12', 'M 20 14 H 40 V 22 H 30', 'M 4 26 H 8', 'M 12 37 L 8 44 H 32 L 28 37', '!M 20 26 L 26 20', 'd 20 26'),
  tank: I('mechanical', 'M 10 10 V 38 A 14 5 0 0 0 38 38 V 10', 'e 24 10 14 5', '!M 10 26 A 14 5 0 0 0 38 26'),
  gauge: I('mechanical', 'c 24 26 17', '!M 24 26 L 33 17', 'c 24 26 2', 'M 11 26 H 14 M 34 26 H 37 M 24 13 V 16 M 15 17 L 17 19'),
  thermometer: I('mechanical', 'M 20 29 V 8 A 4 4 0 0 1 28 8 V 29 A 8 8 0 1 1 20 29 Z', '!M 24 36 V 15', 'M 30 12 H 34 M 30 18 H 34 M 30 24 H 34'),
  hydraulic: I('mechanical', 'r 4 16 24 16 2', 'M 22 16 V 32', 'M 28 24 H 44', 'M 10 16 V 10 M 18 16 V 10', '!M 4 24 H 22'),
  chain: I('mechanical', 'r 4 17 17 14 7', 'r 15.5 17 17 14 7', 'r 27 17 17 14 7', '!M 20 24 H 28'),
  conveyor: I('mechanical', 'r 4 28 40 10 5', 'c 9 33 2', 'c 24 33 2', 'c 39 33 2', 'r 10 16 12 12 1', '!r 28 20 8 8 1'),
  robotArm: I('mechanical', 'M 8 44 H 24 M 16 44 V 38', 'c 16 34 4', 'M 16 30 L 24 17', 'c 26 14 3', 'M 29 13 L 37 18', '!M 37 18 L 42 13 M 37 18 L 42 24'),
  craneHook: I('mechanical', 'M 24 4 V 16', 'r 17 16 14 8 2', 'M 24 24 V 30 A 7 7 0 1 1 17 37', '!d 17 37'),
  wheel: I('mechanical', 'c 24 24 18', 'c 24 24 6', 'M 24 6 V 18 M 24 30 V 42 M 6 24 H 18 M 30 24 H 42', '!d 24 24'),
  brakeDisc: I('mechanical', 'c 24 24 18', 'c 24 24 7', ...ring(24, 24, 12.5, 8, 1.5), '!M 33 6 A 20 20 0 0 1 42 16'),
  crankshaft: I('mechanical', 'M 4 24 H 12 M 36 24 H 44', 'r 12 16 8 16 3', 'r 28 16 8 16 3', '!M 20 30 H 28', 'M 20 18 H 28'),
  cam: I('mechanical', 'M 24 8 C 34 8 38 18 36 26 C 34 36 14 36 12 26 C 10 18 14 8 24 8 Z', 'c 24 24 3', '!M 24 4 V 8', 'M 20 4 H 28'),

  // ---------- civil ----------
  suspensionBridge: I('civil', 'M 4 32 H 44 M 4 36 H 44', 'M 12 36 V 8 M 36 36 V 8', '!M 4 24 L 12 8 Q 24 32 36 8 L 44 24', 'M 18 19 V 32 M 24 21 V 32 M 30 19 V 32'),
  archBridge: I('civil', 'M 4 16 H 44 M 4 20 H 44', '!M 6 44 Q 24 0 42 44', 'M 12 20 V 31 M 18 20 V 25 M 30 20 V 25 M 36 20 V 31'),
  beamBridge: I('civil', 'r 4 16 40 7 1', 'r 11 23 6 19', 'r 31 23 6 19', '!M 4 38 Q 8 35 11 37 M 17 37 Q 24 34 31 37 M 37 37 Q 41 35 44 38'),
  trussBridge: I('civil', 'M 4 34 H 44 M 10 16 H 38', 'M 4 34 L 10 16 L 17 34 L 24 16 L 31 34 L 38 16 L 44 34', '!M 4 38 H 44'),
  building: I('civil', 'r 10 6 28 38 1', 'M 16 13 H 20 M 28 13 H 32 M 16 20 H 20 M 28 20 H 32 M 16 27 H 20 M 28 27 H 32', '!r 20 34 8 10'),
  skyscraper: I('civil', 'M 16 44 V 13 L 24 8 L 32 13 V 44', 'M 6 44 V 22 H 16 M 32 28 H 42 V 44', 'M 4 44 H 44', 'M 21 17 V 40 M 27 17 V 40', '!M 24 8 V 4'),
  house: I('civil', 'M 6 22 L 24 8 L 42 22', 'M 10 19 V 42 H 38 V 19', '!r 20 30 8 12'),
  dam: I('civil', 'M 18 8 H 24 L 34 42 H 14 Z', '!M 4 14 H 17 M 4 20 Q 8 18 11 20 T 16 20', 'M 34 38 H 44', 'M 4 42 H 44'),
  towerCrane: I('civil', 'M 14 44 V 10 M 8 44 H 20', 'M 6 10 H 42', 'M 14 4 L 22 10 M 14 4 L 8 10', 'M 14 16 L 20 10 M 14 22 L 20 16', 'M 36 10 V 22', '!r 32 22 8 6 1'),
  road: I('civil', 'M 16 4 L 6 44', 'M 32 4 L 42 44', '!M 24 8 V 14 M 24 20 V 28 M 24 34 V 44'),
  tunnel: I('civil', 'M 4 40 H 44', 'M 4 28 L 14 12 L 22 18 L 30 8 L 44 28', 'M 14 40 V 32 A 10 10 0 0 1 34 32 V 40', '!M 24 34 V 40'),
  brickWall: I('civil', 'r 4 8 40 32 1', 'M 4 16 H 44 M 4 24 H 44 M 4 32 H 44', 'M 14 8 V 16 M 30 8 V 16 M 22 16 V 24 M 38 16 V 24 M 14 24 V 32 M 30 24 V 32 M 22 32 V 40', '!M 34 34 H 40'),
  iBeam: I('civil', 'M 10 8 H 38 V 14 H 27 V 34 H 38 V 40 H 10 V 34 H 21 V 14 H 10 Z', '!M 27 20 V 28'),
  column: I('civil', 'M 10 8 H 38 M 12 12 H 36 M 12 36 H 36 M 10 40 H 38', 'M 16 12 V 36 M 24 12 V 36 M 32 12 V 36', '!M 6 44 H 42'),
  excavator: I('civil', 'r 4 34 26 8 4', 'r 8 20 14 14 2', 'M 22 24 L 33 10 L 42 22', '!M 42 22 L 36 30 H 44 Z', 'c 10 38 1.5', 'c 24 38 1.5'),
  trafficLight: I('civil', 'r 16 4 16 36 4', '!c 24 12 4', 'c 24 22 4', 'c 24 32 4', 'M 24 40 V 44'),
  railTrack: I('civil', 'M 14 4 L 8 44 M 34 4 L 40 44', 'M 12 10 H 36 M 11 18 H 37 M 10 26 H 38 M 9 34 H 39 M 8 42 H 40', '!M 24 4 V 8'),
  trafficCone: I('civil', 'M 19 8 H 29 L 37 40 H 11 Z', '!M 16 21 H 32 M 14 30 H 34', 'M 6 40 H 42'),
  blueprint: I('civil', 'r 6 6 36 36 2', 'M 12 12 H 26 V 26 H 12 Z M 26 18 H 36 V 36 H 18 V 26', '!M 12 38 H 22 M 12 36 V 40 M 22 36 V 40'),

  // ---------- energy ----------
  solarPanel: I('energy', 'M 8 8 H 40 L 44 32 H 4 Z', 'M 6 20 H 42', 'M 19 8 L 17 32 M 29 8 L 31 32', 'M 24 32 V 42 M 16 42 H 32', '!M 4 4 L 8 8'),
  windTurbine: I('energy', 'M 23 21 L 21 44 H 27 L 25 21', 'c 24 18 3', turbineBlade, '{rotate(120 24 18)}' + turbineBlade, '{rotate(240 24 18)}' + turbineBlade, '!d 24 18'),
  pylon: I('energy', 'M 16 44 L 22 6 H 26 L 32 44', 'M 8 14 H 40 M 12 22 H 36', 'M 19 26 L 29 36 M 29 26 L 19 36', '!d 9 18', 'd 39 18', 'd 13 26', 'd 35 26'),
  lightning: I('energy', '!M 26 4 L 10 26 H 22 L 18 44 L 38 18 H 26 Z'),
  flame: I('energy', 'M 24 44 C 12 44 8 34 12 26 C 14 22 18 20 18 12 C 24 16 28 20 28 26 C 30 24 32 22 32 18 C 38 24 40 30 36 38 C 34 42 30 44 24 44 Z', '!M 24 40 C 20 40 18 36 20 32 C 22 30 24 28 24 26 C 28 30 30 36 24 40 Z'),
  fuel: I('energy', 'M 24 4 C 30 14 38 22 38 30 A 14 14 0 0 1 10 30 C 10 22 18 14 24 4 Z', '!M 17 30 A 7 7 0 0 0 24 37'),
  atom: I('energy', 'e 24 24 19 7', '{rotate(60 24 24)}e 24 24 19 7', '{rotate(120 24 24)}e 24 24 19 7', '!*c 24 24 3'),
  coolingTower: I('energy', 'M 10 44 C 14 33 14 22 12 15 H 36 C 34 22 34 33 38 44 Z', 'M 4 44 H 44', '!M 16 11 A 3 3 0 0 1 21 8 A 3.5 3.5 0 0 1 28 8 A 3 3 0 0 1 32 11'),
  factory: I('energy', 'M 4 44 V 22 L 14 28 V 22 L 24 28 V 22 L 34 28 V 12 H 42 V 44 Z', 'r 10 34 6 6', 'r 22 34 6 6', '!M 35 7 Q 38 4 41 7'),
  pumpJack: I('energy', 'M 4 44 H 44', 'M 16 44 L 22 13 L 28 44', 'M 4 18 L 38 8', '!M 38 8 C 44 10 44 18 40 22', 'M 40 22 V 44', 'c 8 22 3'),
  evCharger: I('energy', 'r 8 6 20 38 3', 'r 12 10 12 10 1', '!M 19 24 L 16 30 H 21 L 18 36', 'M 28 20 H 33 V 34 A 3 3 0 0 0 39 34 V 22'),
  waterWheel: I('energy', 'c 24 22 14', 'c 24 22 3', 'M 24 8 V 36 M 10 22 H 38 M 14 12 L 34 32 M 34 12 L 14 32', '!M 4 42 Q 10 38 16 42 T 28 42 T 40 42'),
  powerMeter: I('energy', 'r 10 6 28 36 3', 'r 15 12 18 8 1', 'c 24 30 6', '!M 24 30 L 28 27'),
  heat: I('energy', '!M 14 36 C 10 30 18 26 14 20 S 18 10 14 6 M 24 36 C 20 30 28 26 24 20 S 28 10 24 6 M 34 36 C 30 30 38 26 34 20 S 38 10 34 6', 'M 8 42 H 40'),
  sun: I('energy', '!c 24 24 8', 'M 24 4 V 10 M 24 38 V 44 M 4 24 H 10 M 38 24 H 44 M 10 10 L 14 14 M 34 34 L 38 38 M 38 10 L 34 14 M 14 34 L 10 38'),
  hydrogen: I('energy', 'c 14 24 8', 'c 34 24 8', 'M 22 24 H 26', '!M 11 20 V 28 M 17 20 V 28 M 11 24 H 17'),
  batteryPack: I('energy', 'r 4 14 13 22 2', 'r 17.5 14 13 22 2', 'r 31 14 13 22 2', 'M 8 14 V 10 H 13 V 14 M 21.5 14 V 10 H 26.5 V 14 M 35 14 V 10 H 40 V 14', '!M 6 25 H 15'),

  // ---------- transport ----------
  car: I('transport', 'M 4 32 V 26 L 10 24 L 16 16 H 32 L 38 24 L 44 26 V 32 H 40 M 30 32 H 18 M 8 32 H 4', 'c 13 32 5', 'c 35 32 5', 'M 18 18 V 24 M 12 24 H 38', '!M 40 27 H 44'),
  truck: I('transport', 'r 4 12 24 20 1', 'M 28 18 H 36 L 42 24 V 32 H 28 Z', 'c 12 35 4', 'c 34 35 4', '!M 32 22 H 36 L 38 25 H 32 Z'),
  train: I('transport', 'r 10 7 28 29 6', 'r 14 12 20 9 2', 'c 17 28 2', 'c 31 28 2', 'M 14 36 L 8 44 M 34 36 L 40 44 M 11 42 H 37', '!M 19 7 L 22 4 H 26 L 29 7'),
  ship: I('transport', 'M 4 27 H 44 L 38 36 H 10 Z', 'M 12 27 V 19 H 30 V 27', 'M 18 19 V 11 H 24 V 19', '!M 5 42 Q 11 39 17 42 T 29 42 T 41 42'),
  plane: I('transport', 'M 24 4 C 26 4 27 8 27 12 V 20 L 42 28 V 32 L 27 28 V 36 L 32 40 V 43 L 24 41 L 16 43 V 40 L 21 36 V 28 L 6 32 V 28 L 21 20 V 12 C 21 8 22 4 24 4 Z', '!M 24 8 V 12'),
  rocket: I('transport', 'M 24 4 C 32 10 34 20 32 32 H 16 C 14 20 16 10 24 4 Z', 'c 24 18 4', 'M 16 26 L 10 34 V 38 L 16 34 M 32 26 L 38 34 V 38 L 32 34', '!M 20 35 L 24 44 L 28 35'),
  helicopter: I('transport', 'e 20 26 12 8', 'M 32 26 H 44 M 44 21 V 31', 'M 20 18 V 12 M 4 12 H 36', 'M 12 34 V 40 M 28 34 V 40 M 6 40 H 34', '!M 9 24 A 5 5 0 0 1 17 20'),
  bicycle: I('transport', 'c 12 32 7.5', 'c 36 32 7.5', 'M 12 32 L 18 18 H 30 L 36 32 M 18 18 L 24 32 L 30 18 M 24 32 H 12', 'M 15 14 H 21 M 30 18 L 28 12 H 33', '!d 24 32'),
  tyre: I('transport', 'c 24 24 18', 'c 24 24 9', 'c 24 24 3', 'M 24 6 V 10 M 24 38 V 42 M 6 24 H 10 M 38 24 H 42 M 11 11 L 14 14 M 34 34 L 37 37 M 37 11 L 34 14 M 11 37 L 14 34', '!d 24 24'),
  drone: I('transport', 'r 18 20 12 8 3', 'M 18 22 L 10 14 M 30 22 L 38 14 M 18 26 L 10 34 M 30 26 L 38 34', 'e 10 14 6 2', 'e 38 14 6 2', 'e 10 34 6 2', 'e 38 34 6 2', '!d 24 24'),
  satellite: I('transport', 'r 18 18 12 12 1', 'r 4 20 12 8 1', 'r 32 20 12 8 1', 'M 16 24 H 18 M 30 24 H 32', 'M 24 30 V 35', '!M 19 41 A 6 6 0 0 0 29 41'),
  submarine: I('transport', 'M 6 28 C 6 20 14 18 24 18 H 34 C 40 18 44 22 44 28 C 44 32 40 36 34 36 H 14 C 8 36 6 32 6 28 Z', 'M 22 18 V 12 H 30 V 18', 'M 26 12 V 6 H 30', '!c 16 27 2', 'c 24 27 2', 'c 32 27 2'),
  bus: I('transport', 'r 6 6 36 30 4', 'M 6 22 H 42 M 12 12 H 36', 'c 14 38 3', 'c 34 38 3', '!M 10 28 H 14 M 34 28 H 38'),
  autoRickshaw: I('transport', 'M 8 34 V 18 C 8 12 12 10 18 10 H 34 L 40 22 V 34 Z', 'M 18 10 V 34', 'c 12 37 4', 'c 36 37 4', '!M 24 18 H 34'),
  fuelPump: I('transport', 'r 8 8 18 36 2', 'r 12 12 10 8 1', 'M 26 18 H 32 L 36 22 V 34 A 2 2 0 0 0 40 34 V 16 L 34 10', 'M 4 44 H 30', '!M 13 28 H 21'),
  anchor: I('transport', 'c 24 9 4', 'M 24 13 V 42 M 16 20 H 32', 'M 8 30 C 8 38 16 42 24 42 C 32 42 40 38 40 30', '!M 5 33 L 8 28 L 11 33 M 37 33 L 40 28 L 43 33'),
  railCar: I('transport', 'r 4 12 40 20 2', 'M 12 12 V 32 M 24 12 V 32 M 36 12 V 32', 'c 12 36 3', 'c 36 36 3', 'M 4 40 H 44', '!M 4 22 H 44'),

  // ---------- science ----------
  molecule: I('science', 'c 14 30 7', 'c 32 14 6', 'c 37 35 4', 'M 19 25 L 27 18 M 32 20 L 35 31', '!*c 32 14 2'),
  flask: I('science', 'M 18 4 H 30 M 20 4 V 18 L 9 37 A 4 4 0 0 0 12.5 43 H 35.5 A 4 4 0 0 0 39 37 L 28 18 V 4', '!M 12 32 H 36'),
  testTube: I('science', 'M 18 4 V 38 A 6 6 0 0 0 30 38 V 4', 'M 14 4 H 34', '!M 18 26 H 30'),
  beaker: I('science', 'M 8 6 H 38 M 12 6 V 40 A 4 4 0 0 0 16 44 H 32 A 4 4 0 0 0 36 40 V 6', '!M 12 28 H 36', 'M 30 14 H 36 M 30 20 H 36'),
  microscope: I('science', 'M 16 7 L 24 4 L 30 23 L 22 26 Z', 'M 14 44 H 38 M 20 44 V 40 H 32', 'M 16 32 H 34', 'M 30 16 C 38 22 38 34 30 40', '!c 26 28 2'),
  magnifier: I('science', 'c 20 20 14', 'M 30 30 L 42 42', '!M 13 20 A 7 7 0 0 1 20 13'),
  dna: I('science', 'M 14 4 C 14 18 34 18 34 30 C 34 37 30 41 30 44', 'M 34 4 C 34 18 14 18 14 30 C 14 37 18 41 18 44', 'M 16 10 H 32 M 18 14 H 30 M 18 34 H 30 M 16 38 H 32', '!M 20 24 H 28'),
  sineWave: I('science', 'M 4 24 H 44', '!M 4 24 C 9 8 14 8 14 24 S 19 40 24 24 S 29 8 34 24 S 39 40 44 24'),
  squareWave: I('science', 'M 4 34 V 14 H 14 V 34 H 24 V 14 H 34 V 34 H 44', '!M 4 40 H 44'),
  prism: I('science', 'M 24 8 L 40 38 H 8 Z', 'M 4 27.5 L 17 23', '!M 30 22 L 44 14 M 31 25 L 44 22 M 32 28 L 44 30'),
  lens: I('science', 'M 24 6 C 32 14 32 34 24 42 C 16 34 16 14 24 6 Z', '!M 4 18 H 22 L 42 30 M 4 30 H 22 L 42 18'),
  telescope: I('science', 'M 6 22 L 34 8 L 38 16 L 10 30 Z', 'M 22 22 L 14 44 M 26 22 L 34 44', '!c 24 21 2'),
  ruler: I('science', '{rotate(-30 24 24)}r 6 17 36 14 2', '{rotate(-30 24 24)}M 11 17 V 23 M 16.5 17 V 21 M 22 17 V 23 M 27.5 17 V 21 M 33 17 V 23', '{rotate(-30 24 24)}!M 38 17 V 23'),
  calipers: I('science', 'r 4 10 40 7 1', 'M 8 17 V 38 L 15 30 V 17', 'r 22 7 12 13 2', 'M 24 20 V 38 L 31 30 V 20', '!M 15 34 H 24'),
  compass: I('science', 'c 24 8 3', 'M 22 11 L 12 42 M 26 11 L 36 42', '!M 15 32 Q 24 38 33 32'),
  stopwatch: I('science', 'c 24 27 15', 'M 20 6 H 28 M 24 6 V 12 M 36 14 L 39 11', '!M 24 27 L 30 21'),
  clock: I('science', 'c 24 24 18', 'M 24 12 V 24 L 32 28', '!d 24 24'),
  balance: I('science', 'M 24 8 V 40 M 14 44 H 34', 'M 8 12 H 40', 'M 8 12 L 4 26 M 8 12 L 12 26 M 40 12 L 36 26 M 40 12 L 44 26', 'M 4 26 A 4 4 0 0 0 12 26 M 36 26 A 4 4 0 0 0 44 26', '!c 24 8 2'),
  petriDish: I('science', 'e 24 28 18 8', 'M 6 28 V 22 A 18 8 0 0 1 42 22 V 28', '!d 18 28', 'd 28 26', 'd 24 31'),
  mountain: I('science', 'M 4 40 L 18 14 L 26 28 L 32 20 L 44 40 Z', '!M 13 24 L 18 14 L 23 24'),
  tree: I('science', 'M 24 44 V 32', 'M 24 4 L 38 32 H 10 Z', '!M 24 20 L 18 26'),
  droplet: I('science', '!M 24 6 C 30 16 36 22 36 30 A 12 12 0 0 1 12 30 C 12 22 18 16 24 6 Z'),
  snowflake: I('science', 'M 24 4 V 44 M 7 14 L 41 34 M 7 34 L 41 14', '!M 20 8 L 24 12 L 28 8 M 20 40 L 24 36 L 28 40'),

  // ---------- data + UI ----------
  arrowRight: I('data', 'M 6 24 H 40', '!M 30 14 L 40 24 L 30 34'),
  arrowUp: I('data', 'M 24 42 V 8', '!M 14 18 L 24 8 L 34 18'),
  arrowCycle: I('data', 'M 38 18 A 15 15 0 1 0 39 28', '!M 38 8 V 18 H 28'),
  check: I('data', '!M 8 26 L 18 36 L 40 12'),
  cross: I('data', 'M 12 12 L 36 36 M 36 12 L 12 36'),
  warning: I('data', '!M 24 6 L 44 40 H 4 Z', 'M 24 18 V 28', 'd 24 34'),
  info: I('data', 'c 24 24 18', 'M 24 22 V 34', '!d 24 15'),
  question: I('data', 'c 24 24 18', 'M 18 18 A 6 6 0 1 1 26 24 C 24 25 24 27 24 29', '!d 24 35'),
  target: I('data', 'c 24 24 18', 'c 24 24 11', '!d 24 24'),
  rupee: I('data', '!M 14 8 H 36 M 14 16 H 36 M 20 8 C 34 8 34 24 20 24 H 14 L 32 42'),
  dollar: I('data', '!M 34 14 C 30 8 14 8 14 16 C 14 26 34 22 34 32 C 34 40 18 40 14 34', 'M 24 4 V 44'),
  barChart: I('data', 'M 6 6 V 42 H 42', 'r 12 26 6 12', 'r 22 18 6 20', '!r 32 10 6 28'),
  lineChart: I('data', 'M 6 6 V 42 H 42', '!M 10 34 L 18 24 L 26 28 L 38 12'),
  pieChart: I('data', 'c 24 24 18', '!M 24 24 V 6 A 18 18 0 0 1 41 30 Z'),
  mapPin: I('data', 'M 24 44 C 14 32 10 26 10 18 A 14 14 0 0 1 38 18 C 38 26 34 32 24 44 Z', '!c 24 18 5'),
  flag: I('data', 'M 10 44 V 6', 'M 10 8 H 38 L 32 16 L 38 24 H 10', '!d 10 44'),
  hourglass: I('data', 'M 12 4 H 36 M 12 44 H 36', 'M 14 4 C 14 16 24 20 24 24 C 24 28 14 32 14 44 M 34 4 C 34 16 24 20 24 24 C 24 28 34 32 34 44', '!M 18 40 C 20 36 28 36 30 40 Z'),
  calendar: I('data', 'r 6 10 36 32 3', 'M 6 18 H 42 M 16 6 V 14 M 32 6 V 14', '!r 28 26 8 8 1'),
  person: I('data', 'c 24 14 7', 'M 10 42 C 10 30 16 26 24 26 C 32 26 38 30 38 42', '!d 24 14'),
  people: I('data', 'c 18 16 6', 'M 6 40 C 6 30 11 26 18 26 C 25 26 30 30 30 40', 'c 34 14 5', 'M 32 24 C 38 24 42 28 42 36', '!d 18 16'),
  eye: I('data', 'M 4 24 C 10 14 16 10 24 10 C 32 10 38 14 44 24 C 38 34 32 38 24 38 C 16 38 10 34 4 24 Z', '!c 24 24 6'),
  percent: I('data', 'M 10 38 L 38 10', 'c 14 14 4', '!c 34 34 4'),
  plus: I('data', '!M 24 8 V 40 M 8 24 H 40'),
  minus: I('data', 'M 8 24 H 40'),
  equals: I('data', 'M 10 18 H 38', '!M 10 30 H 38'),
  link: I('data', '{rotate(-45 24 24)}r 4 18 20 12 6', '{rotate(-45 24 24)}r 24 18 20 12 6', '!M 20 28 L 28 20'),
  download: I('data', 'M 24 6 V 32', '!M 14 22 L 24 32 L 34 22', 'M 8 42 H 40'),
  upload: I('data', 'M 24 32 V 6', '!M 14 16 L 24 6 L 34 16', 'M 8 42 H 40'),
  star: I('data', 'M 24 5 L 29.5 17.5 L 43 18.5 L 32.5 27.5 L 36 41 L 24 33.5 L 12 41 L 15.5 27.5 L 5 18.5 L 18.5 17.5 Z', '!d 24 26'),
  lightbulbIdea: I('data', 'M 18.5 34 C 13.5 30 12 26 12 22 A 12 12 0 0 1 36 22 C 36 26 34.5 30 29.5 34 V 38 H 18.5 Z', 'M 20.5 43 H 27.5', '!M 24 5 V 7 M 9 9 L 11 11 M 39 9 L 37 11'),
  speedometer: I('data', 'M 6 34 A 18 18 0 1 1 42 34', '!M 24 30 L 34 18', 'c 24 30 3', 'M 10 30 H 13 M 35 30 H 38 M 24 14 V 17'),
  versus: I('data', 'r 4 10 16 28 3', 'r 28 10 16 28 3', '!M 22 18 L 24 30 L 26 18'),
};

export const ICON_NAMES = Object.keys(ICONS);
export type IconName = keyof typeof ICONS;

// ---------- channel icons (run-time registry) ----------
/**
 * An icon a channel adds: same part syntax as the kit. box = viewBox size, default [48, 48] (diagrams use a wider box,
 * e.g. [480, 270]). `vp asset save` (video-platform) writes these to the channel's assets/index.json.
 */
export type ExtraIconDef = { parts: string[]; box?: [number, number]; cat?: string; kind?: string };
const EXTRA: Record<string, ExtraIconDef> = {};

/**
 * Add a channel's own icons, e.g. `registerIcons(index)` with the channel's assets/index.json. Call it once, at module
 * level of the channel's registry, before any scene renders. Kit names are refused unless override is set.
 */
export function registerIcons(defs: Record<string, ExtraIconDef>, { override = false }: { override?: boolean } = {}) {
  for (const [name, def] of Object.entries(defs)) {
    if (Object.hasOwn(ICONS, name) && !override) throw new Error(`Icon "${name}" is a kit icon; pick another name or pass { override: true }`);
    if (!Array.isArray(def?.parts) || !def.parts.length) throw new Error(`Icon "${name}" has no parts`);
    def.parts.forEach(parsePart); // throws on a part it cannot read
    if (def.box && !(def.box.length === 2 && def.box.every((v) => v > 0))) throw new Error(`Icon "${name}": box must be [width, height]`);
    EXTRA[name] = def;
  }
}
/** A kit or registered icon (registered wins when it overrides a kit name). */
export const getIcon = (name: string): (ExtraIconDef & { box: [number, number] }) | undefined => {
  const d = Object.hasOwn(EXTRA, name) ? EXTRA[name] : Object.hasOwn(ICONS, name) ? ICONS[name] : undefined;
  return d && { ...d, box: (d as ExtraIconDef).box ?? [48, 48] };
};
/** Every name Icon can draw: kit plus registered. */
export const iconNames = () => [...new Set([...ICON_NAMES, ...Object.keys(EXTRA)])];

// ---------- part parsing (shared by React + SVG export) ----------
export type Part = { tag: 'path' | 'circle' | 'rect' | 'ellipse'; attrs: Record<string, string | number>; accent: boolean; filled: boolean; dot: boolean; transform?: string };

export function parsePart(raw: string): Part {
  let s = raw.trim(); let transform: string | undefined;
  const tm = s.match(/^\{([^}]+)\}/); if (tm) { transform = tm[1]; s = s.slice(tm[0].length).trim(); }
  let accent = false, filled = false;
  while (s[0] === '!' || s[0] === '*') { if (s[0] === '!') accent = true; else filled = true; s = s.slice(1).trim(); }
  const n = s.split(/[\s,]+/).slice(1).map(Number);
  switch (s[0]) {
    case 'M': return { tag: 'path', attrs: { d: s }, accent, filled, dot: false, transform };
    case 'c': return { tag: 'circle', attrs: { cx: n[0], cy: n[1], r: n[2] }, accent, filled, dot: false, transform };
    case 'd': return { tag: 'circle', attrs: { cx: n[0], cy: n[1], r: 2.4 }, accent, filled: true, dot: true, transform };
    case 'e': return { tag: 'ellipse', attrs: { cx: n[0], cy: n[1], rx: n[2], ry: n[3] }, accent, filled, dot: false, transform };
    case 'r': return { tag: 'rect', attrs: { x: n[0], y: n[1], width: n[2], height: n[3], rx: n[4] ?? 0 }, accent, filled, dot: false, transform };
    default: throw new Error(`icon part not understood: ${raw}`);
  }
}

/** Standalone SVG markup for an icon (exporter, docs, Figma import). currentColor = ink. */
export function iconSvg(name: string, { size = 48, stroke = 3, ink = 'currentColor', accent = color.light.accent } = {}) {
  const def = getIcon(name); if (!def) throw new Error(`no icon ${name}`);
  const [bw, bh] = def.box;
  const body = def.parts.map(parsePart).map((p) => {
    const col = p.accent ? accent : ink;
    const paint = p.filled ? `fill="${col}" stroke="${p.dot ? 'none' : col}"` : `fill="none" stroke="${col}"`;
    const attrs = Object.entries(p.attrs).map(([k, v]) => `${k}="${v}"`).join(' ');
    return `<${p.tag} ${attrs} ${paint}${p.transform ? ` transform="${p.transform}"` : ''}/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bw} ${bh}" width="${size}" height="${Math.round((size * bh) / bw * 100) / 100}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
