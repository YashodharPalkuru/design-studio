import {
  Container, Grid, Col, Stack, Text, Link, Button, IconButton, Badge, Chip, Card, Divider, Alert, Tooltip, Icon,
  SiteHeader, Timeline, useTheme,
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

const NAV = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

function Header({ theme, onTheme }) {
  return (
    <SiteHeader
      label="Sections"
      brand={<a href="#top" className="pf-mark" aria-label={`${person.name}, home`}><span aria-hidden="true">{person.initials}</span></a>}
      links={NAV.map((n) => ({ label: n.label, href: `#${n.id}` }))}
      actions={
        <IconButton
          icon={theme === 'dark' ? 'sun' : 'moon'}
          label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          variant="ghost"
          onClick={onTheme}
        />
      }
    />
  );
}

function Section({ id, label, title, children }) {
  return (
    <section id={id} className="pf-section" aria-labelledby={`${id}-h`}>
      <Container>
        <Stack gap={2} className="pf-section-head">
          <Text variant="label" tone="secondary">{label}</Text>
          <Text variant="headline-m" as="h2" id={`${id}-h`}>{title}</Text>
        </Stack>
        {children}
      </Container>
    </section>
  );
}

export default function App() {
  // Nothing saved: follow the OS (matches the pre-paint script in index.html).
  const { theme, setTheme } = useTheme({ fallback: 'system' });
  const toggle = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  const open = countReview();
  return (
    <>
      <a href="#main" className="pf-skip">Skip to content</a>
      <Header theme={theme} onTheme={toggle} />
      <main id="main">
        {REVIEW && open.length > 0 && (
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
              <Text variant="headline-l" as="h1" id="hero-h" className="pf-h1">{person.name}</Text>
              <p className="pf-lede">{person.intro}</p>
              <Text tone="secondary" className="pf-sub">{person.headline}</Text>
              <Stack direction="row" gap={3} wrap>
                <Button variant="primary" href={links[0].href} icon="brand-linkedin">LinkedIn</Button>
                <Button href={links[1].href} icon="brand-github">GitHub</Button>
              </Stack>
            </Stack>
            <Grid className="pf-stats">
              {stats.map((s) => (
                <Col key={s.label} span={2} sm={4} md={3}>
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
            <Col span={4} sm={8} md={8}>
              <Stack gap={4}>
                {about.map((p) => <Text key={p.slice(0, 20)} className="pf-prose">{p}</Text>)}
              </Stack>
            </Col>
            <Col span={4} sm={8} md={4}>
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
              <Col key={w.id} span={4} sm={4} md={4}>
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
            <Col span={4} sm={8} md={12}>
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
          <Timeline
            label="Work history"
            className="pf-timeline"
            items={experience.map((e, i) => ({
              id: e.company,
              current: i === 0,
              meta: `${e.period} · ${e.place}`,
              title: <>{e.role} <Verify note={e.review} /></>,
              subtitle: e.company,
              content: (
                <div className="pf-role-body">
                  {e.progression && <Text variant="body-s" tone="secondary">{e.progression}</Text>}
                  {e.groups.map((g, gi) => (
                    <div key={gi} className="pf-group">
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
              ),
            }))}
          />
        </Section>

        <Section id="skills" label="Skills" title="What I work with">
          <Grid>
            {skills.map((s) => (
              <Col key={s.group} span={4} sm={4} md={s.group === 'AI' ? 12 : 6}>
                <Stack gap={3}>
                  <Stack direction="row" gap={2} align="center">
                    <Text variant="label" tone="secondary" as="h3">{s.group}</Text>
                    <Verify note={s.review} />
                  </Stack>
                  <div className="pf-chips">{s.items.map((i) => <Chip key={i} label={i} />)}</div>
                  {s.group === 'AI' && <Text variant="body-s" tone="secondary">Proficient with LLMs, RAG, AI agents and MCP. Next: an open-source MCP server and write-ups on what works in enterprise settings.</Text>}
                </Stack>
              </Col>
            ))}
          </Grid>
        </Section>

        <Section id="writing" label="Writing & leadership" title="What I write about">
          <Grid>
            {pillars.map((p) => (
              <Col key={p.n} span={4} sm={8} md={4}>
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
            <Col span={4} sm={8} md={6}>
              <Text className="pf-prose">The fastest way to reach me is a LinkedIn message.</Text>
            </Col>
            <Col span={4} sm={8} md={6}>
              <ul className="pf-links">
                {links.map((l) => (
                  <li key={l.id}>
                    <Stack direction="row" gap={2} align="center">
                      <Icon name={`brand-${l.id}`} size="sm" className="pf-link-icon" />
                      <Text variant="label" tone="secondary" as="span">{l.label}</Text>
                    </Stack>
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
