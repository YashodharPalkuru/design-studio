// A demo film per style: every scene of one style in a row, joined by its camera moves, with finish on. The proof
// that a style holds up as a 25-40 s piece, not just as single scenes. Composition ShowcaseStyleDemo, prop `style`.
import React from 'react';
import { StyleScene, StyleSequence, shotStarts, SCENE_CATALOG, type SeqShot } from '../../video-core/styles/index.tsx';
import { PREVIEW_PROPS } from './StyleSheet.tsx';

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
  'night-glow': ['wheels-write', 'circle-wave', 'formula-turns', 'slices-unroll', 'square-split', 'number-turn', 'slope-zoom', 'speed-dial', 'tiny-steps', 'strips-add', 'waves-paint'], // the format's own order: wow, look inside, the click, more ideas, where it is used
  comic: ['reading-row', 'side-by-side', 'ink-count', 'big-word'],
  'dark-report': ['date-stamp', 'radar-find', 'radial-ping', 'motion-echo', 'rewrite-time', 'slow-push-quote'], // the place and year, what was found, how far it reached, the machine that moved, the place changed, what it meant
  'heat-vision': ['scan-to-heat', 'heat-reveal', 'travelling-split', 'heat-compare', 'isotherm-alarm'], // see it plainly, see its heat, find what hides, measure two, then count what is over the limit
  'orbit-view': ['zoom-to-site', 'range-line', 'imagery-dive', 'time-rings', 'colour-returns'], // find the place from orbit, measure from it, go down into it, watch it change over years, then see the one patch that came back
};

/** Story films: one subject carried through every shot (numbers illustrative). They replace the plain scene run. */
export const STORIES: Record<string, SeqShot[]> = {
  comic: [
    { scene: 'comic/reading-row', seconds: 6.5, join: 'push', props: { title: 'HOT!', sub: 'Why does it get warm?', label: 'phone', items: ['You plug in your phone', 'Power rushes into the cell', 'Some of it turns to heat'] } },
    { scene: 'comic/side-by-side', seconds: 5.5, join: 'whip', props: { title: '9x THE POWER', items: ['FAST CHARGER|battery|45 W', 'OLD CHARGER|battery|5 W'] } },
    { scene: 'comic/ink-count', seconds: 5.5, join: 'match', props: { title: 'ALL OF IT WARMS', items: ['Charger|bulb', 'Cell|battery', 'Chip|chip', 'Phone|phone'] } },
    { scene: 'comic/big-word', seconds: 5.5, props: { title: '1 IN 10', sub: 'watts lost as heat while it charges', label: 'battery' } },
  ],
  'screen-walkthrough': [
    { scene: 'screen-walkthrough/browser-walk', seconds: 6, join: 'push', props: { title: 'Today', sub: 'Five tasks to ship dark mode', label: '1 · Plan it', items: ['Pick the dark colours|Design', 'Fix the contrast|Design', 'Test on a phone|Test', 'Update the docs|Docs', 'Ship dark mode|Release'] } },
    { scene: 'screen-walkthrough/terminal-type', seconds: 6, join: 'push', props: { title: 'npm run build', sub: 'The dark theme builds while you watch', label: '2 · Build it' } },
    { scene: 'screen-walkthrough/state-takeover', seconds: 6, join: 'match', props: { sub: 'Every window follows the switch', label: '3 · Switch it on' } },
    { scene: 'screen-walkthrough/spotlight-freeze', seconds: 6, props: { title: 'Sending undone', sub: 'A typo caught before the team saw it', label: '4 · Tell the team', items: ['Dark mode is live', 'Re: contrast fixes', 'Docs updated', 'Phone test notes', 'Release checklist'] } },
  ],
  'blueprint-cutaway': [
    { scene: 'blueprint-cutaway/spec-sheet', seconds: 6, join: 'push' },
    { scene: 'blueprint-cutaway/cutaway-callouts', seconds: 7, join: 'match' },
    { scene: 'blueprint-cutaway/ruler-at-scale', seconds: 6.5 },
  ],
};

const shotsOf = (style: string) => STORIES[style] ?? demoShots(style, DEMO_ORDER[style]);
export const demoFrames = (style: string) => Math.round(shotStarts(shotsOf(style)).total * 30);

/** Scenes that take pictures get the same preview pictures in the film as in their clips. */
export const StyleDemo: React.FC<{ style: string }> = ({ style }) => (
  <StyleSequence shots={shotsOf(style)} render={(s) => <StyleScene scene={s.scene} props={PREVIEW_PROPS[s.scene] ? { ...PREVIEW_PROPS[s.scene](), ...s.props } : s.props} finish={s.finish} />} />
);
