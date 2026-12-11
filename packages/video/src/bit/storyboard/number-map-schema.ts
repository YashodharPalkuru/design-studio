// Storyboard schema entries for the number + map pieces. schema.ts spreads numberMapProps(...) into its component list,
// passing its shared Text / At / Box so the JSON Schema keeps one $defs entry for each.
import { z } from 'zod';
import { MAPS } from '../../video-core/maps/index.ts';
import { findRegionId } from '../../video-core/maps/find.ts';
import { UNITS, UNIT_IDS } from '../../video-core/data-viz/units.ts';

type Shared = { Text: z.ZodType; At: z.ZodType; Box: z.ZodType };

const UNIT_OR_MONEY: [string, ...string[]] = ['INR', 'USD', ...UNIT_IDS];
const money = (u: string) => u === 'INR' || u === 'USD';

export function numberMapProps({ Text, At, Box }: Shared) {
  const Currency = z.enum(['INR', 'USD']).describe('₹ (Indian grouping) or $ (western grouping)');
  const Compact = z.union([z.boolean(), z.enum(['short', 'long'])]).describe('12.5 L / 4.2B (short, en default) or 12.5 lakh / 12.5 లక్షలు (long, hi/te default)');
  const System = z.enum(['indian', 'western']).describe('Digit grouping. Default: INR → indian, USD → western, else en → western, hi/te → indian');
  const Decimals = z.number().int().min(0).max(3);
  const Unit = z.enum(UNIT_OR_MONEY);
  return {
    Counter: z.object({ value: z.number(), from: z.number().optional(), currency: Currency.optional(), compact: Compact.optional(), system: System.optional(), decimals: Decimals.optional(), label: Text.optional(), kicker: Text.optional(), accent: z.boolean().optional(), size: z.enum(['number', 'numberS']).optional(), align: z.enum(['left', 'center']).optional(), ms: z.number().positive().optional().describe('count duration'), at: At, box: Box }),
    BigReveal: z.object({ value: z.number(), currency: Currency.optional(), compact: Compact.optional(), system: System.optional(), decimals: Decimals.optional(), kicker: Text.optional(), label: Text.optional(), compare: Text.optional().describe('"That is 3× India\'s GDP" — rises after the number lands'), style: z.enum(['roll', 'stamp']).optional(), size: z.enum(['number', 'numberS']).optional(), align: z.enum(['left', 'center']).optional(), at: At, box: Box }),
    UnitConvert: z.object({
      value: z.number(), from: Unit, to: z.union([Unit, z.array(Unit).min(1).max(4)]),
      rate: z.object({ value: z.number().positive().describe('₹ per $1'), asOf: z.string().min(1).describe('date of the rate, e.g. 10 Dec 2026'), source: z.string().optional() }).optional().describe('Required for INR ↔ USD'),
      decimals: Decimals.optional(), compact: Compact.optional(), showRate: z.boolean().optional(), label: Text.optional(), at: At, box: Box,
    }).superRefine((p, ctx) => {
      for (const u of Array.isArray(p.to) ? p.to : [p.to]) {
        if (money(p.from) || money(u)) { if (!(money(p.from) && money(u))) ctx.addIssue({ code: 'custom', path: ['to'], message: `cannot convert ${p.from} to ${u}` }); else if (p.from !== u && !p.rate) ctx.addIssue({ code: 'custom', path: ['rate'], message: 'currency conversion needs rate {value, asOf}' }); }
        else if (UNITS[p.from].cat !== UNITS[u].cat) ctx.addIssue({ code: 'custom', path: ['to'], message: `${p.from} is ${UNITS[p.from].cat}, ${u} is ${UNITS[u].cat}` });
      }
    }),
    ScaleLadder: z.object({
      steps: z.array(z.object({ label: Text, value: z.number().positive(), display: Text.optional().describe('override the formatted value'), sub: Text.optional(), highlight: z.boolean().optional(), cue: z.string().optional() })).min(2).max(8),
      kind: z.enum(['size', 'time', 'cost']).optional(), layout: z.enum(['stairs', 'squares']).optional().describe("default: size → squares (area-true), else stairs (log height)"),
      unit: Text.optional(), currency: Currency.optional(), ratios: z.boolean().optional().describe('×1,000 jump labels between steps'), title: Text.optional(), stepMs: z.number().positive().optional(), at: At, box: Box,
    }),
    Map: z.object({
      map: z.enum(['india', 'us']),
      highlight: z.array(z.object({ id: z.string().describe('IN-TG, TG, or "Telangana"'), tone: z.enum(['accent', 'ink', 'soft']).optional(), label: z.boolean().optional(), value: Text.optional(), cue: z.string().optional() })).optional(),
      values: z.record(z.string(), z.number()).optional().describe('choropleth: region → number'),
      legend: z.object({ title: Text.optional(), currency: Currency.optional(), compact: z.boolean().optional() }).optional(),
      zoom: z.array(z.object({ to: z.union([z.array(z.string()).min(1), z.literal('all')]), at: At, pad: z.number().min(0).max(2).optional() })).optional().describe('camera steps, in order'),
      markers: z.array(z.object({ lon: z.number().min(-180).max(180), lat: z.number().min(-90).max(90), label: Text.optional(), value: z.number().nonnegative().optional().describe('sizes the dot (area ∝ value)'), display: Text.optional(), tone: z.enum(['accent', 'ink']).optional(), cue: z.string().optional() })).optional(),
      title: Text.optional(), context: z.boolean().optional().describe('neighbouring countries in grey (India map)'), at: At, box: Box,
    }).superRefine((p, ctx) => {
      const m = MAPS[p.map];
      const check = (k: string, path: (string | number)[]) => { if (!findRegionId(m, k)) ctx.addIssue({ code: 'custom', path, message: `no region "${k}" on the ${p.map} map` }); };
      p.highlight?.forEach((h, i) => check(h.id, ['highlight', i, 'id']));
      Object.keys(p.values ?? {}).forEach((k) => check(k, ['values', k]));
      p.zoom?.forEach((z, i) => { if (z.to !== 'all') z.to.forEach((k, j) => check(k, ['zoom', i, 'to', j])); });
    }),
  } as const;
}

/** Which prop gets a scene's on-screen `text`. */
export const NUMBER_MAP_TEXT_PROP = { Counter: 'label', BigReveal: 'label', UnitConvert: 'label', ScaleLadder: 'title', Map: 'title' } as const;
