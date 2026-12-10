// Claims sheet (zod 4): every fact a video states, with sources and a human verification flag.
// One sheet per storyboard: stories/<story>.claims.json. JSON Schema: npm run bit:facts -- schema
import { z } from 'zod';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
const Id = z.string().regex(/^[a-z0-9-]+$/, 'kebab-case id');

export const SourceType = z.enum(['primary', 'secondary', 'tertiary'])
  .describe('primary = the organisation, paper, filing or dataset itself; secondary = reporting on it; tertiary = encyclopedia/aggregator');

export const Source = z.object({
  url: z.string().url().describe('https link to the exact page, not a homepage'),
  title: z.string().min(1),
  publisher: z.string().min(1).describe('Shown on the end card and in the description, e.g. "Intel"'),
  type: SourceType,
  published: z.string().optional().describe('Publication date or year, as the page gives it'),
  quote: z.string().optional().describe('The sentence on the page that supports the claim (short)'),
}).meta({ id: 'ClaimSource' });

export const Confidence = z.enum(['high', 'medium', 'low']);
/** Research verdict, same values as the bit-explorer-research skill. Separate from `verified`, which only a person sets. */
export const STATUSES = ['VERIFIED', 'ESTIMATE', 'WEAK', 'STALE', 'WRONG', 'UNVERIFIED'] as const;
export const Status = z.enum(STATUSES);

export const Claim = z.object({
  id: Id,
  text: z.string().min(1).describe('The claim as one plain sentence'),
  kind: z.enum(['number', 'date', 'name', 'fact', 'quote']),
  values: z.array(z.number()).optional().describe('Numbers this claim covers (years, counts). The checker matches on-screen and spoken numbers against these'),
  phrases: z.array(z.string()).optional().describe('English phrases this claim covers when there is no digit, e.g. "billions of tiny switches"'),
  scenes: z.array(Id).min(1).describe('Storyboard scene ids where the claim is said or shown'),
  sources: z.array(Source).describe('At least one; primary first'),
  checked: Day.describe('Date the sources were last opened and read'),
  confidence: Confidence,
  status: Status.optional().describe('bit-explorer-research verdict: ESTIMATE needs a hedge in narration; WEAK hedge or cut; STALE re-check; WRONG/UNVERIFIED never ship'),
  ref: z.string().optional().describe('Row id in the research notes (bit-explorer-research C1, C2…)'),
  onScreenCite: z.string().optional().describe('≤ 6-word source tag for a hero number or chart, e.g. "Source: Intel"'),
  verified: z.boolean().describe('true only after a PERSON has opened the sources and confirmed the claim'),
  verifiedBy: z.string().optional(),
  notes: z.string().optional(),
}).meta({ id: 'Claim' });

/** Human sign-off gates, matching docs/bit-explorer.md "Pipeline with human gates". */
export const GATES = ['topic', 'research', 'script', 'storyboard', 'translation-hi', 'translation-te', 'voice', 'stills', 'final', 'thumbnail', 'disclosure'] as const;
export const Gate = z.enum(GATES);
export type GateT = z.infer<typeof Gate>;
/** Checker modes: which sign-offs must exist and how strict verification is. */
export const STAGES = { draft: [], voice: ['topic', 'research', 'script', 'storyboard', 'translation-hi', 'translation-te'], upload: [...GATES] } as const satisfies Record<string, readonly GateT[]>;
export type Stage = keyof typeof STAGES;

export const Signoff = z.object({ by: z.string().min(1), date: Day, note: z.string().optional() });

export const ClaimsSheet = z.object({
  $schema: z.string().optional(),
  story: Id.describe('Storyboard id this sheet belongs to'),
  claims: z.array(Claim),
  names: z.array(z.string()).optional().describe('Proper names that contain digits (Intel 4004, Pentium 4). Their digits are not treated as claims'),
  exempt: z.array(z.object({ scene: Id.optional(), value: z.number().optional(), phrase: z.string().optional(), reason: z.string().min(1) })).optional()
    .describe('Numbers that are not factual claims (e.g. "step 3"). Give a reason'),
  signoff: z.partialRecord(Gate, Signoff).optional().describe('Who approved each pipeline gate, and when'),
}).superRefine((s, ctx) => {
  const seen = new Set<string>();
  s.claims.forEach((c, i) => { if (seen.has(c.id)) ctx.addIssue({ code: 'custom', path: ['claims', i, 'id'], message: `duplicate claim id ${c.id}` }); seen.add(c.id); });
});

export type ClaimsSheetT = z.infer<typeof ClaimsSheet>;
export type ClaimT = z.infer<typeof Claim>;
export type SourceT = z.infer<typeof Source>;

export function claimsJsonSchema() {
  return { title: 'Bit Explorer claims sheet', ...z.toJSONSchema(ClaimsSheet, { io: 'input', unrepresentable: 'any' }) };
}
