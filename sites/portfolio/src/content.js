// Site content. Source of truth: resume "yashodhar_palkuru_resume.docx" (Drive, Aug 2026)
// and the Personal Branding project's linkedin-drafts.md (decision: "resume is truth").
// `review` marks a claim Yash must confirm before the site goes public. Shown as a badge
// in review builds (default) and hidden when built with VITE_REVIEW=0.

export const person = {
  name: 'Yashodhar Palkuru',
  initials: 'YP',
  role: 'Lead Software Engineer',
  location: 'Hyderabad, India',
  headline: 'Enterprise workforce platforms, integrations and AI on AWS.',
  intro: 'I build enterprise software for the world of work, and I lead the teams that ship it.',
};

export const links = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/yashodhar-palkuru', handle: 'in/yashodhar-palkuru' },
  { id: 'github', label: 'GitHub', href: 'https://github.com/YashodharPalkuru', handle: 'YashodharPalkuru' },
  { id: 'x', label: 'X', href: 'https://x.com/IYashodhar', handle: '@IYashodhar', review: 'Account has 0 posts. Keep or drop until posting starts?' },
];

export const stats = [
  { value: '11+', label: 'Years shipping enterprise SaaS' },
  { value: '8', label: 'Engineers and QA led today', review: 'Resume says 8 (5–6 devs + 2 QA); brief says 6. Resume used.' },
  { value: '3', label: 'Domains: workforce, HCM, healthcare' },
  { value: '#1', label: 'ADP India Hackathon' },
];

export const about = [
  '11+ years across workforce management, HCM and healthcare. I own delivery end to end, from requirements to production.',
  'Today I lead a team building Magnit Pulse, a Microsoft Teams-native workforce app. Before that I joined a healthcare startup as employee #2 and built its platform from scratch, after six years on recruitment products at ADP.',
  'I write about enterprise integrations, AI on AWS and leading engineering teams.',
];

export const experience = [
  {
    company: 'Magnit Global India Pvt. Ltd.',
    role: 'Lead Software Engineer',
    period: 'Nov 2022 – Present',
    place: 'Hyderabad',
    review: 'LinkedIn shows Senior SE until Aug 2024, Lead from Sep 2024. Resume used.',
    groups: [
      {
        title: 'Magnit Pulse · Teams-native workforce app (ground-up MVP)',
        points: [
          'Architected the client API layer on AWS: API Gateway, Lambda and DynamoDB, with per-client API keys and usage plans.',
          'Led the SAP Fieldglass integration across 8 approval workflow types (work orders, timesheets, expense sheets, SOW), so approvals happen inside Microsoft Teams.',
          'Lead a team of 8 (5–6 developers, 2 QA): planning, technical design, cross-team coordination and delivery.',
        ],
        review: 'Employer policy: is Pulse architecture detail OK to publish?',
      },
      {
        title: 'WAND · enterprise contingent-workforce platform',
        points: [
          'Integrated DocuSign into supplier documents, cutting turnaround from 2–3 days to same day.',
          'Automated supplier financial data flow through PeopleSoft, removing manual data entry during onboarding.',
          'Delivered GDPR right-to-erasure and data-retention enforcement for EU clients.',
          'Built a Swedish work-legislation compliance engine with tenure-limit tracking and alerts.',
          'Acting DBA for the Oracle to PostgreSQL migration: set up every environment and monitored Airflow pipelines to zero data loss.',
        ],
        review: '"600+ clients, 124 countries" left out until employer policy is checked.',
      },
    ],
    stack: ['Java', 'Spring Boot', 'Node.js', 'React', 'TypeScript', 'Python', 'AWS Lambda', 'DynamoDB', 'PostgreSQL', 'Airflow', 'Teams SDK'],
  },
  {
    company: 'HealthcareNow',
    role: 'Lead Software Engineer',
    period: 'Aug 2021 – Nov 2022',
    place: 'Hyderabad',
    review: 'LinkedIn says "Project Leader", ending Dec 2022. Resume used.',
    groups: [
      {
        points: [
          'Joined as employee #2 and built the hospital management system from scratch: OPD, IPD, pharmacy, lab, billing, admissions and OT.',
          'Designed a configurable multi-level approval workflow engine with dynamic assignees and escalation, used by every module.',
          'Owned requirements, microservice design, Angular UI and GCP deployment, and grew the engineering team from zero.',
        ],
      },
    ],
    stack: ['Spring Boot', 'Spring Data', 'MySQL', 'Angular', 'GCP'],
  },
  {
    company: 'ADP',
    role: 'Full Stack Developer',
    period: 'Mar 2015 – Jun 2021',
    place: 'Hyderabad',
    groups: [
      {
        points: [
          'Built candidate and recruiter modules for Workforce Now, ADP’s recruitment platform.',
          'Wrote reusable React framework components (virtual select, charts, phone number) adopted across product teams.',
          'Contributed to the PeopleSoft to Spring Boot microservices migration and introduced Kafka and Docker.',
          'Fixed 200+ production defects in 8 months during a stabilisation rotation.',
          'Won the ADP India Hackathon (1st place) and reached the global round of 10 teams. Best Employee of the Month three times.',
        ],
      },
    ],
    stack: ['React', 'Java', 'Spring Boot', 'Oracle', 'Kafka', 'Docker', 'AWS'],
  },
];

