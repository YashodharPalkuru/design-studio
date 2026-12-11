// Site content, v3 (2026-12-11): impact first, agentic engineering throughout.
// Sources: Yash's own statements in the Personal Branding project (API platform for 10+ products,
// team of 8 moved to agentic workflows, SOW API in 3 days, hackathon), LinkedIn for titles and dates,
// resume for earlier bullets, and the design-studio / video-platform repos (private, not linked).
// `review` marks a claim Yash must confirm. Shown as a badge in review builds.

export const person = {
  name: 'Yashodhar Palkuru',
  initials: 'YP',
  eyebrow: 'Agentic engineering · Hyderabad, India',
  location: 'Hyderabad, India',
  headline: 'I make engineering teams agentic.',
  intro: '11+ years building enterprise platforms. I lead an API platform for 10+ products, ship features from spec to production in days with AI agents, and teach teams to work the same way.',
};

export const links = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/yashodhar-palkuru', handle: 'in/yashodhar-palkuru' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/YashodharPalkuru', handle: 'YashodharPalkuru' },
  { id: 'x', label: 'X', href: 'https://x.com/IYashodhar', handle: '@IYashodhar' },
];

// Hero session log: the Fieldglass SOW feature, told as an agent session.
export const runLog = [
  { k: 'cmd', t: 'claude · magnit-pulse' },
  { k: 'in', t: 'spec: SOW creation API for SAP Fieldglass' },
  { k: 'in', t: 'build: endpoints · freelancer data integration · tests' },
  { k: 'in', t: 'review: every diff, every contract' },
  { k: 'ok', t: 'shipped end to end with Claude Code' },
  { k: 'ok', t: 'spec to delivery: 3 days' },
];

export const stats = [
  { value: '10+', label: 'Products on the API platform I lead' },
  { value: '3 days', label: 'From spec to delivery: a Fieldglass SOW API, built with agents' },
  { value: '8', label: 'Engineers I moved to agentic workflows' },
  { value: '#1', label: 'ADP India Hackathon, top 10 worldwide' },
];

export const platform = {
  tag: 'Magnit · AWS',
  title: 'One API platform, from one product to 10+',
  lede: 'I built the API platform for Magnit Pulse. It worked, so now I lead it as the API platform for all of Magnit’s 10+ products.',
  steps: [
    { k: 'Built', t: 'Magnit Pulse API', d: 'Client API on API Gateway, Lambda and DynamoDB, with per-client keys and usage plans.' },
    { k: 'Proved', t: 'SAP Fieldglass in Teams', d: '8 approval workflow types approved inside Microsoft Teams.' },
    { k: 'Now', t: 'Magnit API platform', d: 'One platform, the same patterns, for 10+ products. I lead it.', signal: true },
  ],
  stack: ['AWS Lambda', 'API Gateway', 'DynamoDB', 'Java', 'Teams SDK', 'SAP Fieldglass'],
};

export const sow = {
  tag: 'Case study · Claude Code',
  title: 'A Fieldglass SOW API, spec to delivery',
  lede: 'Statement-of-work creation for SAP Fieldglass in Magnit Pulse, including the freelancer data integration. One feature, end to end, with Claude Code.',
  phases: [
    { t: 'Spec', b: 'Contracts, edge cases and acceptance criteria first.' },
    { t: 'Build', b: 'Claude Code builds the endpoints and the freelancer data integration against the spec.' },
    { t: 'Review and ship', b: 'I review every change, then it ships.' },
  ],
};

export const shift = {
  title: 'I learn it first. Then I teach it.',
  lede: 'Tools change every month. My team of 8 now builds with AI agents because I tried each practice on real features first, kept what worked and taught it.',
  steps: [
    { t: 'Learn', b: 'Try the tool on real production work, not demos.' },
    { t: 'Codify', b: 'Write down what works: specs, prompts, review checklists, gates.' },
    { t: 'Teach', b: 'Pair, review and coach until the team runs the workflow on its own.' },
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
    points: [
      'Accessible React components, charts and a responsive grid.',
      'One token source for web, React Native, iOS, Android and Flutter.',
      'Three brands from the same tokens. Switch them on the right.',
      'CI fails on a contrast drop or an accessibility violation.',
    ],
  },
  {
    id: 'video',
    tag: 'Platform',
    title: 'Video platform',
    lede: 'Storyboard to voice to rendered video from one CLI, for any channel.',
    points: [
      'Hindi, Telugu and English voices from five speech providers.',
      'Every number on screen needs a source and a person’s sign-off.',
      'Ships its own Claude skills as a Claude Code plugin.',
    ],
  },
];

export const skills = [
  { group: 'Agentic engineering', lead: true, items: ['Claude Code', 'Multi-agent workflows', 'Claude skills and plugins', 'MCP', 'Spec-driven development', 'Quality gates and evals', 'Team enablement'] },
  { group: 'Platform and cloud', items: ['API platforms', 'AWS Lambda', 'API Gateway', 'DynamoDB', 'GCP', 'Docker'] },
  { group: 'Enterprise integration', items: ['SAP Fieldglass', 'Microsoft Teams', 'PeopleSoft', 'DocuSign', 'Kafka', 'Airflow'] },
  { group: 'Product engineering', items: ['Java', 'Spring Boot', 'TypeScript', 'React', 'Python', 'PostgreSQL'] },
];

export const experience = [
  {
    company: 'Magnit Global India Pvt. Ltd.',
    role: 'Lead Software Engineer',
    period: 'Nov 2022 – Present',
    note: 'Lead since Sep 2024. Magnit Pulse API platform, now the Magnit API platform for 10+ products. Earlier on WAND: PeopleSoft and DocuSign integrations, GDPR and Swedish labour-law compliance, Oracle to PostgreSQL with zero data loss.',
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
