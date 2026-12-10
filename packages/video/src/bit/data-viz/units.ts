// Unit conversion for UnitConvert. Factors are exact SI definitions (NIST SP 811 / BIPM) unless noted.
// Currency is not here on purpose: a rate changes daily, so UnitConvert takes it as a prop with its date and source.

export type Category = 'length' | 'area' | 'volume' | 'mass' | 'speed' | 'time' | 'energy' | 'power' | 'data' | 'temperature';
type Unit = { cat: Category; f: number; label?: string };

/** factor = how many base units (m, m², L, kg, m/s, s, J, W, byte) one of this unit is. */
export const UNITS: Record<string, Unit> = {
  // length (m)
  mm: { cat: 'length', f: 1e-3 }, cm: { cat: 'length', f: 1e-2 }, m: { cat: 'length', f: 1 }, km: { cat: 'length', f: 1e3 },
  in: { cat: 'length', f: 0.0254 }, ft: { cat: 'length', f: 0.3048 }, yd: { cat: 'length', f: 0.9144 }, mi: { cat: 'length', f: 1609.344 },
  nmi: { cat: 'length', f: 1852 }, um: { cat: 'length', f: 1e-6, label: 'µm' }, nm: { cat: 'length', f: 1e-9 },
  au: { cat: 'length', f: 149_597_870_700, label: 'AU' }, ly: { cat: 'length', f: 9_460_730_472_580_800 },
  // area (m²)
  m2: { cat: 'area', f: 1, label: 'm²' }, km2: { cat: 'area', f: 1e6, label: 'km²' }, ha: { cat: 'area', f: 1e4 },
  acre: { cat: 'area', f: 4046.8564224, label: 'acres' }, ft2: { cat: 'area', f: 0.09290304, label: 'sq ft' }, mi2: { cat: 'area', f: 2_589_988.110336, label: 'sq mi' },
  // volume (L)
  ml: { cat: 'volume', f: 1e-3, label: 'mL' }, l: { cat: 'volume', f: 1, label: 'L' }, m3: { cat: 'volume', f: 1e3, label: 'm³' },
  gal: { cat: 'volume', f: 3.785411784, label: 'US gal' }, floz: { cat: 'volume', f: 0.0295735295625, label: 'US fl oz' },
  // mass (kg)
  mg: { cat: 'mass', f: 1e-6 }, g: { cat: 'mass', f: 1e-3 }, kg: { cat: 'mass', f: 1 }, t: { cat: 'mass', f: 1e3, label: 'tonnes' },
  oz: { cat: 'mass', f: 0.028349523125 }, lb: { cat: 'mass', f: 0.45359237 }, ton: { cat: 'mass', f: 907.18474, label: 'US tons' },
  // speed (m/s)
  'm/s': { cat: 'speed', f: 1 }, 'km/h': { cat: 'speed', f: 1 / 3.6 }, mph: { cat: 'speed', f: 0.44704 }, kn: { cat: 'speed', f: 1852 / 3600, label: 'knots' },
  c: { cat: 'speed', f: 299_792_458, label: '× light speed' },
  // time (s)
  ns: { cat: 'time', f: 1e-9 }, us: { cat: 'time', f: 1e-6, label: 'µs' }, ms: { cat: 'time', f: 1e-3 }, s: { cat: 'time', f: 1 },
  min: { cat: 'time', f: 60 }, h: { cat: 'time', f: 3600 }, day: { cat: 'time', f: 86_400, label: 'days' }, week: { cat: 'time', f: 604_800, label: 'weeks' },
  year: { cat: 'time', f: 31_557_600, label: 'years' }, // Julian year (365.25 d), the IAU definition
  // energy (J)
  J: { cat: 'energy', f: 1 }, kJ: { cat: 'energy', f: 1e3 }, cal: { cat: 'energy', f: 4.184 }, kcal: { cat: 'energy', f: 4184 },
  Wh: { cat: 'energy', f: 3600 }, kWh: { cat: 'energy', f: 3.6e6 }, MWh: { cat: 'energy', f: 3.6e9 }, GWh: { cat: 'energy', f: 3.6e12 },
  // power (W)
  W: { cat: 'power', f: 1 }, kW: { cat: 'power', f: 1e3 }, MW: { cat: 'power', f: 1e6 }, GW: { cat: 'power', f: 1e9 }, hp: { cat: 'power', f: 745.69987158227022, label: 'hp' },
  // data (bytes). Decimal (SI) units as storage makers use; binary (IEC) units as operating systems often show.
  bit: { cat: 'data', f: 1 / 8, label: 'bits' }, B: { cat: 'data', f: 1 }, KB: { cat: 'data', f: 1e3 }, MB: { cat: 'data', f: 1e6 }, GB: { cat: 'data', f: 1e9 }, TB: { cat: 'data', f: 1e12 }, PB: { cat: 'data', f: 1e15 },
  KiB: { cat: 'data', f: 1024 }, MiB: { cat: 'data', f: 1024 ** 2 }, GiB: { cat: 'data', f: 1024 ** 3 }, TiB: { cat: 'data', f: 1024 ** 4 },
  // temperature (special: offsets)
  C: { cat: 'temperature', f: 1, label: '°C' }, F: { cat: 'temperature', f: 1, label: '°F' }, K: { cat: 'temperature', f: 1, label: 'K' },
};
export const UNIT_IDS = Object.keys(UNITS);

const toKelvin = (v: number, u: string) => (u === 'C' ? v + 273.15 : u === 'F' ? (v - 32) * (5 / 9) + 273.15 : v);
const fromKelvin = (k: number, u: string) => (u === 'C' ? k - 273.15 : u === 'F' ? (k - 273.15) * (9 / 5) + 32 : k);

export function unitLabel(id: string) { return UNITS[id]?.label ?? id; }
export function category(id: string): Category | undefined { return UNITS[id]?.cat; }

/** convert(5, 'mi', 'km') → 8.04672. Throws on unknown units or mixed categories. */
export function convert(value: number, from: string, to: string): number {
  const a = UNITS[from], b = UNITS[to];
  if (!a || !b) throw new Error(`Unknown unit ${!a ? from : to}`);
  if (a.cat !== b.cat) throw new Error(`Cannot convert ${a.cat} (${from}) to ${b.cat} (${to})`);
  if (a.cat === 'temperature') return fromKelvin(toKelvin(value, from), to);
  return (value * a.f) / b.f;
}

/** "1 mi = 1.609 km" style rate line (not for temperature, which has an offset). 4 significant figures. */
export function rateOf(from: string, to: string): number | null {
  if (category(from) === 'temperature') return null;
  return convert(1, from, to);
}

/** Round to n significant figures (for display of converted values). */
export function sig(v: number, n = 4) { if (v === 0 || !Number.isFinite(v)) return v; const d = Math.ceil(Math.log10(Math.abs(v))); const p = 10 ** (n - d); return Math.round(v * p) / p; }
/** Decimals that show `v` to n significant figures (0 for big numbers). */
export function sigDecimals(v: number, n = 4) { if (v === 0 || !Number.isFinite(v)) return 0; return Math.max(0, Math.min(6, n - Math.ceil(Math.log10(Math.abs(v) + 1e-12)))); }
