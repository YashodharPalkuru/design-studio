// Site content, v3 (2026-12-11): impact first, agentic engineering throughout.
// Sources: Yash's own statements in the Personal Branding project (vendor-agnostic API platform across VMSs; 10+ products is future work, keep low-key,
// 6 engineers (team of 8 incl. Yash and his manager) moved to agentic workflows, an API in 3 days, hackathon), LinkedIn for titles and dates,
// Employer products and features stay unnamed (Yash, 2026-12-12): only the employer name in Experience.
// resume for earlier bullets, and the design-studio / video-platform repos (private, not linked).
// `review` marks a claim Yash must confirm. Shown as a badge in review builds.

export const person = {
  name: 'Yashodhar Palkuru',
  initials: 'YP',
  eyebrow: 'Agentic engineering · Hyderabad, India',
  location: 'Hyderabad, India',
  headline: 'I make engineering teams agentic.',
  intro: '11+ years building enterprise platforms. I built a vendor-agnostic API platform that works across enterprise systems, ship features from spec to production in days with AI agents, and teach teams to work the same way.',
};

export const links = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/yashodhar-palkuru', handle: 'in/yashodhar-palkuru' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/YashodharPalkuru', handle: 'YashodharPalkuru' },
  { id: 'x', label: 'X', href: 'https://x.com/IYashodhar', handle: '@IYashodhar' },
];

// Hero session log: the video platform (personal project), told as an agent session.
export const runLog = [
  { k: 'cmd', t: 'vp make how-gps-works' },
  { k: 'in', t: 'validate: storyboard against the schema' },
  { k: 'in', t: 'check: every number has a sourced claim' },
  { k: 'in', t: 'voice: en · hi · te, word timings' },
  { k: 'ok', t: 'render: pace and framing meet the standard' },
  { k: 'ok', t: 'built with Claude Code agents, reviewed by me' },
];

export const stats = [
  { value: '1 API', label: 'For every vendor system a client runs: a vendor-agnostic platform I built' },
  { value: '3 days', label: 'From spec to delivery: an enterprise integration API, built with agents' },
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
  title: 'An enterprise integration API, spec to delivery',
  lede: 'A production API that creates records in a third-party enterprise system, including a data integration with a second system. One feature, end to end, with Claude Code.',
  phases: [
    { t: 'Spec', b: 'Contracts, edge cases and acceptance criteria first.' },
    { t: 'Build', b: 'Claude Code builds the endpoints and the data integration against the spec.' },
    { t: 'Review and ship', b: 'I review every change, then it ships.' },
  ],
};

export const shift = {
  title: 'I learn it first. Then I teach it.',
  lede: 'Tools change every month. The 6 engineers on my team now build with AI agents because I tried each practice on real features first, kept what worked and taught it.',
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
      'Light and dark themes from the same semantic tokens.',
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
  { group: 'Enterprise integration', items: ['REST APIs', 'Microsoft Teams', 'PeopleSoft', 'DocuSign', 'Kafka', 'Airflow'] },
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
