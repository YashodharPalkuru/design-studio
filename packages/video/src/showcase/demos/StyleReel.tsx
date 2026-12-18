// A 30 s reel in three styles (Circuit Flow, Living Chart, App Walkthrough) joined by camera moves: the proof that
// library scenes play as one finished piece. Numbers on screen are illustrative. Composition ShowcaseStyleReel;
// flat = true renders the same shots without finish or joins, for a before/after.
import React from 'react';
import { StyleScene, StyleSequence, shotStarts, type SeqShot } from '../../video-core/styles/index.tsx';

export const REEL: SeqShot[] = [
  { scene: 'circuit-flow/trace-flow', seconds: 6.5, join: 'push', exit: { x: 960, y: 540 },
    props: { title: 'GPU', sub: 'thousands of cores', label: 'thousands of small cores, all at once' } },
  { scene: 'circuit-flow/chip-zoom', seconds: 6.5, join: 'match', exit: { x: 955, y: 540, r: 230 },
    props: { title: 'Inside the chip', items: ['CORES', 'CACHE', 'GRAPHICS', 'MEMORY I/O', 'PADS'] } },
  { scene: 'chart-story/line-reveal', seconds: 6.5, join: 'whip', enter: { x: 220, y: 870, r: 14 },
    props: { title: 'Compute used to train AI', label: 'relative, illustrative', sub: 'the turn', values: [3, 4, 4, 5, 7, 6, 8, 12, 19, 31, 52, 70], items: ['2|CPUs only', '7|GPUs arrive', '11|today'] } },
  { scene: 'screen-walkthrough/terminal-type', seconds: 8, join: 'push', exit: { x: 960, y: 600 },
    props: { title: '~/models', items: ['$ python train.py --gpus 8', 'loading 1.2B tokens', '> epoch 1/3', 'loss 2.31', '> epoch 2/3', 'loss 1.48', '> epoch 3/3', 'loss 0.97   done in 41 min'] } },
  { scene: 'chart-story/bar-build', seconds: 6,
    props: { title: 'AI chips shipped', label: 'millions, illustrative', sub: 'One year changed the curve' } },
];
export const REEL_FRAMES = Math.round(shotStarts(REEL).total * 30);
export const FLAT_FRAMES = Math.round(REEL.reduce((a, s) => a + s.seconds, 0) * 30);

export const StyleReel: React.FC<{ flat?: boolean }> = ({ flat }) => flat
  ? <StyleSequence shots={REEL.map((s) => ({ ...s, join: 'cut', finish: false }))} render={(s) => <StyleScene scene={s.scene} props={s.props} finish={false} />} />
  : <StyleSequence shots={REEL} render={(s) => <StyleScene scene={s.scene} props={s.props} finish={s.finish} />} />;
