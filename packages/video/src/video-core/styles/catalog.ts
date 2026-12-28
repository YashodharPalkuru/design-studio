// Scene metadata (no JSX, so node scripts can read it): what each scene fits, its intents and length.
export type SceneMeta = { style: string; id: string; title: string; fits: string; intents: string[]; seconds: number; family: string; /** Seconds into the scene where something lands: a stamp, a click, a label (the sound step puts an effect there). */ hits?: number[]; /** Draws a sung voice's notes (`song` in its props) and runs for as long as its shot, never paced. */ song?: true };
export const SCENE_CATALOG: SceneMeta[] = [
  { family: 'titles', style: 'secret-agent', id: 'iris-title', title: 'Iris title', fits: 'the opening title or a big reveal', intents: ['section', 'reveal'], seconds: 4.5 },
  { family: 'titles', style: 'secret-agent', id: 'dossier', title: 'Dossier card', fits: 'facts about one subject, a profile', intents: ['context', 'count'], seconds: 4.5 , hits: [3.2] },
  { family: 'titles', style: 'swiss-grid', id: 'grid-chapter', title: 'Grid chapter card', fits: 'a new chapter', intents: ['section'], seconds: 3.5 },
  { family: 'titles', style: 'swiss-grid', id: 'big-number', title: 'Big number', fits: 'one number that matters', intents: ['count', 'punchline'], seconds: 3.5 },
  { family: 'titles', style: 'swiss-grid', id: 'the-exception', title: 'The exception', fits: 'the one that breaks the rule: an outlier, the odd case, the thing that does not fit', intents: ['focus', 'compare'], seconds: 6 },
  { family: 'titles', style: 'swiss-grid', id: 'knife-delete', title: 'Knife delete', fits: 'something removed: a step cut, a feature dropped, an edit', intents: ['cause', 'count'], seconds: 6 },
  { family: 'titles', style: 'swiss-grid', id: 'programme', title: 'Programme', fits: 'a set of rules or steps applied to one thing, and what they make at scale', intents: ['cause', 'reveal'], seconds: 6.5 },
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
  { family: 'where', style: 'orbit-view', id: 'time-rings', title: 'Time rings', fits: 'how a place changed over years: a lake shrinking, a city spreading', intents: ['reveal', 'compare'], seconds: 7.5 },
  { family: 'where', style: 'orbit-view', id: 'colour-returns', title: 'Colour returns', fits: 'one patch that changed: replanted, flooded, built on', intents: ['reveal', 'punchline'], seconds: 6.5 },
  { family: 'where', style: 'map-story', id: 'route-draw', title: 'Route draw', fits: 'a journey or a route through cities', intents: ['cause', 'context'], seconds: 5 },
  { family: 'where', style: 'map-story', id: 'region-fill', title: 'Region fill', fits: 'a number per region, which places lead', intents: ['compare', 'count'], seconds: 5 },
  { family: 'where', style: 'orbit-view', id: 'imagery-dive', title: 'Imagery dive', fits: 'a real place from orbit down to the street, on real imagery', intents: ['establish', 'focus', 'reveal'], seconds: 5.5 },
  { family: 'where', style: 'metro-map', id: 'network-grow', title: 'Network grow', fits: 'a system of connected parts', intents: ['context', 'cause'], seconds: 4.5 },
  { family: 'where', style: 'metro-map', id: 'line-journey', title: 'Line journey', fits: 'steps in order, one after another', intents: ['cause', 'focus'], seconds: 5.5 },
);
SCENE_CATALOG.push(
  { family: 'numbers', style: 'chart-story', id: 'bar-build', title: 'Bar build', fits: 'numbers over time, the one that stands out', intents: ['count', 'compare'], seconds: 4.5 , hits: [0.3, 0.52, 0.74, 0.96, 1.18, 1.4, 2.6] },
  { family: 'numbers', style: 'chart-story', id: 'line-reveal', title: 'Line reveal', fits: 'a trend and the moment it turned', intents: ['cause', 'reveal'], seconds: 4.5 , hits: [2.0] },
  { family: 'numbers', style: 'chart-story', id: 'one-mark', title: 'One mark', fits: 'one fact with a life behind it: the first case, the first store, your own value', intents: ['focus', 'establish'], seconds: 6 },
  { family: 'numbers', style: 'chart-story', id: 'empty-cell', title: 'Empty cell', fits: 'the value nobody knows yet: next year, the next launch', intents: ['focus', 'breath'], seconds: 6.5 },
  { family: 'numbers', style: 'chart-story', id: 'break-frame', title: 'Break frame', fits: 'a spike nobody expected: a viral moment, a flood, a price bubble', intents: ['reveal', 'cause'], seconds: 6.5 },
  { family: 'numbers', style: 'chart-story', id: 'morph', title: 'Morph', fits: 'a total that means more as units: a budget as people, a year as days', intents: ['count', 'compare'], seconds: 7 },
  { family: 'numbers', style: 'scope-maths', id: 'scope-wave', title: 'Scope wave', fits: 'a wave or signal changing', intents: ['focus', 'cause'], seconds: 4.5 },
  { family: 'numbers', style: 'scope-maths', id: 'lissajous', title: 'Lissajous', fits: 'two signals combined, a pattern', intents: ['reveal', 'breath'], seconds: 5 },
  { family: 'numbers', style: 'scope-maths', id: 'epicycles', title: 'Epicycles', fits: 'a complex shape built from simple parts: circles on circles, a sum of waves', intents: ['reveal', 'cause'], seconds: 6 },
  { family: 'numbers', style: 'scope-maths', id: 'cursor-measure', title: 'Cursor measure', fits: 'a value read off a signal: a period, a gap, a delay, a rise', intents: ['focus', 'count'], seconds: 6 },
  { family: 'numbers', style: 'scope-maths', id: 'knob-zoom', title: 'Knob zoom', fits: 'a detail hidden at a finer scale: what is inside a spike, a glitch, a tiny part', intents: ['reveal', 'focus'], seconds: 6 },
  { family: 'numbers', style: 'scope-maths', id: 'text-to-shape', title: 'Text to shape', fits: 'naming a thing, then showing it: a word that becomes its curve, a chapter opener', intents: ['establish', 'reveal'], seconds: 6 },
  { family: 'numbers', style: 'holo-spec', id: 'hud-scan', title: 'HUD scan', fits: 'a device and its key specs', intents: ['focus', 'context'], seconds: 5 },
  { family: 'numbers', style: 'holo-spec', id: 'spec-panels', title: 'Spec panels', fits: 'several readings at once', intents: ['count', 'compare'], seconds: 4 },
  { family: 'numbers', style: 'holo-spec', id: 'version-swap', title: 'Version swap', fits: 'old versus new model of one product', intents: ['compare', 'reveal'], seconds: 5, hits: [0.6, 1.4, 2.7, 3.3, 3.9] },
  { family: 'numbers', style: 'holo-spec', id: 'target-lock', title: 'Target lock', fits: 'a list of parts, counted', intents: ['focus', 'count'], seconds: 5, hits: [0.5, 1.3, 2.1, 2.9] },
  { family: 'numbers', style: 'holo-spec', id: 'rolling-value', title: 'Rolling value', fits: 'the one number that pays off', intents: ['punchline', 'reveal'], seconds: 4, hits: [1.0, 3.0] },
  { family: 'numbers', style: 'holo-spec', id: 'local-explode', title: 'Local explode', fits: 'why a number is true: what is inside one part', intents: ['reveal', 'context'], seconds: 5, hits: [0.5, 1.0, 3.9] },
  { family: 'numbers', style: 'circuit-flow', id: 'power-path', title: 'Power path', fits: 'how power or a signal travels through parts, step by step', intents: ['cause', 'establish', 'reveal'], seconds: 5 , hits: [0.3, 1.0, 1.7, 2.4, 3.1, 3.8] },
  { family: 'numbers', style: 'circuit-flow', id: 'timestamp-tags', title: 'Timestamp tags', fits: 'how long something takes to travel: a signal, a packet, a delay', intents: ['compare', 'reveal'], seconds: 5, hits: [0.7, 3.1, 3.9] },
  { family: 'numbers', style: 'circuit-flow', id: 'map-board', title: 'Map board', fits: 'geography as a system: a power grid, a river and its canals, a rail corridor', intents: ['establish', 'context'], seconds: 5, hits: [0.2, 1.7, 2.2, 2.52, 2.84, 3.16, 3.48, 3.6] },
  { family: 'numbers', style: 'circuit-flow', id: 'trace-flow', title: 'Trace flow', fits: 'data or power flowing into a chip', intents: ['cause', 'establish'], seconds: 4.5 , hits: [1.0, 1.5] },
  { family: 'numbers', style: 'circuit-flow', id: 'chip-zoom', title: 'Chip zoom', fits: 'the parts of a chip', intents: ['focus', 'reveal'], seconds: 4.5 , hits: [0.6, 1.8, 2.1, 2.4, 2.7, 3.0] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'browser-walk', title: 'Browser walk', fits: 'how to use an app or website', intents: ['cause', 'focus'], seconds: 5 , hits: [1.6, 2.9, 4.2] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'terminal-type', title: 'Terminal', fits: 'commands and what the computer answers', intents: ['cause', 'reveal'], seconds: 5 , hits: [0.3] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'state-takeover', title: 'State takeover', fits: 'a setting that changes everything: dark mode, a language, offline', intents: ['compare', 'section'], seconds: 5, hits: [1.05, 1.5, 3.6] },
  { family: 'numbers', style: 'screen-walkthrough', id: 'spotlight-freeze', title: 'Spotlight freeze', fits: 'the one promise to remember: saved, private, free, undone', intents: ['reveal', 'punchline'], seconds: 5, hits: [0.7, 2.1, 2.4, 4.25] },
);
SCENE_CATALOG.push(
  { family: 'inside', style: 'blueprint-cutaway', id: 'cutaway-callouts', title: 'Cutaway callouts', fits: 'what is inside a machine, part by part', intents: ['focus', 'reveal'], seconds: 6 },
  { family: 'inside', style: 'blueprint-cutaway', id: 'spec-sheet', title: 'Spec sheet', fits: 'a machine and its key numbers', intents: ['count', 'context'], seconds: 5 },
  { family: 'inside', style: 'blueprint-cutaway', id: 'ruler-at-scale', title: 'Ruler at scale', fits: 'how big something really is, next to a thing we know', intents: ['compare', 'count'], seconds: 5, hits: [2.0, 3.3, 4.0] },
  { family: 'inside', style: 'blueprint-cutaway', id: 'layer-lift', title: 'Layer lift', fits: 'something built in layers: a phone, a road, a battery pack', intents: ['count', 'context'], seconds: 5, hits: [0.45, 0.9, 1.35, 1.8, 2.25, 2.7] },
  { family: 'inside', style: 'heat-vision', id: 'heat-reveal', title: 'Heat reveal', fits: 'where the heat is, what is hot', intents: ['reveal', 'focus'], seconds: 5 },
  { family: 'inside', style: 'heat-vision', id: 'heat-compare', title: 'Heat compare', fits: 'hot vs cool, two things side by side', intents: ['compare'], seconds: 5 },
  { family: 'inside', style: 'heat-vision', id: 'scan-to-heat', title: 'Scan to heat', fits: 'the ordinary picture first, then the heat it hides', intents: ['reveal', 'establish'], seconds: 5.5 },
  { family: 'inside', style: 'heat-vision', id: 'travelling-split', title: 'Travelling split', fits: 'a hidden cause found by passing over it: a pipe in a wall, a fault in a line', intents: ['cause', 'compare'], seconds: 7 },
  { family: 'inside', style: 'heat-vision', id: 'isotherm-alarm', title: 'Isotherm alarm', fits: 'how many are over the limit: breakers, servers, panels', intents: ['punchline', 'count'], seconds: 6.5 },
  { family: 'inside', style: 'laser-scan', id: 'point-sweep', title: 'Point sweep', fits: 'a place or object built from a scan', intents: ['establish', 'reveal'], seconds: 5 },
  { family: 'inside', style: 'laser-scan', id: 'scan-measure', title: 'Scan measure', fits: 'a size or distance measured exactly', intents: ['count', 'focus'], seconds: 5 },
  { family: 'inside', style: 'archive-table', id: 'photo-slide', title: 'Photo slide', fits: 'old photos and records of the past', intents: ['context', 'establish'], seconds: 5.5 },
  { family: 'inside', style: 'archive-table', id: 'document-mark', title: 'Document mark', fits: 'a key line in a real document', intents: ['focus', 'reveal'], seconds: 5 },
  { family: 'inside', style: 'dark-report', id: 'slow-push-quote', title: 'Slow push quote', fits: 'a serious quote or turning point', intents: ['breath', 'punchline'], seconds: 5.5 },
  { family: 'inside', style: 'dark-report', id: 'radar-find', title: 'Radar find', fits: 'searching, then finding the thing that matters', intents: ['reveal', 'focus'], seconds: 5.5 },
  { family: 'inside', style: 'dark-report', id: 'radial-ping', title: 'Radial ping', fits: 'a source reaching out: a transmitter, a searcher, a beacon', intents: ['count', 'context'], seconds: 7.5 },
  { family: 'inside', style: 'dark-report', id: 'rewrite-time', title: 'Rewrite time', fits: 'one place in two times: then and now, before and after', intents: ['compare', 'reveal'], seconds: 7 },
  { family: 'inside', style: 'dark-report', id: 'motion-echo', title: 'Motion echo', fits: 'a machine moving against a limit: an arm, a dish turning, a lander settling', intents: ['cause', 'focus'], seconds: 6.5 },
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
// Signature scenes with drawn heroes, one per signature of the style spec (Silhouette Beat, Manga Action, Size Zoom, Word Flash).
SCENE_CATALOG.push(
  { family: 'titles', style: 'silhouette-beat', id: 'beat-in-unison', title: 'Beat in unison', fits: 'a team, a choir, a production line, with one member out of step', intents: ['establish', 'focus'], seconds: 5, hits: [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25] },
  { family: 'titles', style: 'silhouette-beat', id: 'cascade', title: 'Cascade', fits: 'a relay, a chain of decisions, a crowd rising', intents: ['cause', 'count'], seconds: 5, hits: [0.8, 1.16, 1.52, 1.88, 2.24, 2.6, 2.96, 3.32, 3.68] },
  { family: 'titles', style: 'silhouette-beat', id: 'sky-freeze', title: 'Sky freeze', fits: 'a record, a goal, the last note, a blessing', intents: ['punchline', 'breath'], seconds: 5, hits: [2.0] },
  { family: 'worlds', style: 'manga-action', id: 'panel-burst', title: 'Panel burst', fits: 'a fast motion taken apart, many options at once, growth', intents: ['count', 'reveal'], seconds: 5, hits: [0.85, 1.4, 1.95, 2.4] },
  { family: 'worlds', style: 'manga-action', id: 'anticipation-three', title: 'Anticipation in three', fits: 'the second before a decision or a launch', intents: ['focus', 'cause'], seconds: 5, hits: [0.2, 1.3, 2.4, 2.75] },
  { family: 'worlds', style: 'manga-action', id: 'spread-merge', title: 'Spread merge', fits: 'the moment everything comes together: the team assembled, the answer, the climax', intents: ['punchline', 'context'], seconds: 5, hits: [1.9, 2.15] },
  { family: 'worlds', style: 'manga-action', id: 'quiet-panel', title: 'Quiet panel', fits: 'the breath after the biggest hit, the moment after a decision', intents: ['breath'], seconds: 5 },
  { family: 'worlds', style: 'scale-zoom', id: 'through-the-ring', title: 'Through the ring', fits: 'one level of scale to the next: country to city, organ to cell', intents: ['reveal', 'section'], seconds: 5, hits: [0.5, 1.6, 3.7] },
  { family: 'worlds', style: 'scale-zoom', id: 'true-size', title: 'True size', fits: 'how small a thing really is (a chip, an ant, a virus)', intents: ['punchline', 'compare'], seconds: 5, hits: [1.7, 2.7] },
  { family: 'worlds', style: 'scale-zoom', id: 'sight-line', title: 'Sight line', fits: 'a distance, a signal, a route between two points', intents: ['cause', 'count'], seconds: 5, hits: [0.4, 0.9, 3.4] },
  { family: 'worlds', style: 'scale-zoom', id: 'scale-ribbon', title: 'Scale ribbon', fits: 'a summary of all the levels, sizes or ages covered', intents: ['context', 'breath'], seconds: 5, hits: [1.0, 1.5, 2.0, 2.5, 3.0, 3.5] },
  { family: 'titles', style: 'word-flash', id: 'flash-saw', title: 'Flash saw', fits: 'a few strong words: a list of demands, a slogan, a countdown', intents: ['punchline', 'count'], seconds: 5, hits: [0, 0.77, 1.4, 2.03, 2.47] },
  { family: 'titles', style: 'word-flash', id: 'speaker-rail', title: 'Speaker rail', fits: 'a two-person exchange, a quote, a phone call', intents: ['compare', 'focus'], seconds: 5, hits: [0.15, 0.43, 0.71, 0.99, 1.27] },
  { family: 'titles', style: 'word-flash', id: 'head-turn', title: 'Head turn', fits: 'the single big reveal or challenge of the piece', intents: ['reveal', 'punchline'], seconds: 5, hits: [1.4, 2.3, 2.55] },
  { family: 'titles', style: 'word-flash', id: 'chapter-card', title: 'Chapter card', fits: 'a section title or one promise of several', intents: ['section'], seconds: 4.5, hits: [0.1, 0.35] },
  { family: 'titles', style: 'silhouette-beat', id: 'line-across-sun', title: 'Line across the sun', fits: 'a journey, a migration, a team walking out, an end card', intents: ['context', 'section'], seconds: 5, hits: [1.2, 1.7, 2.2] },
);
// Signature scenes on real material, one per signature of the style spec (3D Map, Metro Map, Archive Desk, 3D Scan).
SCENE_CATALOG.push(
  { family: 'where', style: 'map-story', id: 'orbit-dive', title: 'Orbit dive', fits: 'any place that matters: a city in its country, a reef in its ocean, your town', intents: ['establish', 'focus'], seconds: 5, hits: [0.2, 2.6, 3.9] },
  { family: 'where', style: 'map-story', id: 'line-ignites', title: 'Line ignites', fits: 'a route along real geography: a rail line, a river, a pipeline, a valley', intents: ['cause', 'reveal'], seconds: 5, hits: [0.5, 3.9, 4.1] },
  { family: 'where', style: 'map-story', id: 'cut-open', title: 'Cut open', fits: 'what is under the surface: a lake or sea depth, a valley profile', intents: ['reveal'], seconds: 5, hits: [1.0, 3.4, 3.9] },
  { family: 'where', style: 'map-story', id: 'pillars', title: 'Pillars', fits: 'quantities that belong to places: population, output, rainfall', intents: ['compare', 'count'], seconds: 5, hits: [1.0, 1.34, 1.68, 2.02, 2.36, 2.7, 3.04, 3.38, 3.72] },
  { family: 'where', style: 'metro-map', id: 'pen-tip', title: 'Pen tip', fits: 'anything that grows step by step: a route, a roadmap, a career', intents: ['cause', 'establish'], seconds: 5, hits: [0.5, 3.6] },
  { family: 'where', style: 'metro-map', id: 'interchange-drop', title: 'Interchange drop', fits: 'two things meeting for the first time: two lines, two teams, two ideas', intents: ['reveal', 'punchline'], seconds: 5, hits: [2.0, 2.4] },
  { family: 'where', style: 'metro-map', id: 'under-water', title: 'Under water', fits: 'a crossing or a threshold: a cable under the sea, going underground, a deadline', intents: ['reveal', 'focus'], seconds: 5, hits: [1.4, 3.4] },
  { family: 'where', style: 'metro-map', id: 'you-are-here', title: 'You are here', fits: 'an origin, a recap, the viewer\'s own place in a system', intents: ['focus', 'breath'], seconds: 5, hits: [2.0] },
  { family: 'inside', style: 'archive-table', id: 'negative-develops', title: 'Negative develops', fits: 'an old portrait plate, a lantern slide, an X-ray film', intents: ['reveal', 'focus'], seconds: 5, hits: [0.4, 1.5, 3.5] },
  { family: 'inside', style: 'archive-table', id: 'line-lights-up', title: 'Line lights up', fits: 'a ledger entry, a line in a letter, a typed caption, a land record', intents: ['focus', 'punchline'], seconds: 5, hits: [1.0, 1.5, 2.0, 2.8] },
  { family: 'inside', style: 'archive-table', id: 'two-records', title: 'Two records', fits: 'two sources that disagree: a misprinted date, two versions of a story', intents: ['compare'], seconds: 5, hits: [0.2, 3.6] },
  { family: 'inside', style: 'archive-table', id: 'table-index', title: 'Table index', fits: 'an ending that gathers everything: a timeline, a catalogue, a family of products', intents: ['context', 'count'], seconds: 5, hits: [1.6, 2.05, 2.5, 2.95, 3.4, 3.85] },
  { family: 'inside', style: 'laser-scan', id: 'photo-to-points', title: 'Photo to points', fits: 'what a flat picture misses: a slope, a volume, a site before a build', intents: ['establish', 'reveal'], seconds: 5, hits: [1.2, 3.2] },
  { family: 'inside', style: 'laser-scan', id: 'canopy-peel', title: 'Canopy peel', fits: 'what lies under trees or soil: a valley, old roads, channels, a scar', intents: ['reveal', 'punchline'], seconds: 5, hits: [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.1] },
  { family: 'inside', style: 'laser-scan', id: 'condense', title: 'Condense', fits: 'measured data becoming a model: a cliff, a street, a hillside', intents: ['reveal', 'focus'], seconds: 5, hits: [3.4, 3.6, 3.95, 4.3] },
  { family: 'inside', style: 'laser-scan', id: 'section-cut', title: 'Section cut', fits: 'a real height or depth: a levee, a valley, a road cut', intents: ['focus', 'compare'], seconds: 5, hits: [1.0, 4.0] },
);
// Signature scenes, one per signature, for print-scroll, history-comic, neon-sign and secret-agent.
SCENE_CATALOG.push(
  { family: 'titles', style: 'print-scroll', id: 'sky-carved-open', title: 'Sky carved open', fits: 'a dawn, a first day, a beginning', intents: ['establish', 'section'], seconds: 6 },
  { family: 'titles', style: 'print-scroll', id: 'one-red-waking', title: 'One red waking', fits: 'things appearing across a place: lamps along a river, first lit windows', intents: ['count', 'reveal'], seconds: 6.5 },
  { family: 'titles', style: 'print-scroll', id: 'printed-again', title: 'Printed again', fits: 'the same place in two years: a town growing, a coast retreating', intents: ['compare', 'context'], seconds: 6.5, hits: [2.2] },
  { family: 'titles', style: 'print-scroll', id: 'type-in-the-sky', title: 'Type in the sky', fits: 'a title, chapter name or dedication over a landscape', intents: ['section', 'breath'], seconds: 5.5 },
  { family: 'worlds', style: 'history-comic', id: 'cut-and-paste', title: 'Cut and paste', fits: 'land changing hands: a region annexed, a district redrawn, a state formed', intents: ['reveal', 'cause'], seconds: 5.5, hits: [1.0, 3.8] },
  { family: 'worlds', style: 'history-comic', id: 'layer-on-layer', title: 'Layer on layer', fits: 'a place ruled or named by many in turn', intents: ['count', 'context'], seconds: 6.5, hits: [0.6, 1.7, 2.8, 3.9] },
  { family: 'worlds', style: 'history-comic', id: 'wont-lie-flat', title: "Won't lie flat", fits: 'a rule nobody accepted: an occupation, a forced merger, a failed policy', intents: ['punchline', 'focus'], seconds: 6 },
  { family: 'worlds', style: 'history-comic', id: 'pin-on-the-map', title: 'Pin on the map', fits: 'where something ended or still is: a battle site, a capital moved', intents: ['focus', 'breath'], seconds: 5.5, hits: [1.95] },
  { family: 'titles', style: 'neon-sign', id: 'strike-in-sequence', title: 'Strike in sequence', fits: 'a route, a list of places, a team, the steps of a timeline', intents: ['cause', 'count'], seconds: 5.5, hits: [1.0, 1.55, 2.1, 2.65, 3.2] },
  { family: 'titles', style: 'neon-sign', id: 'crack-and-drain', title: 'Crack and drain', fits: 'a mistake, damage, a loss, a resource running out', intents: ['reveal', 'punchline'], seconds: 6, hits: [2.7] },
  { family: 'titles', style: 'neon-sign', id: 'two-circuits', title: 'Two circuits', fits: 'before and after, on and off, two states of one thing', intents: ['compare'], seconds: 6.5, hits: [1.0, 2.5, 4.0, 4.5] },
  { family: 'titles', style: 'neon-sign', id: 'one-sign-left', title: 'One sign left', fits: 'the single message to remember, an end card', intents: ['breath', 'section'], seconds: 6 },
  { family: 'titles', style: 'secret-agent', id: 'word-skyline', title: 'Word skyline', fits: 'a title, a chapter name, or a short list of names', intents: ['establish', 'section'], seconds: 5.5 },
  { family: 'titles', style: 'secret-agent', id: 'shape-rhyme-run', title: 'Shape rhyme run', fits: 'three to five round things that are linked (coin, planet, clock, eye)', intents: ['cause', 'reveal'], seconds: 5.75, hits: [1.5, 2.5, 3.25, 3.75] },
  { family: 'titles', style: 'secret-agent', id: 'stop-time', title: 'Stop-time', fits: 'a surprise number, a near miss, or a joke', intents: ['punchline'], seconds: 5, hits: [1.5, 2.0] },
  { family: 'titles', style: 'secret-agent', id: 'title-assembly', title: 'Title assembly', fits: "the video's name or the final takeaway", intents: ['reveal', 'section'], seconds: 6.5, hits: [0.5, 1.0, 1.5, 2.0, 2.5, 4.0] },
);
SCENE_CATALOG.push(
  { family: 'painted', style: 'painted', id: 'slow-push', title: 'Slow push', fits: 'one detail the line names inside a rich picture: a temple tower, a face in a crowd', intents: ['focus', 'establish'], seconds: 5.5, hits: [3.6] },
  { family: 'painted', style: 'painted', id: 'two-pictures', title: 'Two pictures', fits: 'before and after, then and now, two places', intents: ['compare'], seconds: 5.5, hits: [1.0, 1.6, 2.3] },
  { family: 'painted', style: 'painted', id: 'reveal-by-light', title: 'Reveal by light', fits: 'the hidden thing in a scene, the one figure that matters', intents: ['reveal', 'punchline'], seconds: 5.5, hits: [0.6, 3.4] },
  { family: 'painted', style: 'painted', id: 'wide-pan', title: 'Wide pan', fits: 'a chain of events or a journey in one wide picture', intents: ['cause', 'context'], seconds: 6, hits: [0.4, 2.1, 4.0] },
);
SCENE_CATALOG.push(
  { family: 'machine', style: 'line-art', id: 'draw-on', title: 'Draw on', fits: 'introducing an object or machine: what it looks like and its parts', intents: ['establish', 'reveal'], seconds: 5.5, hits: [1.75, 2.25, 2.6, 3.7] },
  { family: 'machine', style: 'line-art', id: 'you-dot', title: 'You dot', fits: 'following one subject through a process: you, a message, a drop of water', intents: ['cause', 'context'], seconds: 6, hits: [0.45, 1.8, 3.15, 4.5] },
  { family: 'machine', style: 'line-art', id: 'pair-compare', title: 'Pair compare', fits: 'two things that differ in one way: size, speed, distance', intents: ['compare', 'count'], seconds: 5.5, hits: [1.9, 3.8] },
  { family: 'machine', style: 'line-art', id: 'counter-land', title: 'Counter land', fits: 'one number that matters, with its unit', intents: ['count', 'punchline'], seconds: 5, hits: [3.25] },
  { family: 'worlds', style: 'lowpoly-world', id: 'growth-on-the-beat', title: 'Growth on the beat', fits: 'something built over time: a village growing, a first year', intents: ['reveal', 'count'], seconds: 5.5, hits: [1.58, 1.8, 2.02, 2.24, 2.46, 2.68, 2.9, 3.12] },
  { family: 'worlds', style: 'lowpoly-world', id: 'light-as-clock', title: 'Light as clock', fits: 'time passing in one place: a day, a season', intents: ['section', 'breath'], seconds: 5.5 },
  { family: 'worlds', style: 'lowpoly-world', id: 'one-among-many', title: 'One among many', fits: 'scale: one village among many, one user among millions', intents: ['context', 'punchline'], seconds: 5.5, hits: [3.6] },
  { family: 'worlds', style: 'lowpoly-world', id: 'lights-in-the-dark', title: 'Lights in the dark', fits: 'a network going live, a town at nightfall', intents: ['count', 'cause'], seconds: 5.5, hits: [1.4, 1.66, 1.92, 2.18, 2.44, 2.7, 2.96, 3.22] },
);
SCENE_CATALOG.push(
  { family: 'worlds', style: 'pixel-diorama', id: 'lights-one-by-one', title: 'Lights one by one', fits: 'something spreading across a place: a village getting power, a festival beginning', intents: ['count', 'cause'], seconds: 5.5, hits: [0.9, 1.28, 1.66, 2.04, 2.42, 2.8, 3.18, 3.56] },
  { family: 'worlds', style: 'pixel-diorama', id: 'shadows-swing', title: 'Shadows swing', fits: 'a moment something switches on: a lamp lit for puja, a shop opening', intents: ['reveal'], seconds: 5.5, hits: [1.5, 2.2] },
  { family: 'worlds', style: 'pixel-diorama', id: 'carried-light', title: 'Carried light', fits: 'a measure that rises and falls over a journey: a battery, a lamp\'s oil, hope', intents: ['focus', 'cause'], seconds: 5.5 },
  { family: 'worlds', style: 'pixel-diorama', id: 'chapter-card', title: 'Chapter card', fits: 'a new part of the story: an era, a place, a stage', intents: ['section'], seconds: 5.5, hits: [0.5] },
);
// Storybook styles for young children: Crayon Book (wax crayon on toothy paper, scribble fills, boiling lines, wax resist).
SCENE_CATALOG.push(
  { family: 'storybook', style: 'crayon-book', id: 'scribble-in', title: 'Scribble in', fits: 'opening a story: a place draws itself, then its name', intents: ['establish', 'section'], seconds: 6, hits: [0.3, 1.1, 1.9, 2.6, 4.0] },
  { family: 'storybook', style: 'crayon-book', id: 'count-along', title: 'Count along', fits: 'counting a few things out loud (one to seven)', intents: ['count'], seconds: 5.5, hits: [0.9, 1.45, 2.0, 2.55, 3.1, 3.95] },
  { family: 'storybook', style: 'crayon-book', id: 'wash-reveal', title: 'Wash reveal', fits: 'a hidden thing appears: stars at night, a surprise, the answer', intents: ['reveal', 'punchline'], seconds: 6, hits: [0.5, 3.6] },
  { family: 'storybook', style: 'crayon-book', id: 'big-small', title: 'Big and small', fits: 'two things that differ: big and small, fast and slow, many and few', intents: ['compare'], seconds: 5, hits: [2.5, 3.3, 3.9] },
);
// Folk theatre styles: Shadow Puppet (jointed, punched, dyed leather puppets on a lamp-lit cloth screen).
SCENE_CATALOG.push(
  { family: 'theatre', style: 'shadow-puppet', id: 'lamp-up', title: 'Lamp up', fits: 'opening a tale: the lamp catches and the hero arrives', intents: ['establish', 'section'], seconds: 5.5, hits: [0.1, 2.5, 3.1] },
  { family: 'theatre', style: 'shadow-puppet', id: 'two-face', title: 'Two face off', fits: 'two characters talk or argue, line by line', intents: ['compare', 'cause'], seconds: 6, hits: [0.3, 2.1, 3.9] },
  { family: 'theatre', style: 'shadow-puppet', id: 'shadow-grow', title: 'Shadow grows', fits: 'a threat or a giant appears; the turn in the story', intents: ['reveal', 'punchline'], seconds: 5.5, hits: [2.95, 3.3] },
  { family: 'theatre', style: 'shadow-puppet', id: 'long-road', title: 'Long road', fits: 'a journey through places, each named as it passes', intents: ['context', 'cause'], seconds: 6.5, hits: [0.2, 2.5, 4.8] },
);
// Explainer styles drawn live: Sketch Note (a hand with a marker draws doodles, arrows and words on a whiteboard).
SCENE_CATALOG.push(
  { family: 'machine', style: 'sketch-note', id: 'draw-explain', title: 'Draw and explain', fits: 'one thing and how it works, with three labelled parts', intents: ['establish', 'focus'], seconds: 7.5 },
  { family: 'machine', style: 'sketch-note', id: 'arrow-chain', title: 'Arrow chain', fits: 'three or four steps in order: this, then this, then this', intents: ['cause', 'context'], seconds: 7.5 },
  { family: 'machine', style: 'sketch-note', id: 'circle-it', title: 'Circle it', fits: 'the one sentence to remember, its key word circled', intents: ['punchline', 'focus'], seconds: 5.5 },
  { family: 'machine', style: 'sketch-note', id: 'split-board', title: 'Split board', fits: 'two options side by side with ticks and crosses', intents: ['compare'], seconds: 7.5 },
);
// Painted narrative scroll: Cheriyal Scroll (vermilion panels, flat inked figures, flowered borders that carry the words).
SCENE_CATALOG.push(
  { family: 'theatre', style: 'cheriyal-scroll', id: 'scroll-unroll', title: 'Scroll unroll', fits: 'the opening of a tale: its name and its first place', intents: ['establish', 'section'], seconds: 5, hits: [0.3, 2.3] },
  { family: 'theatre', style: 'cheriyal-scroll', id: 'panel-to-panel', title: 'Panel to panel', fits: 'three moments of a story in order', intents: ['cause', 'context'], seconds: 6.5, hits: [0.25, 2.4, 4.6] },
  { family: 'theatre', style: 'cheriyal-scroll', id: 'procession', title: 'Procession', fits: 'many people going somewhere together, counted', intents: ['count', 'context'], seconds: 6, hits: [2.17, 2.87, 3.57, 4.27, 4.97] },
  { family: 'theatre', style: 'cheriyal-scroll', id: 'framed-one', title: 'Framed one', fits: 'one god, hero or elder who matters most', intents: ['focus', 'punchline'], seconds: 5.5, hits: [1.6] },
);
// Song styles: the notes a voice sings, for music lessons and songs (Dusk River: a line of light over a temple tank; Muggu: a rice-flour floor drawing).
SCENE_CATALOG.push(
  { family: 'song', style: 'music-school', id: 'class-sings', title: 'Class sings', fits: 'a sung phrase over a painted singing class: notes on the sky, words on the stone', intents: ['establish', 'focus', 'context'], seconds: 7, song: true },
  { family: 'song', style: 'music-school', id: 'tells', title: 'Teacher tells', fits: 'the teacher explains: her mouth follows her voice, each point comes up as she says it', intents: ['context', 'focus', 'section'], seconds: 7, song: true },
  { family: 'song', style: 'music-school', id: 'drill', title: 'Exercise on the board', fits: 'a swara exercise: the whole line, a marker that slides from note to note, the beats of the tala, listen and then sing', intents: ['focus', 'count'], seconds: 7, song: true },
  { family: 'song', style: 'music-school', id: 'story', title: 'A story in pictures', fits: 'music history or a tale: one painted picture for each point, with a slow camera, who and when on screen, the words below', intents: ['context', 'section'], seconds: 7, song: true },
  { family: 'song', style: 'music-school', id: 'about-song', title: 'About the song', fits: 'before the singing: the name, the raga with its scale, who wrote it (19 s; a shorter shot stops at the raga)', intents: ['establish', 'section'], seconds: 8, song: true },
  { family: 'song', style: 'dusk-river', id: 'river-line', title: 'River line', fits: 'a sung phrase, note by note: the voice draws its own line', intents: ['establish', 'focus', 'context'], seconds: 7, song: true },
  { family: 'song', style: 'dusk-river', id: 'held-note', title: 'Held note', fits: 'one long sung note', intents: ['reveal', 'breath'], seconds: 4, song: true },
  { family: 'song', style: 'muggu', id: 'petals', title: 'Petals', fits: 'a sung phrase as a floor drawing: one petal for each note', intents: ['establish', 'focus', 'context'], seconds: 8, song: true },
  { family: 'song', style: 'muggu', id: 'bloom', title: 'Bloom', fits: 'one long sung note that opens like a flower', intents: ['reveal', 'breath'], seconds: 4, song: true },
  // Music lessons: turns, words, beats, a raga's shape and a note that misses.
  { family: 'song', style: 'old-radio', id: 'dial', title: 'Dial', fits: 'a sung phrase and the turn to sing it back: the voice moves the needle over the notes', intents: ['establish', 'focus', 'context'], seconds: 7, song: true },
  { family: 'song', style: 'old-radio', id: 'tuned-in', title: 'Tuned in', fits: 'one long sung note, big on the radio', intents: ['reveal', 'breath'], seconds: 4, song: true },
  { family: 'song', style: 'palm-leaf', id: 'cut-in-leaf', title: 'Cut in the leaf', fits: 'a line of a song: each word cut in as it is sung, its note above, the meaning below', intents: ['establish', 'focus', 'context'], seconds: 7, song: true },
  { family: 'song', style: 'palm-leaf', id: 'one-word', title: 'One word', fits: 'one long sung word or note, filling the leaf', intents: ['reveal', 'breath'], seconds: 4, song: true },
  { family: 'song', style: 'lamp-hall', id: 'beat-lamps', title: 'Beat lamps', fits: 'an exercise on a tala: a lamp for each beat, the notes sung on it underneath', intents: ['establish', 'focus', 'count'], seconds: 7.4, song: true },
  { family: 'song', style: 'lamp-hall', id: 'all-lit', title: 'All lit', fits: 'one long sung note that lights every lamp', intents: ['reveal', 'breath'], seconds: 4, song: true },
  { family: 'song', style: 'star-path', id: 'raga-shape', title: 'Raga shape', fits: 'a raga: its own notes light up and join into a shape', intents: ['establish', 'focus', 'context'], seconds: 7, song: true },
  { family: 'song', style: 'star-path', id: 'one-star', title: 'One star', fits: 'one long sung note as a star', intents: ['reveal', 'breath'], seconds: 4, song: true },
  { family: 'song', style: 'paper-steps', id: 'climb', title: 'Climb', fits: 'notes as steps: a parrot lands where the voice lands, and misses when the note is off', intents: ['establish', 'focus', 'compare'], seconds: 7, song: true },
  { family: 'song', style: 'paper-steps', id: 'landing', title: 'Landing', fits: 'one long sung note, landed on its step', intents: ['reveal', 'breath'], seconds: 4, song: true },
);
// School maths as light (night-glow.tsx).
SCENE_CATALOG.push(
  { family: 'numbers', style: 'night-glow', id: 'wheels-write', title: 'Wheels that write', fits: 'an opener that looks impossible: turning circles draw a letter or a sign', intents: ['establish', 'reveal'], seconds: 6, hits: [5] },
  { family: 'numbers', style: 'night-glow', id: 'circle-wave', title: 'Circle to wave', fits: 'sine, cosine, rhythm: anything that goes round and comes back', intents: ['cause', 'focus'], seconds: 6, hits: [0.7, 3.1] },
  { family: 'numbers', style: 'night-glow', id: 'slices-unroll', title: 'Slices unroll', fits: 'an area found by cutting a round shape up and laying it flat', intents: ['cause', 'reveal'], seconds: 6.5, hits: [3, 3.75, 4.6] },
  { family: 'numbers', style: 'night-glow', id: 'square-split', title: 'Square split', fits: 'a product of two sums, shown as pieces of one square', intents: ['cause', 'count'], seconds: 6, hits: [2, 3.3] },
  { family: 'numbers', style: 'night-glow', id: 'formula-turns', title: 'Formula turns', fits: 'the line learnt by heart, struck out and turned into what it means', intents: ['punchline', 'compare'], seconds: 5.5, hits: [1.5, 3.45] },
  { family: 'numbers', style: 'night-glow', id: 'waves-paint', title: 'Waves paint', fits: 'a photo or a picture built up from simple waves: where the maths is used', intents: ['reveal', 'count'], seconds: 5 },
  { family: 'numbers', style: 'night-glow', id: 'number-turn', title: 'Number turn', fits: 'minus times minus, or the square root of minus one, as turns on the number line', intents: ['cause', 'focus'], seconds: 5.5, hits: [1.95, 3.4] },
  { family: 'numbers', style: 'night-glow', id: 'slope-zoom', title: 'Slope zoom', fits: 'slope at a point: a curve that turns straight when you zoom in', intents: ['focus', 'reveal'], seconds: 6, hits: [3.5] },
  { family: 'numbers', style: 'night-glow', id: 'speed-dial', title: 'Speed dial', fits: 'how fast something goes right now: a glowing speedometer', intents: ['establish', 'focus'], seconds: 5, hits: [2.1] },
  { family: 'numbers', style: 'night-glow', id: 'tiny-steps', title: 'Tiny steps', fits: 'the rate at one moment: the same triangle over a smaller and smaller step until the answer settles', intents: ['cause', 'count'], seconds: 7.5, hits: [1.2, 3, 4.6, 6] },
  { family: 'numbers', style: 'night-glow', id: 'strips-add', title: 'Strips add up', fits: 'a total of something that keeps changing: thin strips under a line, added', intents: ['cause', 'count'], seconds: 7, hits: [1.4, 3.4, 5] },
);
