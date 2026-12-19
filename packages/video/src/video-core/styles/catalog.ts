// Scene metadata (no JSX, so node scripts can read it): what each scene fits, its intents and length.
export type SceneMeta = { style: string; id: string; title: string; fits: string; intents: string[]; seconds: number; family: string; /** Seconds into the scene where something lands: a stamp, a click, a label (the sound step puts an effect there). */ hits?: number[] };
export const SCENE_CATALOG: SceneMeta[] = [
  { family: 'titles', style: 'secret-agent', id: 'iris-title', title: 'Iris title', fits: 'the opening title or a big reveal', intents: ['section', 'reveal'], seconds: 4.5 },
  { family: 'titles', style: 'secret-agent', id: 'dossier', title: 'Dossier card', fits: 'facts about one subject, a profile', intents: ['context', 'count'], seconds: 4.5 , hits: [3.2] },
  { family: 'titles', style: 'swiss-grid', id: 'grid-chapter', title: 'Grid chapter card', fits: 'a new chapter', intents: ['section'], seconds: 3.5 },
  { family: 'titles', style: 'swiss-grid', id: 'big-number', title: 'Big number', fits: 'one number that matters', intents: ['count', 'punchline'], seconds: 3.5 },
  { family: 'titles', style: 'word-flash', id: 'word-cuts', title: 'Word cuts', fits: 'a hook or punchline said fast', intents: ['punchline'], seconds: 3 },
  { family: 'titles', style: 'word-flash', id: 'word-stack', title: 'Word stack', fits: 'a short statement to land', intents: ['punchline', 'breath'], seconds: 3 },
  { family: 'titles', style: 'silhouette-beat', id: 'silhouette-walk', title: 'Silhouette walk', fits: 'an opener on music, people moving', intents: ['establish', 'section'], seconds: 4 },
  { family: 'titles', style: 'silhouette-beat', id: 'silhouette-count', title: 'Silhouette count', fits: 'counting things on the beat', intents: ['count'], seconds: 3.5 },
  { family: 'titles', style: 'print-scroll', id: 'paper-scroll', title: 'Paper scroll', fits: 'a chain of steps in one move', intents: ['cause', 'context'], seconds: 6 },
  { family: 'titles', style: 'print-scroll', id: 'press-reveal', title: 'Press reveal', fits: 'a key sentence to remember', intents: ['punchline', 'breath'], seconds: 4 },
  { family: 'titles', style: 'neon-sign', id: 'neon-title', title: 'Neon title', fits: 'a title with night mood', intents: ['section', 'establish'], seconds: 3.5 },
  { family: 'titles', style: 'neon-sign', id: 'neon-wires', title: 'Neon wires', fits: 'three things connected', intents: ['cause'], seconds: 4 },
];
SCENE_CATALOG.push(
  { family: 'where', style: 'orbit-view', id: 'zoom-to-site', title: 'Zoom to site', fits: 'a place on Earth: where something is', intents: ['establish', 'focus', 'reveal'], seconds: 6 },
  { family: 'where', style: 'orbit-view', id: 'range-line', title: 'Range line', fits: 'the distance between two places', intents: ['compare', 'count'], seconds: 4.5 },
  { family: 'where', style: 'map-story', id: 'route-draw', title: 'Route draw', fits: 'a journey or a route through cities', intents: ['cause', 'context'], seconds: 5 },
  { family: 'where', style: 'map-story', id: 'region-fill', title: 'Region fill', fits: 'a number per region, which places lead', intents: ['compare', 'count'], seconds: 5 },
  { family: 'where', style: 'orbit-view', id: 'imagery-dive', title: 'Imagery dive', fits: 'a real place from orbit down to the street, on real imagery', intents: ['establish', 'focus', 'reveal'], seconds: 5.5 },
  { family: 'where', style: 'metro-map', id: 'network-grow', title: 'Network grow', fits: 'a system of connected parts', intents: ['context', 'cause'], seconds: 4.5 },
  { family: 'where', style: 'metro-map', id: 'line-journey', title: 'Line journey', fits: 'steps in order, one after another', intents: ['cause', 'focus'], seconds: 5.5 },
);
SCENE_CATALOG.push(
  { family: 'numbers', style: 'chart-story', id: 'bar-build', title: 'Bar build', fits: 'numbers over time, the one that stands out', intents: ['count', 'compare'], seconds: 4.5 , hits: [0.3, 0.52, 0.74, 0.96, 1.18, 1.4, 2.6] },
  { family: 'numbers', style: 'chart-story', id: 'line-reveal', title: 'Line reveal', fits: 'a trend and the moment it turned', intents: ['cause', 'reveal'], seconds: 4.5 , hits: [2.0] },
  { family: 'numbers', style: 'scope-maths', id: 'scope-wave', title: 'Scope wave', fits: 'a wave or signal changing', intents: ['focus', 'cause'], seconds: 4.5 },
  { family: 'numbers', style: 'scope-maths', id: 'lissajous', title: 'Lissajous', fits: 'two signals combined, a pattern', intents: ['reveal', 'breath'], seconds: 5 },
  { family: 'numbers', style: 'holo-spec', id: 'hud-scan', title: 'HUD scan', fits: 'a device and its key specs', intents: ['focus', 'context'], seconds: 5 },
  { family: 'numbers', style: 'holo-spec', id: 'spec-panels', title: 'Spec panels', fits: 'several readings at once', intents: ['count', 'compare'], seconds: 4 },
  { family: 'numbers', style: 'circuit-flow', id: 'power-path', title: 'Power path', fits: 'how power or a signal travels through parts, step by step', intents: ['cause', 'establish', 'reveal'], seconds: 5 , hits: [0.3, 1.0, 1.7, 2.4, 3.1, 3.8] },
  { family: 'numbers', style: 'circuit-flow', id: 'trace-flow', title: 'Trace flow', fits: 'data or power flowing into a chip', intents: ['cause', 'establish'], seconds: 4.5 , hits: [1.0, 1.5] },
  { family: 'numbers', style: 'circuit-flow', id: 'chip-zoom', title: 'Chip zoom', fits: 'the parts of a chip', intents: ['focus', 'reveal'], seconds: 4.5 , hits: [0.6, 1.8, 2.1, 2.4, 2.7, 3.0] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'browser-walk', title: 'Browser walk', fits: 'how to use an app or website', intents: ['cause', 'focus'], seconds: 5 , hits: [1.6, 2.9, 4.2] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'terminal-type', title: 'Terminal', fits: 'commands and what the computer answers', intents: ['cause', 'reveal'], seconds: 5 , hits: [0.3] },
);
SCENE_CATALOG.push(
  { family: 'inside', style: 'blueprint-cutaway', id: 'cutaway-callouts', title: 'Cutaway callouts', fits: 'what is inside a machine, part by part', intents: ['focus', 'reveal'], seconds: 6 },
  { family: 'inside', style: 'blueprint-cutaway', id: 'spec-sheet', title: 'Spec sheet', fits: 'a machine and its key numbers', intents: ['count', 'context'], seconds: 5 },
  { family: 'inside', style: 'heat-vision', id: 'heat-reveal', title: 'Heat reveal', fits: 'where the heat is, what is hot', intents: ['reveal', 'focus'], seconds: 5 },
  { family: 'inside', style: 'heat-vision', id: 'heat-compare', title: 'Heat compare', fits: 'hot vs cool, two things side by side', intents: ['compare'], seconds: 5 },
  { family: 'inside', style: 'laser-scan', id: 'point-sweep', title: 'Point sweep', fits: 'a place or object built from a scan', intents: ['establish', 'reveal'], seconds: 5 },
  { family: 'inside', style: 'laser-scan', id: 'scan-measure', title: 'Scan measure', fits: 'a size or distance measured exactly', intents: ['count', 'focus'], seconds: 5 },
  { family: 'inside', style: 'archive-table', id: 'photo-slide', title: 'Photo slide', fits: 'old photos and records of the past', intents: ['context', 'establish'], seconds: 5.5 },
  { family: 'inside', style: 'archive-table', id: 'document-mark', title: 'Document mark', fits: 'a key line in a real document', intents: ['focus', 'reveal'], seconds: 5 },
  { family: 'inside', style: 'dark-report', id: 'slow-push-quote', title: 'Slow push quote', fits: 'a serious quote or turning point', intents: ['breath', 'punchline'], seconds: 5.5 },
  { family: 'inside', style: 'dark-report', id: 'radar-find', title: 'Radar find', fits: 'searching, then finding the thing that matters', intents: ['reveal', 'focus'], seconds: 5.5 },
  { family: 'inside', style: 'dark-report', id: 'date-stamp', title: 'Date stamp', fits: 'when and where it happened', intents: ['establish', 'section'], seconds: 4.5 },
);
SCENE_CATALOG.push(
  { family: 'worlds', style: 'scale-zoom', id: 'size-ladder', title: 'Size ladder', fits: 'how big things are, from tiny to huge', intents: ['count', 'reveal', 'establish'], seconds: 6.5 },
  { family: 'worlds', style: 'scale-zoom', id: 'size-compare', title: 'Size compare', fits: 'a few things side by side, which is bigger', intents: ['compare'], seconds: 4.5 },
  { family: 'worlds', style: 'history-comic', id: 'panel-strip', title: 'Panel strip', fits: 'three moments of history, told as a comic', intents: ['cause', 'context'], seconds: 5 },
  { family: 'worlds', style: 'history-comic', id: 'comic-timeline', title: 'Comic timeline', fits: 'dates in order, a timeline', intents: ['context', 'section'], seconds: 6 },
  { family: 'worlds', style: 'manga-action', id: 'speed-lines-hit', title: 'Speed lines hit', fits: 'the big moment, a punchline with impact', intents: ['punchline', 'reveal'], seconds: 3 },
  { family: 'worlds', style: 'manga-action', id: 'panel-page', title: 'Panel page', fits: 'a quick build-up in a few beats', intents: ['cause', 'reveal'], seconds: 5.5 },
  { family: 'worlds', style: 'pixel-diorama', id: 'pixel-walk', title: 'Pixel walk', fits: 'a chapter opener, a journey begins', intents: ['establish', 'section'], seconds: 5.5 },
  { family: 'worlds', style: 'pixel-diorama', id: 'quest-map', title: 'Quest map', fits: 'stages of a journey on a map', intents: ['context', 'cause'], seconds: 6 },
  { family: 'worlds', style: 'lowpoly-world', id: 'island-orbit', title: 'Island orbit', fits: 'a small world and its places', intents: ['establish', 'context'], seconds: 5.5 },
  { family: 'worlds', style: 'lowpoly-world', id: 'tiny-build', title: 'Tiny build', fits: 'something growing, piece by piece', intents: ['count', 'cause'], seconds: 5 },
);

/** Library styles renamed after 0.11.0; their old names still resolve in sceneOf. */
export const STYLE_ALIASES: Record<string, string> = { 'hologram-hud': 'holo-spec', 'circuit-board': 'circuit-flow', 'dark-documentary': 'dark-report' };
SCENE_CATALOG.push(
  { family: 'worlds', style: 'comic', id: 'reading-row', title: 'Reading row', fits: 'a question, the thing, the answer: a cause and its effect in three panels', intents: ['cause', 'context'], seconds: 5.5, hits: [0.2, 1.9, 3.5, 4.05] },
  { family: 'worlds', style: 'comic', id: 'big-word', title: 'Big word', fits: 'a single key word or number said aloud', intents: ['punchline', 'focus'], seconds: 4.5, hits: [1.1] },
  { family: 'worlds', style: 'comic', id: 'side-by-side', title: 'Side by side', fits: 'two things to compare', intents: ['compare'], seconds: 4.5, hits: [0.1, 0.6, 2.2] },
  { family: 'worlds', style: 'comic', id: 'ink-count', title: 'Ink count', fits: 'a small count said aloud (up to about six)', intents: ['count'], seconds: 4.5, hits: [0.5, 1.05, 1.6, 2.15, 2.7] },
);
