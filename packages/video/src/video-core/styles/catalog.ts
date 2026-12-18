// Scene metadata (no JSX, so node scripts can read it): what each scene fits, its intents and length.
export type SceneMeta = { style: string; id: string; title: string; fits: string; intents: string[]; seconds: number; family: string };
export const SCENE_CATALOG: SceneMeta[] = [
  { family: 'titles', style: 'secret-agent', id: 'iris-title', title: 'Iris title', fits: 'the opening title or a big reveal', intents: ['section', 'reveal'], seconds: 4.5 },
  { family: 'titles', style: 'secret-agent', id: 'dossier', title: 'Dossier card', fits: 'facts about one subject, a profile', intents: ['context', 'count'], seconds: 4.5 },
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
  { family: 'where', style: 'metro-map', id: 'network-grow', title: 'Network grow', fits: 'a system of connected parts', intents: ['context', 'cause'], seconds: 4.5 },
  { family: 'where', style: 'metro-map', id: 'line-journey', title: 'Line journey', fits: 'steps in order, one after another', intents: ['cause', 'focus'], seconds: 5.5 },
);
SCENE_CATALOG.push(
  { family: 'numbers', style: 'chart-story', id: 'bar-build', title: 'Bar build', fits: 'numbers over time, the one that stands out', intents: ['count', 'compare'], seconds: 4.5 },
  { family: 'numbers', style: 'chart-story', id: 'line-reveal', title: 'Line reveal', fits: 'a trend and the moment it turned', intents: ['cause', 'reveal'], seconds: 4.5 },
  { family: 'numbers', style: 'scope-maths', id: 'scope-wave', title: 'Scope wave', fits: 'a wave or signal changing', intents: ['focus', 'cause'], seconds: 4.5 },
  { family: 'numbers', style: 'scope-maths', id: 'lissajous', title: 'Lissajous', fits: 'two signals combined, a pattern', intents: ['reveal', 'breath'], seconds: 5 },
  { family: 'numbers', style: 'hologram-hud', id: 'hud-scan', title: 'HUD scan', fits: 'a device and its key specs', intents: ['focus', 'context'], seconds: 5 },
  { family: 'numbers', style: 'hologram-hud', id: 'spec-panels', title: 'Spec panels', fits: 'several readings at once', intents: ['count', 'compare'], seconds: 4 },
  { family: 'numbers', style: 'circuit-board', id: 'trace-flow', title: 'Trace flow', fits: 'data or power flowing into a chip', intents: ['cause', 'establish'], seconds: 4.5 },
  { family: 'numbers', style: 'circuit-board', id: 'chip-zoom', title: 'Chip zoom', fits: 'the parts of a chip', intents: ['focus', 'reveal'], seconds: 4.5 },
  { family: 'numbers', style: 'screen-walkthrough', id: 'browser-walk', title: 'Browser walk', fits: 'how to use an app or website', intents: ['cause', 'focus'], seconds: 5 },
  { family: 'numbers', style: 'screen-walkthrough', id: 'terminal-type', title: 'Terminal', fits: 'commands and what the computer answers', intents: ['cause', 'reveal'], seconds: 5 },
);
