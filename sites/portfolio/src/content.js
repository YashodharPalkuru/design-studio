// Site content, v3 (2026-12-11): impact first, agentic engineering throughout.
// Sources: Yash's own statements in the Personal Branding project (vendor-agnostic API platform across VMSs; 10+ products is future work, keep low-key,
// 6 engineers (team of 8 incl. Yash and his manager) moved to agentic workflows, ~30 integration APIs researched, mapped, built and tested in 3 days (not yet in production), hackathon), LinkedIn for titles and dates,
// Employer products and features stay unnamed (Yash, 2026-12-12): only the employer name in Experience.
// resume for earlier bullets, and the design-studio / video-platform repos (private, not linked).
// `review` marks a claim Yash must confirm. Shown as a badge in review builds.

export const person = {
  name: 'Yashodhar Palkuru',
  initials: 'YP',
  eyebrow: 'Agentic engineering · Hyderabad, India',
  location: 'Hyderabad, India',
  headline: 'I make engineering teams agentic.',
  intro: '11+ years building enterprise platforms. I built a vendor-agnostic API platform that works across enterprise systems, take features from spec to tested code in days with AI agents, and mentor teams to work the same way.',
};

export const links = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/yashodhar-palkuru', handle: 'in/yashodhar-palkuru' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/YashodharPalkuru', handle: 'YashodharPalkuru' },
  { id: 'x', label: 'X', href: 'https://x.com/IYashodhar', handle: '@IYashodhar' },
];

// Hero session log: the video platform (personal project), told as an agent session.
export const runLog = [
  { k: 'cmd', t: 'vp studio · "explain how GPS works"' },
  { k: 'in', t: 'research → script: story gate passed' },
  { k: 'in', t: 'fact check: every number has a source' },
  { k: 'in', t: 'visuals + voice: en · hi · te' },
  { k: 'ok', t: 'watch gate: 3 blind AI reviewers per clip' },
  { k: 'ok', t: 'qa passed · every rupee in the ledger' },
  { k: 'ok', t: 'agents do the work, I make the calls' },
];

export const stats = [
  { value: '1 API', label: 'For every vendor system a client runs: a vendor-agnostic platform I built' },
  { value: '3 days', label: '~30 integration APIs researched, mapped, built and tested with agents' },
  { value: '6', label: 'Engineers I moved from standard development to agentic workflows' },
  { value: '#1', label: 'ADP India Hackathon, top 10 worldwide' },
];

export const platform = {
  tag: 'Day job · AWS',
  title: 'One API, whichever vendor system a client runs',
  lede: 'Clients run different vendor management systems. I built an API platform for our workforce product that works across them, so the product integrates once and serves them all.',
  steps: [
    { k: 'Built', t: 'The product’s API', d: 'Serverless on API Gateway, Lambda and DynamoDB, with per-client keys and usage plans.' },
    { k: 'Vendor-agnostic', t: 'One API, many systems', d: 'Different vendor management systems behind one contract. Adding a vendor does not change the product.', signal: true },
    { k: 'Integrated', t: 'Enterprise workflows', d: 'Approvals from third-party enterprise systems, handled inside a chat app.' },
    { k: 'Next', t: 'More products', d: 'Extending the same platform to more of the company’s products. Early days.', next: true },
  ],
  stack: ['AWS Lambda', 'API Gateway', 'DynamoDB', 'Java', 'API design', 'Vendor-agnostic integration'],
};

export const sow = {
  tag: 'Case study · Claude Code',
  title: '~30 integration APIs, from research to tested code',
  lede: 'An external platform exposes its own APIs and data model. Our platform speaks one vendor-agnostic model. The work: read their platform, map every field to ours, and build and test the APIs in between.',
  phases: [
    { t: 'Research', b: 'Agents read the external platform’s APIs and docs; I check what they find.' },
    { t: 'Mapping', b: 'Their data model to our vendor-agnostic one, field by field.' },
    { t: 'Build', b: 'About 30 APIs, generated against the mapping and the spec.' },
    { t: 'Test', b: 'Tests for every API; I review every change.' },
  ],
  note: 'Built and tested in 3 days. Not yet in production.',
};

export const shift = {
  title: 'I go first, then I mentor the team through it.',
  lede: 'AI tools change every week. The 6 engineers on my team moved from standard development to agentic workflows because I tested each practice on real features first, kept what worked, and mentored them through it.',
  steps: [
    { t: 'Learn', b: 'Try each new tool on real work, not demos, and keep only what holds up.' },
    { t: 'Codify', b: 'Turn what works into shared practice: specs, prompts, review checklists, gates.' },
    { t: 'Mentor', b: 'Pair, review and guide each engineer until the workflow is their own.' },
  ],
};

