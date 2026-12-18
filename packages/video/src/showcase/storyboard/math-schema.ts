// Storyboard schema entries for maths scenes. storyboard/schema.ts spreads mathProps(...) into its component list.
// Formulas (tex, fn) are plain strings: maths reads the same in en / hi / te. Titles are localized Text.
import { z } from 'zod';
import { SHAPES } from '../../video-math/morph.ts';
import { checkExpr, checkExpr2 } from '../../video-math/expr.ts';

type Shared = { Text: z.ZodType; At: z.ZodType };

export function mathProps({ Text, At }: Shared) {
  const Tone = z.enum(['v1', 'v2', 'v3', 'v4', 'ink', 'ink2', 'accent']).describe('v1–v4: one colour per quantity for the whole video; accent = the answer').meta({ id: 'MathTone' });
  const Tex = z.string().min(1).describe('TeX (MathJax base + ams), e.g. "x = \\\\frac{8}{2}"');
  const Expr = z.string().min(1).describe('Formula in x (mathjs), e.g. "2*x + 3", "sin(x)/x", "x^2"').superRefine((s, ctx) => { const e = checkExpr(s); if (e) ctx.addIssue({ code: 'custom', message: e }); });
  const Range = z.tuple([z.number(), z.number()]).refine((r) => r[1] > r[0], 'max must be > min');
  const DPt = z.tuple([z.number(), z.number()]).describe('[x, y] in data units');
  const Pt = z.object({ x: z.number(), y: z.number() }).describe('1080-reference px');
  const ms = z.number().positive().optional();
  const Expr2 = z.string().min(1).describe('Formula in x and y (mathjs), e.g. "x + sin(y)", "sin(x)*cos(y)"').superRefine((s, ctx) => { const e = checkExpr2(s); if (e) ctx.addIssue({ code: 'custom', message: e }); });
  const Step = z.union([z.number().positive(), z.enum(['pi', 'pi/2', 'pi/3', 'pi/4'])]).optional().describe('tick spacing; pi steps label as π, π/2...');
  const V3 = z.tuple([z.number(), z.number(), z.number()]);
  return {
    Equation: z.object({
      steps: z.array(z.object({ tex: Tex, at: At, ms, hints: z.record(z.string(), z.string()).optional().describe('glyph key equivalences, e.g. {"2B":"2212"} turns + into −') })).min(1),
      x: z.number().optional(), y: z.number().optional(), size: z.number().positive().optional(), align: z.enum(['=', 'center']).optional(),
      colors: z.record(z.string(), Tone).optional().describe('colour by TeX token: {"x":"v1"}'),
      answer: z.object({ at: At, tone: Tone.optional() }).optional().describe('box round the last step'),
      title: Text.optional(), at: At,
    }),
    Graph: z.object({
      x: Range, y: Range, box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(), grid: z.boolean().optional(), xStep: Step, yStep: Step, title: Text.optional(), at: At,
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
    WarpGrid: z.object({
      x: z.number().optional(), y: z.number().optional(), unit: z.number().positive().optional(), range: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
      steps: z.array(z.union([
        z.object({ m: z.tuple([z.number(), z.number(), z.number(), z.number()]).describe('[a, b, c, d] = [[a, b], [c, d]]'), at: At, ms }),
        z.object({ fx: Expr2, fy: Expr2, at: At, ms }).describe('where the ORIGINAL point (x, y) ends up: curved lines'),
      ])).optional().describe('absolute maps, blended in order'),
      shapes: z.array(z.object({ circle: z.object({ cx: z.number(), cy: z.number(), r: z.number().positive() }).optional(), points: z.array(DPt).optional(), closed: z.boolean().optional(), tone: Tone.optional(), at: At })).optional(),
      ghost: z.boolean().optional(), label: z.array(z.object({ tex: Tex, at: At })).optional().describe('formula shown top-left, one per step'), title: Text.optional(), at: At,
    }),
    Surface3D: z.object({
      fn: Expr2.describe('height z as a formula in x and y, e.g. "sin(x)*cos(y)"'), x: Range.optional(), y: Range.optional(), resolution: z.number().int().min(4).max(120).optional(),
      at: At, ms, camera: z.object({ phi: z.number().min(0).max(90).optional(), theta: z.tuple([z.number(), z.number()]).optional(), distance: z.number().positive().optional(), fov: z.number().optional() }).optional(),
      axes: z.boolean().optional(), wire: z.number().min(0).max(1).optional(), label: Tex.optional(), title: Text.optional(),
    }),
    Physics: z.object({
      gravity: V3.optional(), floor: z.boolean().optional(),
      bodies: z.array(z.object({ id: z.string(), shape: z.enum(['box', 'ball', 'cylinder']), size: z.array(z.number().positive()).min(1).max(3).describe('box [w,h,d], ball [r], cylinder [r,h]; metres'),
        pos: V3, rot: V3.optional(), vel: V3.optional(), spin: V3.optional(), fixed: z.boolean().optional(), bounce: z.number().min(0).max(1).optional(), friction: z.number().min(0).optional(), density: z.number().positive().optional(),
        from: z.number().int().min(0).optional().describe('frame it drops in') })).min(1),
      accent: z.array(z.string()).optional().describe('body ids in the accent colour'), tones: z.record(z.string(), Tone).optional(),
      camera: z.object({ pos: V3.optional(), look: V3.optional(), to: V3.optional(), fov: z.number().optional() }).optional(), title: Text.optional(), at: At,
    }).describe('frame-exact rigid-body physics (Rapier, deterministic): drops, bounces, collisions, topples'),
    Brace: z.object({ from: Pt, to: Pt, label: Tex.optional(), tone: Tone.optional(), depth: z.number().optional(), at: At, ms }),
    Angle: z.object({ vertex: Pt, a: Pt, b: Pt, r: z.number().optional(), label: Tex.optional(), tone: Tone.optional(), right: z.boolean().optional(), rays: z.boolean().optional(), at: At, ms }),
    Dimension: z.object({ from: Pt, to: Pt, label: Tex.optional(), offset: z.number().optional(), tone: Tone.optional(), at: At, ms }),
  } as const;
}
