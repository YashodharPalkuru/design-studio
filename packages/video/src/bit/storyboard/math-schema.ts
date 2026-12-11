// Storyboard schema entries for maths scenes. storyboard/schema.ts spreads mathProps(...) into its component list.
// Formulas (tex, fn) are plain strings: maths reads the same in en / hi / te. Titles are localized Text.
import { z } from 'zod';
import { SHAPES } from '../../video-math/morph.ts';
import { checkExpr } from '../../video-math/expr.ts';

type Shared = { Text: z.ZodType; At: z.ZodType };

export function mathProps({ Text, At }: Shared) {
  const Tone = z.enum(['v1', 'v2', 'v3', 'v4', 'ink', 'ink2', 'accent']).describe('v1–v4: one colour per quantity for the whole video; accent = the answer').meta({ id: 'MathTone' });
  const Tex = z.string().min(1).describe('TeX (MathJax base + ams), e.g. "x = \\\\frac{8}{2}"');
  const Expr = z.string().min(1).describe('Formula in x (mathjs), e.g. "2*x + 3", "sin(x)/x", "x^2"').superRefine((s, ctx) => { const e = checkExpr(s); if (e) ctx.addIssue({ code: 'custom', message: e }); });
  const Range = z.tuple([z.number(), z.number()]).refine((r) => r[1] > r[0], 'max must be > min');
  const DPt = z.tuple([z.number(), z.number()]).describe('[x, y] in data units');
  const Pt = z.object({ x: z.number(), y: z.number() }).describe('1080-reference px');
  const ms = z.number().positive().optional();
  return {
    Equation: z.object({
      steps: z.array(z.object({ tex: Tex, at: At, ms, hints: z.record(z.string(), z.string()).optional().describe('glyph key equivalences, e.g. {"2B":"2212"} turns + into −') })).min(1),
      x: z.number().optional(), y: z.number().optional(), size: z.number().positive().optional(), align: z.enum(['=', 'center']).optional(),
      colors: z.record(z.string(), Tone).optional().describe('colour by TeX token: {"x":"v1"}'),
      answer: z.object({ at: At, tone: Tone.optional() }).optional().describe('box round the last step'),
      title: Text.optional(), at: At,
    }),
    Graph: z.object({
      x: Range, y: Range, box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(), grid: z.boolean().optional(), title: Text.optional(), at: At,
      plots: z.array(z.object({ fn: Expr, tone: Tone.optional(), at: At, ms, domain: Range.optional(), label: z.object({ tex: Tex, at: z.number().describe('x where the label sits'), dx: z.number().optional(), dy: z.number().optional() }).optional() })).optional(),
      lines: z.array(z.object({ from: DPt, to: DPt, tone: Tone.optional(), dashed: z.boolean().optional(), at: At, ms })).optional(),
      dots: z.array(z.object({ fn: Expr, from: z.number(), to: z.number(), at: At, ms, tone: Tone.optional(), landTone: Tone.optional(), readout: z.string().optional().describe('live label, {x} and {y} replaced: "x = {x}"'), decimals: z.number().int().min(0).max(4).optional(), pulseAt: At })).optional(),
      labels: z.array(z.object({ tex: Tex, x: z.number(), y: z.number(), tone: Tone.optional(), anchor: z.enum(['left', 'center', 'right']).optional(), at: At })).optional(),
      camera: z.array(z.object({ at: At, ms, x: z.number(), y: z.number(), zoom: z.number().positive().max(8).optional() })).optional().describe('pan/zoom to data points, in order'),
    }),
    Morph: z.object({
      steps: z.array(z.object({ shape: z.enum(SHAPES).optional(), d: z.string().optional().describe('any closed SVG path, centred on 0,0'), at: At, ms, tone: Tone.optional(), label: Tex.optional() })).min(1),
      x: z.number().optional(), y: z.number().optional(), size: z.number().positive().optional(), fill: z.boolean().optional(), title: Text.optional(), at: At,
    }),
    VectorPlane: z.object({
      x: z.number().optional(), y: z.number().optional(), unit: z.number().positive().optional(), range: z.number().int().min(1).max(20).optional(),
      steps: z.array(z.object({ m: z.tuple([z.number(), z.number(), z.number(), z.number()]).describe('[a, b, c, d] = [[a, b], [c, d]]'), at: At, ms })).optional(),
      basis: z.boolean().optional(), square: z.boolean().optional(), showDet: z.boolean().optional(), matrixLabel: z.boolean().optional(),
      vectors: z.array(z.object({ x: z.number(), y: z.number(), tone: Tone.optional(), label: Tex.optional(), at: At })).optional(),
      title: Text.optional(), at: At,
    }),
    Brace: z.object({ from: Pt, to: Pt, label: Tex.optional(), tone: Tone.optional(), depth: z.number().optional(), at: At, ms }),
    Angle: z.object({ vertex: Pt, a: Pt, b: Pt, r: z.number().optional(), label: Tex.optional(), tone: Tone.optional(), right: z.boolean().optional(), rays: z.boolean().optional(), at: At, ms }),
    Dimension: z.object({ from: Pt, to: Pt, label: Tex.optional(), offset: z.number().optional(), tone: Tone.optional(), at: At, ms }),
  } as const;
}
