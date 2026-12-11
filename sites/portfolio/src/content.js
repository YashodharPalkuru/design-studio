// Site content, v2 (2026-12-11): repositioned around agentic engineering.
// Sources: LinkedIn for titles and dates (Yash, 2026-12-10), resume for bullets,
// and the design-studio, video-platform and bit-explorer-studio repos for project facts
// (counts checked against the repos on 2026-12-11). Repos are private: no repo links here.
// `review` marks a claim Yash must confirm. Shown as a badge in review builds.

export const person = {
  name: 'Yashodhar Palkuru',
  initials: 'YP',
  role: 'Lead Software Engineer',
  location: 'Hyderabad, India',
  headline: 'I ship software with AI agents.',
  intro: 'Lead engineer with 11+ years in production. I turn a spec into a working system with agent teams, and hold the quality bar with tests, gates and review.',
};

export const links = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/yashodhar-palkuru', handle: 'in/yashodhar-palkuru' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/YashodharPalkuru', handle: 'YashodharPalkuru' },
  { id: 'x', label: 'X', href: 'https://x.com/IYashodhar', handle: '@IYashodhar' },
];

// Hero run log. Every line is a fact from the design-studio repo.
export const runLog = [
  { k: 'cmd', t: 'claude · project design-studio' },
  { k: 'in', t: 'spec: monochrome design system, one red signal, every platform' },
  { k: 'in', t: 'agents: tokens · components · tests · docs · video' },
  { k: 'ok', t: '67 components · 3 brands · 5 platform outputs' },
  { k: 'ok', t: 'contrast gate: every text pair, both themes' },
  { k: 'ok', t: '38 pull requests merged · 10–11 Dec 2026' },
  { k: 'in', t: 'next: video-platform CLI' },
];

export const stats = [
  { value: '38', label: 'Pull requests merged in two days, design system and video kit' },
  { value: '67', label: 'Components in a design system built with agents' },
  { value: '15', label: 'Claude skills written for a video production pipeline' },
  { value: '11+', label: 'Years shipping enterprise software' },
];

export const loop = [
  { id: 'brief', title: 'Brief', body: 'Goal, limits and what done looks like, written before any code.' },
  { id: 'build', title: 'Build', body: 'Agents work in parallel threads, one branch and one pull request each.' },
  { id: 'gate', title: 'Gate', body: 'Tests, accessibility, contrast and fact checks fail the build, not the reviewer.', signal: true },
  { id: 'review', title: 'Review', body: 'I read the diff and the screenshots, then merge or send it back.' },
  { id: 'ship', title: 'Ship', body: 'Versioned release, changelog, migration notes.' },
];

export const projects = [
  {
    id: 'monodot',
    tag: 'Design system',
    title: 'Monodot',
    lede: 'A design system built by agents and held to a human bar. This page runs on it.',
    points: [
      '67 accessible React components, 5 charts and a 4/8/12 responsive grid.',
      'One token source builds web, React Native, iOS, Android and Flutter.',
      'Three brands from the same semantic tokens. Try them on the right.',
      'CI fails on a WCAG contrast drop, an axe violation or a breakpoint drift.',
      'Indian formatting built in: ₹, lakh and crore, IST, Hindi and Telugu scripts.',
    ],
    stack: ['Style Dictionary', 'React 19', 'Playwright', 'axe', 'Figma variables'],
  },
  {
    id: 'video',
    tag: 'Platform',
    title: 'Video platform',
    lede: 'A channel-agnostic pipeline: storyboard to voice to rendered video, from one CLI.',
    points: [
      'Five text-to-speech providers, including Sarvam for Indian languages.',
      'Every number on screen needs a sourced claim, and a person signs it off.',
      'Each render is scored for pace and framing; a render below the standard fails.',
      'Ships 8 Claude skills as a Claude Code plugin, from topic research to performance review.',
    ],
    stack: ['TypeScript', 'Remotion', 'zod', 'Claude Code plugins'],
  },
  {
    id: 'channel',
    tag: 'Agent workflow',
    title: 'Explainer channel studio',
    lede: 'Seven Claude skills that take an engineering topic to a publish-ready video.',
    points: [
      'Topic picking, research, script, localisation, thumbnails, publish pack and post-launch analysis.',
      'English, Hindi and Telugu from one storyboard.',
      'A human gate at every step; lessons feed back into the skills.',
    ],
    stack: ['Claude skills', 'Remotion', 'TTS', 'Python'],
  },
  {
    id: 'pulse',
    tag: 'Day job · AWS',
    title: 'Enterprise AI on AWS',
    lede: 'At Magnit I lead the team building Magnit Pulse, a Microsoft Teams-native workforce app.',
    points: [
      'Architected its client API on API Gateway, Lambda and DynamoDB, with per-client keys and usage plans.',
      'Led the SAP Fieldglass integration: 8 approval workflow types, approved inside Teams.',
      'Lead a team of 8 developers and QA.',
    ],
    stack: ['AWS Lambda', 'API Gateway', 'DynamoDB', 'Teams SDK', 'Java'],
  },
];

// Where the 38 merged pull requests went (design-studio, 10–11 Dec 2026).
export const prSplit = [
  { area: 'Design system', prs: 20 },
  { area: 'Video kit', prs: 14 },
  { area: 'This site', prs: 4 },
];

export const skills = [
  { group: 'Agentic engineering', lead: true, items: ['Claude Code', 'Multi-agent workflows', 'Claude skills and plugins', 'MCP', 'Spec-driven development', 'Quality gates and evals', 'Prompt design'] },
  { group: 'AI and data', items: ['LLMs', 'RAG', 'AI agents', 'Voice pipelines', 'Python', 'scikit-learn'] },
  { group: 'Cloud', items: ['AWS Lambda', 'API Gateway', 'DynamoDB', 'GCP', 'Docker', 'GitHub Actions'] },
  { group: 'Product engineering', items: ['TypeScript', 'React', 'Node.js', 'Java', 'Spring Boot', 'PostgreSQL', 'Design systems', 'WCAG 2.2'] },
];

export const experience = [
  {
    company: 'Magnit Global India Pvt. Ltd.',
    role: 'Lead Software Engineer',
    period: 'Nov 2022 – Present',
    note: 'Senior Software Engineer to Lead, Sep 2024. Magnit Pulse on AWS; SAP Fieldglass, PeopleSoft and DocuSign integrations; GDPR and Swedish labour-law compliance; Oracle to PostgreSQL migration with zero data loss.',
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
    note: 'Recruiting products for Workforce Now. Shared React components used across teams. ADP India Hackathon, 1st place.',
  },
];

export const pillars = [
  { title: 'Agentic engineering in practice', body: 'Specs, gates and review: what makes agent output safe to ship.' },
  { title: 'Enterprise AI on AWS', body: 'MCP, agents and chat-platform bots inside real enterprise systems.' },
  { title: 'Leading teams when agents write code', body: 'What changes for planning, review and growing engineers.' },
];

export const education = { degree: 'B.Tech, Computer Science & Engineering', school: 'JNTU Anantapur', period: '2010 – 2014' };
