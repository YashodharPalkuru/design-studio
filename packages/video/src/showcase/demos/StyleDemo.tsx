// A demo film per style: every scene of one style in a row, joined by its camera moves, with finish on. The proof
// that a style holds up as a 25-40 s piece, not just as single scenes. Composition ShowcaseStyleDemo, prop `style`.
import React from 'react';
import { StyleScene, StyleSequence, shotStarts, SCENE_CATALOG, type SeqShot } from '../../video-core/styles/index.tsx';

const JOINS: SeqShot['join'][] = ['push', 'match', 'whip', 'dissolve'];

/** The shots of one style's demo, in catalog order (or `order` when given). */
export const demoShots = (style: string, order?: string[]): SeqShot[] => {
  const ids = order ?? SCENE_CATALOG.filter((s) => s.style === style).map((s) => s.id);
  return ids.map((id, i) => {
    const c = SCENE_CATALOG.find((s) => s.style === style && s.id === id);
    return { scene: `${style}/${id}`, seconds: Math.max(5, (c?.seconds ?? 5) + 0.5), join: JOINS[i % JOINS.length] };
  });
};

/** Story order for the styles that have one; the rest play in catalog order. */
export const DEMO_ORDER: Record<string, string[]> = {
  'circuit-flow': ['map-board', 'trace-flow', 'power-path', 'timestamp-tags', 'chip-zoom'],
  'holo-spec': ['hud-scan', 'target-lock', 'local-explode', 'spec-panels', 'rolling-value', 'version-swap'],
  'screen-walkthrough': ['browser-walk', 'terminal-type', 'state-takeover', 'spotlight-freeze'], // the scenes number their steps 1-4
  'blueprint-cutaway': ['spec-sheet', 'cutaway-callouts', 'ruler-at-scale', 'layer-lift'], // kettle first, then the phone
  comic: ['reading-row', 'side-by-side', 'ink-count', 'big-word'],
};

export const demoFrames = (style: string) => Math.round(shotStarts(demoShots(style, DEMO_ORDER[style])).total * 30);

export const StyleDemo: React.FC<{ style: string }> = ({ style }) => (
  <StyleSequence shots={demoShots(style, DEMO_ORDER[style])} render={(s) => <StyleScene scene={s.scene} props={s.props} finish={s.finish} />} />
);