export const work = [
  { id: 'pulse', tag: 'AWS · Serverless', title: 'Client API for a Teams-native app', body: 'API Gateway, Lambda and DynamoDB behind a workforce app, with per-client keys and usage plans.', year: '2024–' , review: 'Year range guessed from the brief. Confirm.' },
  { id: 'fieldglass', tag: 'Integration', title: 'Approvals inside Microsoft Teams', body: 'SAP Fieldglass work orders, timesheets, expenses and SOW approvals, 8 workflow types, without leaving Teams.', year: '2024–', review: 'Year range guessed. Confirm.' },
  { id: 'workflow', tag: 'Platform', title: 'Multi-level approval engine', body: 'Unlimited approval levels, dynamic assignees and escalation, reused by every module of a hospital system.', year: '2021–22' },
  { id: 'compliance', tag: 'Compliance', title: 'GDPR and Swedish labour rules', body: 'Right-to-erasure, retention enforcement and tenure-limit alerts for temporary-worker contracts.', year: '2022–' },
  { id: 'migration', tag: 'Data', title: 'Oracle to PostgreSQL, zero data loss', body: 'Acting DBA: every environment set up, Airflow migration pipelines watched to completion.', year: '2022–' },
  { id: 'react', tag: 'Frontend', title: 'Shared React components at ADP', body: 'Virtual select, charts and phone-number components used across product teams.', year: '2017–21' },
];

export const next = {
  title: 'Open-source Java MCP server',
  body: 'A small Spring Boot + Spring AI server on public data, with tests, CI and design notes. Planned, not yet published.',
};

export const skills = [
  { group: 'Languages & backend', items: ['Java', 'Spring Boot', 'Python', 'TypeScript', 'JavaScript', 'Node.js', 'REST', 'Microservices'] },
  { group: 'Frontend', items: ['React', 'Angular', 'AngularJS', 'HTML', 'CSS'] },
  { group: 'Data & pipelines', items: ['PostgreSQL', 'Oracle', 'DynamoDB', 'Kafka', 'Apache Airflow', 'MySQL'] },
  { group: 'Cloud & infra', items: ['AWS Lambda', 'API Gateway', 'DynamoDB', 'Secrets Manager', 'GCP', 'Docker', 'Jenkins'] },
  { group: 'AI', items: ['MCP', 'LLMs', 'RAG', 'AI agents', 'AI-assisted development', 'scikit-learn', 'TensorFlow'], review: 'Resume says "familiar" with LLMs, RAG, agents, MCP. Shown as learning, not expertise.' },
];

export const pillars = [
  { n: '01', title: 'Enterprise AI integration', body: 'MCP, chat-platform bots and agents in real enterprise systems.' },
  { n: '02', title: 'Java, Spring and AWS modernisation', body: 'Moving legacy stacks to services and serverless without breaking delivery.' },
  { n: '03', title: 'Leading an engineering team', body: 'Planning, design reviews and delivery with a team of 8.' },
];

export const education = { degree: 'B.Tech, Computer Science & Engineering', school: 'JNTU Anantapur', period: '2010 – 2014' };
