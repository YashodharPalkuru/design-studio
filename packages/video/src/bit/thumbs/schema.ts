// Thumbnail slots (zod). Pure: no React, so Node tests and the JSON Schema export can import it.
import { z } from 'zod';
import { EXPRESSIONS, POSE_NAMES } from '../avatar/rig.ts';
import { ICON_NAMES } from '../../video-core/icons/library.ts';
import { L, Text } from '../storyboard/schema.ts';

export const LAYOUTS = ['number', 'versus', 'question', 'object', 'split'] as const;
const IconName = z.enum(ICON_NAMES as [string, ...string[]]);
export const Callout = z.object({
  kind: z.enum(['circle', 'arrow', 'badge']),
  x: z.number(), y: z.number().describe('target point, 1080-reference px'),
  r: z.number().optional().describe('circle radius'), text: Text.optional().describe('badge text'),
});
export const Thumb = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  layout: z.enum(LAYOUTS),
  text: L.describe('Main words, 4 or fewer'), accent: Text.optional(), kicker: Text.optional(),
  number: z.string().optional().describe('number layout: "10x", "₹1", "99%"'),
  icon: IconName.optional(), icon2: IconName.optional().describe('versus / split: second object'),
  labels: z.tuple([Text, Text]).optional().describe('versus / split: caption under each object'),
  avatar: z.object({ pose: z.enum(POSE_NAMES).optional(), expression: z.enum(EXPRESSIONS).optional() }).optional(),
  callouts: z.array(Callout).max(3).default([]),
});
export const Thumbs = z.object({ $schema: z.string().optional(), thumbs: z.array(Thumb).min(1) });
export type ThumbT = z.infer<typeof Thumb>;
export const thumbsJsonSchema = () => z.toJSONSchema(Thumbs, { io: 'input', unrepresentable: 'any' });
