import { useEffect, useState } from 'react';
import {
  Container, Grid, Col, Stack, Text, Link, IconButton, Badge, Chip, Card, Divider, Alert, Tooltip, Icon,
} from '@studio/monodot-react';
import { person, links, stats, about, experience, work, next, skills, pillars, education } from './content.js';

const REVIEW = import.meta.env.VITE_REVIEW !== '0';

function Verify({ note }) {
  if (!REVIEW || !note) return null;
  return (
    <Tooltip content={note}>
      <span className="pf-verify" tabIndex={0} aria-label={`Needs confirmation: ${note}`}>
        <Badge variant="outline">Verify</Badge>
      </span>
    </Tooltip>
  );
}

function countReview() {
  const all = [...links, ...stats, ...experience, ...experience.flatMap((e) => e.groups), ...work, ...skills];
  return all.filter((x) => x.review).map((x) => x.review);
}

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('theme', theme); } catch { /* private mode */ }
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

function Header({ theme, onTheme }) {
  return (
    <header className="pf-header">
      <Container className="pf-header-in">
        <a href="#top" className="pf-mark" aria-label={`${person.name}, home`}>
          <span className="pf-mark-dots" aria-hidden="true">{person.initials}</span>
        </a>
        <nav aria-label="Sections" className="pf-nav">
          {NAV.map((n) => <a key={n.id} href={`#${n.id}`} className="pf-nav-a">{n.label}</a>)}
        </nav>
        <IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          variant="ghost"
          onClick={onTheme}
        />
      </Container>
    </header>
  );
}

function Section({ id, label, title, children }) {
  return (
    <section id={id} className="pf-section" aria-labelledby={`${id}-h`}>
      <Container>
        <Stack gap={2} className="pf-section-head">
          <Text variant="label" tone="secondary">{label}</Text>
          <Text variant="title" as="h2" id={`${id}-h`}>{title}</Text>
        </Stack>
        {children}
      </Container>
    </section>
  );
}

