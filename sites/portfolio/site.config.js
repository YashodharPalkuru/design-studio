// Public site settings. Set SITE_URL in the deploy environment once the domain is bought.
export default {
  siteUrl: (process.env.SITE_URL || 'https://example.com').replace(/\/$/, ''),
  title: 'Yashodhar Palkuru',
  tagline: 'I make engineering teams agentic.',
  description: 'Agentic engineering lead in Hyderabad. API platforms on AWS, features from spec to tested code in days with AI agents, and teams that work the same way.',
  author: 'Yashodhar Palkuru',
  locale: 'en_IN',
  sameAs: [
    'https://www.linkedin.com/in/yashodhar-palkuru',
    'https://github.com/YashodharPalkuru',
    'https://x.com/IYashodhar',
  ],
};
