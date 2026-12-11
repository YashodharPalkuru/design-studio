/**
 * Bit Explorer visual standard v1.0 (2026-12-11) as typed constants.
 * Source of truth for the words: bit-explorer-studio docs/standards/visual-standard.md. Change both together.
 * Sizes are px at 1920x1080 (scale with the frame via the theme's px()).
 */
export const standard = {
  version: '1.0',
  date: '2026-12-11',
  /** Pace, measured by bit-explorer-studio pipeline/scripts/motion_bench.py. */
  pace: {
    /** Longest run with no visible change, seconds. Hard limit. */
    maxFrozenS: 1.5,
    /** Longest gap between big changes, seconds. */
    maxBeatGapS: 2.8,
    /** Target spacing of big changes, seconds. */
    beatEveryS: [1.6, 2.8] as const,
    /** A beat must change at least this share of the screen. */
    minBeatArea: 0.01,
  },
  framing: {
    /** Empty outer band, share of width / height (96 px / 75 px at 1080p). */
    safe: { x: 0.05, y: 0.07 },
    /** Centre of content, share of width and height. */
    focalBand: [0.45, 0.55] as const,
    /** Share of the screen that is solid content (median over the video). */
    solid: [0.08, 0.15] as const,
    /** Content spans at least this share of the frame. */
    minSpan: 0.5,
  },
  size: {
    /** Key words (captions, keyword pills): Inter 600. Not bigger, it covers the picture. */
    keyword: 92,
    /** Labels: Space Mono uppercase, 40-45 px. */
    label: { min: 40, max: 45, default: 44 },
    /** Card numbers (Space Grotesk 600) and big readouts. */
    cardNumber: 76,
    readout: 104,
    /** Hero object height in close shots, share of frame height; hero numbers up to 0.4. */
    heroMin: 0.25,
    heroNumberMax: 0.4,
    /** Line widths: minimum, and lines that carry meaning. */
    line: { min: 6, meaning: [8, 12] as const },
  },
  type: {
    text: 'Inter', textWeights: [400, 500] as const, keywordWeight: 600,
    number: 'Space Grotesk', numberWeight: 600,
    label: 'Space Mono',
  },
  /** No channel default: picked per video, stored as storyboard meta.theme. */
  themes: ['dark', 'light'] as const,
  /** Same safe area as the videos: 5% / 7% = 64 px / 50 px at 1280x720. */
  thumbnail: { w: 1280, h: 720, safe: { x: 64, y: 50 } },
} as const;

export type Standard = typeof standard;

/** Pass/fail for measured scores (motion_bench output). Unknown fields are skipped. */
export function checkScores(s: { longestFrozenS?: number; longestGapS?: number; solidMedian?: number; centreX?: number }) {
  const fails: string[] = [];
  const { pace, framing } = standard;
  if (s.longestFrozenS != null && s.longestFrozenS > pace.maxFrozenS) fails.push(`still ${s.longestFrozenS}s > ${pace.maxFrozenS}s`);
  if (s.longestGapS != null && s.longestGapS > pace.maxBeatGapS) fails.push(`gap ${s.longestGapS}s > ${pace.maxBeatGapS}s`);
  if (s.solidMedian != null && (s.solidMedian < framing.solid[0] || s.solidMedian > framing.solid[1])) fails.push(`solid ${Math.round(s.solidMedian * 100)}% outside ${Math.round(framing.solid[0] * 100)}-${Math.round(framing.solid[1] * 100)}%`);
  if (s.centreX != null && (s.centreX < framing.focalBand[0] || s.centreX > framing.focalBand[1])) fails.push(`centre ${Math.round(s.centreX * 100)}% outside ${Math.round(framing.focalBand[0] * 100)}-${Math.round(framing.focalBand[1] * 100)}%`);
  return { ok: fails.length === 0, fails };
}