export default function App() {
  const [theme, toggle] = useTheme();
  const open = countReview();
  return (
    <>
      <a href="#main" className="pf-skip">Skip to content</a>
      <Header theme={theme} onTheme={toggle} />
      <main id="main">
        {REVIEW && (
          <Container className="pf-review">
            <Alert title={`Review build: ${open.length} items need your confirmation`}>
              Items marked Verify come from your resume or LinkedIn drafts but conflict, guess, or may fall under employer policy. Build with VITE_REVIEW=0 to hide the marks.
            </Alert>
          </Container>
        )}

        {/* Hero */}
        <section id="top" className="pf-hero" aria-labelledby="hero-h">
          <div className="pf-dotfield" aria-hidden="true" />
          <Container>
            <Stack gap={5}>
              <Stack direction="row" gap={2} align="center" wrap>
                <span className="pf-now" role="img" aria-label="Currently" />
                <Text variant="label" tone="secondary">{person.role} · {person.location}</Text>
              </Stack>
              <h1 id="hero-h" className="pf-h1">{person.name}</h1>
              <p className="pf-lede">{person.intro}</p>
              <Text tone="secondary" className="pf-sub">{person.headline}</Text>
              <Stack direction="row" gap={3} wrap>
                <a className="md-btn md-btn-primary" href={links[0].href} target="_blank" rel="noopener noreferrer">
                  <Icon name="external-link" size="sm" /> LinkedIn<span className="md-visually-hidden"> (opens in a new tab)</span>
                </a>
                <a className="md-btn md-btn-secondary" href={links[1].href} target="_blank" rel="noopener noreferrer">
                  <Icon name="external-link" size="sm" /> GitHub<span className="md-visually-hidden"> (opens in a new tab)</span>
                </a>
              </Stack>
            </Stack>
            <Grid className="pf-stats">
              {stats.map((s) => (
                <Col key={s.label} span={2} sm={4} lg={3}>
                  <Card value={s.value} raised>
                    <Stack direction="row" gap={2} align="flex-start" justify="space-between">
                      <Text variant="body-s" tone="secondary">{s.label}</Text>
                      <Verify note={s.review} />
                    </Stack>
                  </Card>
                </Col>
              ))}
            </Grid>
          </Container>
        </section>

        <Section id="about" label="About" title="Builder, integrator, team lead">
          <Grid>
            <Col span={4} sm={8} lg={8}>
              <Stack gap={4}>
                {about.map((p) => <Text key={p.slice(0, 20)} className="pf-prose">{p}</Text>)}
              </Stack>
            </Col>
            <Col span={4} sm={8} lg={4}>
              <Card label="Education">
                <Text variant="heading" as="p">{education.degree}</Text>
                <Text variant="body-s" tone="secondary">{education.school} · {education.period}</Text>
              </Card>
            </Col>
          </Grid>
        </Section>

        <Section id="work" label="Selected work" title="Things I designed, led or shipped">
          <Grid>
            {work.map((w) => (
              <Col key={w.id} span={4} sm={4} lg={4}>
                <Card className="pf-work">
                  <Stack direction="row" justify="space-between" align="center" gap={2}>
                    <Text variant="label" tone="secondary">{w.tag}</Text>
                    <Stack direction="row" gap={2} align="center">
                      <Verify note={w.review} />
                      <Text variant="caption" tone="secondary">{w.year}</Text>
                    </Stack>
                  </Stack>
                  <Text variant="heading" as="h3">{w.title}</Text>
                  <Text variant="body-s" tone="secondary">{w.body}</Text>
                </Card>
              </Col>
            ))}
            <Col span={4} sm={8} lg={12}>
              <div className="pf-next">
                <Stack gap={2}>
                  <Stack direction="row" gap={2} align="center"><Badge variant="outline">Planned</Badge><Text variant="label" tone="secondary">Open source</Text></Stack>
                  <Text variant="heading" as="h3">{next.title}</Text>
                  <Text variant="body-s" tone="secondary">{next.body}</Text>
                </Stack>
              </div>
            </Col>
          </Grid>
        </Section>

        <Section id="experience" label="Experience" title="11+ years, three companies">
          <ol className="pf-timeline">
            {experience.map((e) => (
              <li key={e.company} className="pf-role">
                <div className="pf-role-meta">
                  <Text variant="label" tone="secondary">{e.period}</Text>
                  <Text variant="caption" tone="secondary">{e.place}</Text>
                </div>
                <div className="pf-role-body">
                  <Stack direction="row" gap={2} align="center" wrap>
                    <Text variant="heading" as="h3">{e.role}</Text>
                    <Verify note={e.review} />
                  </Stack>
                  <Text tone="secondary">{e.company}</Text>
                  {e.groups.map((g, i) => (
                    <div key={i} className="pf-group">
                      {g.title && (
                        <Stack direction="row" gap={2} align="center" wrap>
                          <Text variant="body" as="h4" className="pf-group-t">{g.title}</Text>
                          <Verify note={g.review} />
                        </Stack>
                      )}
                      <ul className="pf-points">
                        {g.points.map((p) => <li key={p}>{p}</li>)}
                      </ul>
                    </div>
                  ))}
                  <div className="pf-chips" aria-label="Stack">
                    {e.stack.map((s) => <Chip key={s} label={s} />)}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="skills" label="Skills" title="What I work with">
          <Grid>
            {skills.map((s) => (
              <Col key={s.group} span={4} sm={4} lg={s.group === 'AI' ? 12 : 6}>
                <Stack gap={3}>
                  <Stack direction="row" gap={2} align="center">
                    <Text variant="label" tone="secondary" as="h3">{s.group}</Text>
                    <Verify note={s.review} />
                  </Stack>
                  <div className="pf-chips">{s.items.map((i) => <Chip key={i} label={i} />)}</div>
                  {s.group === 'AI' && <Text variant="body-s" tone="secondary">Learning in public: building an MCP server and writing up what works in enterprise settings.</Text>}
                </Stack>
              </Col>
            ))}
          </Grid>
        </Section>

        <Section id="writing" label="Writing & leadership" title="What I write about">
          <Grid>
            {pillars.map((p) => (
              <Col key={p.n} span={4} sm={8} lg={4}>
                <Stack gap={2} className="pf-pillar">
                  <span className="pf-num" aria-hidden="true">{p.n}</span>
                  <Text variant="heading" as="h3">{p.title}</Text>
                  <Text variant="body-s" tone="secondary">{p.body}</Text>
                </Stack>
              </Col>
            ))}
          </Grid>
          <Text variant="body-s" tone="secondary" className="pf-soon">First articles coming soon. Follow on LinkedIn to read them.</Text>
        </Section>

        <Section id="contact" label="Contact" title="Let’s talk">
          <Grid>
            <Col span={4} sm={8} lg={6}>
              <Text className="pf-prose">The fastest way to reach me is a LinkedIn message.</Text>
            </Col>
            <Col span={4} sm={8} lg={6}>
              <ul className="pf-links">
                {links.map((l) => (
                  <li key={l.id}>
                    <Text variant="label" tone="secondary" as="span">{l.label}</Text>
                    <Stack direction="row" gap={2} align="center">
                      <Link href={l.href}>{l.handle}</Link>
                      <Verify note={l.review} />
                    </Stack>
                  </li>
                ))}
              </ul>
            </Col>
          </Grid>
        </Section>
      </main>
      <footer className="pf-footer">
        <Container>
          <Divider />
          <Stack direction="row" justify="space-between" wrap gap={3}>
            <Text variant="caption" tone="secondary">© 2026 {person.name}</Text>
            <Text variant="caption" tone="secondary">{person.location}</Text>
          </Stack>
        </Container>
      </footer>
    </>
  );
}