export const loop = [
  { id: 'brief', title: 'Brief', body: 'Goal, limits and what done looks like, written before any code.' },
  { id: 'build', title: 'Build', body: 'Agents work in parallel, one branch and one pull request each.' },
  { id: 'gate', title: 'Gate', body: 'Tests, accessibility and contract checks fail the build, not the reviewer.', signal: true },
  { id: 'review', title: 'Review', body: 'A person reads the diff, then merges or sends it back.' },
  { id: 'ship', title: 'Ship', body: 'Versioned release, changelog, migration notes.' },
];

export const side = [
  {
    id: 'monodot',
    tag: 'Design system',
    title: 'Monodot',
    lede: 'A complete design system, built with agents in my own time. This page runs on it.',
    cta: { label: 'Browse the live docs', path: 'monodot/' },
    points: [
      'Accessible React components, charts and a responsive grid.',
      'One token source for web, React Native, iOS, Android and Flutter.',
      'Light and dark themes from the same semantic tokens.',
      'CI fails on a contrast drop or an accessibility violation.',
    ],
  },
  {
    id: 'video',
    tag: 'Platform',
    title: 'Video studio',
    lede: 'From the first idea to running YouTube channels, many from one studio. Agents research, script, design, voice, review and publish. I make the taste calls.',
    points: [
      'Chat-first app: each video is one Claude Code session that stops only for my pick, with three options and a recommendation.',
      'Multi-agent: each step runs on Claude, ChatGPT or Gemini, on a plan or an API key, with every run in one cost ledger.',
      'A style library of 24 looks and 50 scene templates, 3D included, with cuts timed to the music beat.',
      'Every render is watched by a blind panel of 3 AI reviewers, then auto QA checks frames, sound, captions and text.',
      'Runs each channel too: its own style and settings, a daily idea scout, a to-do list, comments with translation, and a dashboard with suggestions.',
      'Paid voice and uploads run only on my click. English, Hindi and Telugu, Shorts included, and it works from my phone.',
    ],
  },
];

export const skills = [
  { group: 'Agentic engineering', lead: true, items: ['Claude Code', 'Claude Cowork', 'Multi-agent workflows', 'Claude skills and plugins', 'MCP servers', 'Spec-driven development', 'Test-driven development', 'Quality gates and evals', 'RAG pipelines', 'Product research', 'Team enablement'] },
  { group: 'Platform and cloud', items: ['API platforms', 'AWS Lambda', 'API Gateway', 'DynamoDB', 'GCP', 'Docker'] },
  { group: 'Enterprise integration', items: ['REST APIs', 'OpenAPI', 'OAuth 2.0 and SSO', 'Webhooks', 'Event-driven (Kafka)', 'Data mapping and ETL', 'Airflow', 'Microsoft Teams', 'PeopleSoft', 'DocuSign'] },
  { group: 'Product engineering', items: ['Java', 'Spring Boot', 'TypeScript', 'React', 'Python', 'PostgreSQL'] },
];

export const experience = [
  {
    company: 'Magnit Global India Pvt. Ltd.',
    role: 'Lead Software Engineer',
    period: 'Nov 2022 – Present',
    note: 'Lead since Sep 2024. Built a vendor-agnostic API platform for a workforce product, now being extended to more products. Earlier: enterprise integrations, GDPR and labour-law compliance, and an Oracle to PostgreSQL migration with zero data loss.',
  },
  {
    company: 'HealthcareNow',
    role: 'Project Leader',
    period: 'Aug 2021 – Dec 2022',
    note: 'Employee #2. Built a hospital management system from scratch and grew the engineering team from zero.',
  },
  {
    company: 'ADP',
    role: 'Member Technical to Senior Member Technical',
    period: 'Mar 2015 – Jul 2021',
    note: 'Recruiting products for Workforce Now. Shared React components used across teams.',
  },
];

export const awards = [
  { value: '#1', title: 'ADP India Hackathon', body: 'First place in India, then one of 10 teams in the global round.' },
  { value: '3×', title: 'Best Employee of the Month', body: 'ADP.' },
];

export const pillars = [
  { title: 'Agentic engineering in practice', body: 'Specs, gates and review: what makes agent output safe to ship.' },
  { title: 'Taking a team agentic', body: 'What I changed for planning, review and growing engineers.' },
  { title: 'API platforms on AWS', body: 'Growing one product’s API into a platform for many.' },
];

export const education = { degree: 'B.Tech, Computer Science & Engineering', school: 'JNTU Anantapur', period: '2010 – 2014' };
