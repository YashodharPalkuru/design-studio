// YouTube channel-art specs for @BitExplorer. Pure data; test/bit-branding.test.ts checks the maths.
// Source: YouTube Help "Manage your channel branding" (support.google.com/youtube/answer/10456525), "End screens"
// (answer/6388789), "Custom thumbnails" (answer/72431). Checked 10 Dec 2026.

export type Rect = { x: number; y: number; w: number; h: number };
const centred = (W: number, H: number, w: number, h: number): Rect => ({ x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) });

export const CHANNEL = { name: 'Bit Explorer', handle: '@BitExplorer', tagline: 'How things actually work', langs: ['English', 'हिंदी', 'తెలుగు'] } as const;

/** Banner: upload 2560x1440 (recommended, TV); minimum 2048x1152 with 1235x338 text-and-logo safe area. Max 6 MB. */
const BW = 2560, BH = 1440, k = BW / 2048;
export const BANNER = {
  width: BW, height: BH, maxBytes: 6 * 1024 * 1024,
  /** Visible everywhere (phones included): logos and text only here. 1235x338 at 2048 wide, scaled to 2560. */
  safe: centred(BW, BH, 1235 * k, 338 * k),
  /** Desktop shows a full-width strip of the safe height; edges beyond the safe box are cropped on smaller screens. */
  desktop: centred(BW, BH, BW, 338 * k),
  /** TV shows the whole image. */
  tv: { x: 0, y: 0, w: BW, h: BH } as Rect,
};

/** Profile picture: upload 800x800 (square, PNG), shown as a circle down to 98x98. Max 15 MB, no animated GIF. */
export const PROFILE = { width: 800, height: 800, displayMin: 98, maxBytes: 15 * 1024 * 1024 } as const;

/** Video watermark (branding): square, min 150x150, under 1 MB. 300x300 gives a sharp 2x. */
export const WATERMARK = { width: 300, height: 300, min: 150, maxBytes: 1024 * 1024 } as const;

/**
 * End screen: last 5-20 s of a video of 25 s or more; up to 4 elements on 16:9.
 * Slots are where we leave room for YouTube's elements (placed by hand in Studio; they are resizable, so these are our layout,
 * not YouTube's fixed sizes). Custom element images should be at least 300x300.
 */
export const END_SCREEN = {
  width: 1920, height: 1080, seconds: 20, minVideoSeconds: 25, maxElements: 4,
  slots: {
    video1: { x: 1040, y: 150, w: 752, h: 423 } as Rect, // "best for viewer" / latest
    video2: { x: 1040, y: 621, w: 752, h: 423 } as Rect, // series playlist
    subscribe: { x: 128, y: 700, w: 260, h: 260 } as Rect, // circular profile + subscribe
  },
};

/** Playlist / series cover: 16:9 like a thumbnail (1280x720 minimum width 640; max 50 MB at 3840x2160). */
export const PLAYLIST = { width: 1280, height: 720 } as const;

/** Shorts cover frame: 9:16. Keep text out of the bottom ~22% (title, buttons) and the right rail. */
export const SHORTS = { width: 1080, height: 1920, safe: { x: 64, y: 260, w: 1080 - 64 - 160, h: 1920 - 260 - 420 } as Rect } as const;

export const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
export const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Sample series for playlist covers. pose = presenter pose (see avatar-poses.ts). */
export const SERIES = [
  { id: 'inside', kicker: 'Series', title: 'Inside your phone', count: '01', pose: 'explain' },
  { id: 'india', kicker: 'Series', title: 'How India runs', count: '02', pose: 'point' },
  { id: 'numbers', kicker: 'Series', title: 'Big numbers, explained', count: '03', pose: 'think' },
] as const;

/** Profile-picture concepts. mode = theme the concept is drawn in. Default (BitProfile, BitWatermark) = PROFILE_DEFAULT. */
export const PROFILE_DEFAULT = 'wow' as const; // Yash, 11 Dec 2026
export const PROFILE_CONCEPTS = [
  { id: 'classic', mode: 'light', note: 'Head and shoulders on off-white (v1 default)' },
  { id: 'signal', mode: 'light', note: 'Same bust on the red signal colour' },
  { id: 'closeup', mode: 'light', note: 'Extreme close-up: quiff + round glasses' },
  { id: 'dots', mode: 'light', note: 'Presenter through a dot-matrix screen, solid red badge' },
  { id: 'glyph', mode: 'light', note: 'Dot-matrix B monogram, red last pixel' },
  { id: 'lens', mode: 'light', note: 'Magnifier over the face: the explorer' },
  { id: 'wow', mode: 'light', note: 'Peeking up, surprised, on red (chosen default)' },
  { id: 'space', mode: 'dark', note: 'Space suit wave, red planet' },
  { id: 'orbit', mode: 'light', note: 'Ring of orbiting bits, red satellite' },
  { id: 'scope', mode: 'light', note: 'Viewfinder ring with ticks, red notch' },
  { id: 'idea', mode: 'light', note: 'Curious, pointing up at a bulb' },
  { id: 'split', mode: 'light', note: 'Light/dark diagonal: both modes' },
  { id: 'wordmark', mode: 'dark', note: 'No face: red dot + "bit"' },
] as const;
export type ProfileConceptId = (typeof PROFILE_CONCEPTS)[number]['id'];
