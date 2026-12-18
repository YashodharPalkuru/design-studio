import { useEffect, useState } from 'react';
import {
  Container, Grid, Col, Stack, Text, Link, Button, IconButton, Badge, Chip, Card, Divider, Tooltip, Icon,
  Timeline, Toggle, Progress,
} from '@studio/monodot-react';
import { Shell, useHref } from './Shell.jsx';
import {
  person, links, runLog, stats, platform, sow, shift, loop, side, skills, experience, awards, pillars, education,
} from './content.js';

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

function Section({ id, label, title, intro, children }) {
  return (
    <section id={id} className="pf-section" aria-labelledby={`${id}-h`}>
      <Container>
        <Stack gap={3} className="pf-section-head">
          <Text variant="label" tone="secondary">{label}</Text>
          <Text variant="headline-m" as="h2" id={`${id}-h`}>{title}</Text>
          {intro && <Text tone="secondary" className="pf-prose">{intro}</Text>}
        </Stack>
        {children}
      </Container>
    </section>
  );
}

/* Hero session log: lines appear once, then it stops. Static under reduced motion. */
function RunLog() {
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reduce && shown < runLog.length) { setShown(runLog.length); return undefined; }
    if (shown >= runLog.length) return undefined;
    const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 400 : 560);
    return () => clearTimeout(t);
  }, [shown]);
  const done = shown >= runLog.length;
  return (
    <figure className="pf-run" aria-label="Agent session: the video platform making a video">
      <div className="pf-run-bar" aria-hidden="true">
        <span className="pf-run-dot" />
        <Text variant="caption" tone="secondary" as="span">agent session</Text>
        <Text variant="caption" tone="secondary" as="span" className="pf-run-state">{done ? 'shipped' : 'running'}</Text>
      </div>
      <ol className="pf-run-lines">
        {runLog.map((l, i) => (
          <li key={l.t} className={`pf-run-line is-${l.k}${i < shown ? ' is-on' : ''}`}>
            <span className="pf-run-k" aria-hidden="true">{l.k === 'cmd' ? '$' : <Icon name={l.k === 'ok' ? 'check' : 'chevron-right'} size="sm" />}</span>
            <span>{l.t}</span>
          </li>
        ))}
      </ol>
      <Progress label="Session progress" value={shown} max={runLog.length} variant="dots" segments={runLog.length} />
    </figure>
  );
}

/* Live Monodot preview: real components from the system this page is built on. */
function BrandDemo() {
  const [on, setOn] = useState(true);
  return (
    <div className="pf-demo">
      <div className="pf-brand">
        <Stack gap={4}>
          <Stack direction="row" justify="space-between" align="center" gap={3}>
            <Text variant="label" tone="secondary">Live preview</Text>
            <Badge variant="outline">Monodot</Badge>
          </Stack>
          <Card value="₹4.2 L" label="Monthly cloud spend" />
          <Stack direction="row" justify="space-between" align="center" gap={3}>
            <Text variant="body-s">Alerts on</Text>
            <Toggle label="Alerts" checked={on} onCheckedChange={setOn} />
          </Stack>
          <Stack direction="row" gap={2} wrap>
            <Button variant="primary" size="sm">Approve</Button>
            <Button size="sm">Details</Button>
          </Stack>
        </Stack>
      </div>
      <Text variant="caption" tone="secondary">Real components, not a screenshot. Try the toggle; the buttons are for show.</Text>
    </div>
  );
}

const PIPE = [
  { t: 'Ideas', d: 'daily scout, ranked on demand and gaps' },
  { t: 'Script', d: 'one question, a running example, a payoff', gate: true },
  { t: 'Fact check', d: 'every number sourced, signed off', gate: true },
  { t: 'Visuals', d: '24 styles, shot recipes, licensed media' },
  { t: 'Voice', d: 'narrator picked by script, en · hi · te' },
  { t: 'Watch', d: '3 blind AI reviewers per clip', gate: true },
  { t: 'QA', d: 'frames, sound, captions, safe area', gate: true },
  { t: 'Publish', d: 'upload, Shorts, end screen' },
  { t: 'Channel', d: 'comments, dashboard, lessons fed back' },
];
function Pipeline() {
  return (
    <ol className="pf-pipe" aria-label="Pipeline stages">
      {PIPE.map((p) => (
        <li key={p.t} className={p.gate ? 'is-gate' : undefined}>
          <span className="pf-pipe-dot" aria-hidden="true" />
          <span className="pf-pipe-t">{p.t}</span>
          <span className="pf-pipe-d">{p.d}{p.gate && <span className="md-visually-hidden"> (gate)</span>}</span>
          {p.gate && <Badge variant="outline" aria-hidden="true">Gate</Badge>}
        </li>
      ))}
    </ol>
  );
}

function SideProject({ p, aside }) {
  const href = useHref();
  return (
    <article className="pf-project" aria-labelledby={`p-${p.id}`}>
      <Grid>
        <Col span={4} sm={8} md={7}>
          <Stack gap={4}>
            <Text variant="label" tone="secondary">{p.tag}</Text>
            <Text variant="headline-m" as="h3" id={`p-${p.id}`}>{p.title}</Text>
            <Text className="pf-lede-s">{p.lede}</Text>
            <ul className="pf-points">{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
            {p.cta && <div><Button variant="inverse" href={href(p.cta.path)} icon="arrow-right" external={false}>{p.cta.label}</Button></div>}
          </Stack>
        </Col>
        <Col span={4} sm={8} md={5}>{aside}</Col>
      </Grid>
    </article>
  );
}

function PostList({ posts }) {
  const href = useHref();
  return (
    <ul className="pf-posts">
      {posts.map((p) => (
        <li key={p.slug}>
          <a className="pf-post-a" href={href(`blog/${p.slug}/`)}>
            <Text variant="caption" tone="secondary" as="span">{p.dateText}{p.youtube ? ' · video' : ''}</Text>
            <Text variant="heading" as="span" className="pf-post-t">{p.title}</Text>
            <Text variant="body-s" tone="secondary" as="span">{p.description}</Text>
          </a>
        </li>
      ))}
    </ul>
  );
}
export { PostList };

export default function App({ posts = [] }) {
  const href = useHref();
  const [monodot, video] = side;
  return (
    <Shell>
        {/* Hero */}
        <section id="top" className="pf-hero" aria-labelledby="hero-h">
          <div className="pf-dotfield" aria-hidden="true" />
          <Container>
            <Grid className="pf-hero-grid">
              <Col span={4} sm={8} md={7}>
                <Stack gap={5}>
                  <Stack direction="row" gap={2} align="start" className="pf-eyebrow">
                    <span className="pf-now" role="img" aria-label="Currently" />
                    <Text variant="label" tone="secondary">{person.eyebrow.split(' · ').map((part, i) => <span key={part}>{i ? ' · ' : ''}<span className="pf-nowrap">{part}</span></span>)}</Text>
                  </Stack>
                  <Text variant="headline-l" as="h1" id="hero-h" className="pf-h1">
                    <span className="pf-name">{person.name}<span className="md-visually-hidden">: </span></span>
                    {person.headline}
                  </Text>
                  <p className="pf-lede">{person.intro}</p>
                  <Stack direction="row" gap={3} wrap>
                    <Button variant="primary" href={links[0].href} icon="brand-linkedin">LinkedIn</Button>
                    <Button href={links[1].href} icon="brand-github">GitHub</Button>
                  </Stack>
                </Stack>
              </Col>
              <Col span={4} sm={8} md={5}>
                <RunLog />
              </Col>
            </Grid>
            <Grid className="pf-stats">
              {stats.map((s) => (
                <Col key={s.label} span={2} sm={4} md={3}>
                  <div className="pf-stat">
                    <span className="pf-stat-v">{s.value}</span>
                    <Text variant="body-s" tone="secondary">{s.label}</Text>
                  </div>
                </Col>
              ))}
            </Grid>
          </Container>
        </section>

        {/* Impact: API platform */}
        <Section id="impact" label={platform.tag} title={platform.title} intro={platform.lede}>
          <ol className="pf-grow">
            {platform.steps.map((s) => (
              <li key={s.t} className={`pf-grow-step${s.signal ? ' is-signal' : ''}${s.next ? ' is-next' : ''}`}>
                <Text variant="label" tone="secondary">{s.k}</Text>
                <Text variant="heading" as="h3">{s.t}</Text>
                <Text variant="body-s" tone="secondary">{s.d}</Text>
              </li>
            ))}
          </ol>
          <div className="pf-chips pf-chips-after" role="group" aria-label="Stack">
            {platform.stack.map((x) => <Chip key={x} label={x} />)}
          </div>
        </Section>

        {/* Impact: 3-day case */}
        <section className="pf-section" aria-labelledby="sow-h">
          <Container>
            <div className="pf-case">
              <Grid>
                <Col span={4} sm={8} md={5}>
                  <Stack gap={3}>
                    <Text variant="label" tone="secondary">{sow.tag}</Text>
                    <span className="pf-case-big" aria-hidden="true">3 days</span>
                    <Text variant="headline-m" as="h2" id="sow-h">{sow.title}</Text>
                    <Text tone="secondary" className="pf-prose">{sow.lede}</Text>
                  </Stack>
                </Col>
                <Col span={4} sm={8} md={7}>
                  <ol className="pf-phases">
                    {sow.phases.map((p, i) => (
                      <li key={p.t}>
                        <span className="pf-phase-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <Text variant="heading" as="h3">{p.t}</Text>
                          <Text variant="body-s" tone="secondary">{p.b}</Text>
                        </div>
                      </li>
                    ))}
                  </ol>
                  {sow.note && <Text variant="caption" tone="secondary" as="p" className="pf-case-note">{sow.note}</Text>}
                </Col>
              </Grid>
            </div>
          </Container>
        </section>

        {/* Teams */}
        <Section id="teams" label="Leading the shift" title={shift.title} intro={shift.lede}>
          <Grid className="pf-shift">
            {shift.steps.map((s, i) => (
              <Col key={s.t} span={4} sm={8} md={4}>
                <div className={`pf-shift-step${i === shift.steps.length - 1 ? ' is-signal' : ''}`}>
                  <span className="pf-shift-t">{s.t}</span>
                  <Text tone="secondary">{s.b}</Text>
                </div>
              </Col>
            ))}
          </Grid>
          <Stack gap={4} className="pf-loop-wrap">
            <Text variant="label" tone="secondary" as="h3">The loop my team runs</Text>
            <ol className="pf-loop">
              {loop.map((s, i) => (
                <li key={s.id} className={`pf-loop-step${s.signal ? ' is-signal' : ''}`}>
                  <span className="pf-loop-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <Text variant="heading" as="h4">{s.title}</Text>
                  <Text variant="body-s" tone="secondary">{s.body}</Text>
                </li>
              ))}
            </ol>
          </Stack>
        </Section>

        {/* Side builds */}
        <Section id="built" label="Built in my own time" title="Where I try the practices first">
          <Stack gap={8}>
            <SideProject p={monodot} aside={<BrandDemo />} />
            <Divider />
            <SideProject p={video} aside={<Pipeline />} />
          </Stack>
        </Section>

        <Section id="skills" label="Skills" title="What I work with">
          <Grid>
            {skills.map((s) => (
              <Col key={s.group} span={4} sm={8} md={s.lead ? 12 : 4}>
                <Stack gap={3} className={s.lead ? 'pf-skill-lead' : 'pf-skill'}>
                  <Text variant="label" tone={s.lead ? undefined : 'secondary'} as="h3">{s.group}</Text>
                  <div className="pf-chips">{s.items.map((i) => <Chip key={i} label={i} selected={s.lead} />)}</div>
                </Stack>
              </Col>
            ))}
          </Grid>
        </Section>

        <Section id="experience" label="Experience" title="11+ years of production systems">
          <Grid className="pf-exp">
            <Col span={4} sm={8} md={7}>
              <Timeline
                label="Work history"
                className="pf-timeline"
                items={experience.map((e, i) => ({
                  id: e.company,
                  current: i === 0,
                  meta: e.period,
                  title: e.role,
                  subtitle: e.company,
                  content: <Text variant="body-s" tone="secondary" className="pf-prose">{e.note}</Text>,
                }))}
              />
            </Col>
            <Col span={4} sm={8} md={5}>
              <Stack gap={4}>
                {awards.map((a) => (
                  <div key={a.title} className={`pf-award${a.value === '#1' ? ' is-signal' : ''}`}>
                    <span className="pf-award-v">{a.value}</span>
                    <div>
                      <Text variant="heading" as="h3">{a.title}</Text>
                      <Text variant="body-s" tone="secondary">{a.body}</Text>
                    </div>
                  </div>
                ))}
                <Card label="Education">
                  <Text variant="heading" as="p">{education.degree}</Text>
                  <Text variant="body-s" tone="secondary">{education.school} · {education.period}</Text>
                </Card>
              </Stack>
            </Col>
          </Grid>
        </Section>

        <Section id="writing" label="Writing" title="What I write about">
          <Grid>
            {pillars.map((p) => (
              <Col key={p.title} span={4} sm={8} md={4}>
                <Stack gap={2} className="pf-pillar">
                  <Text variant="heading" as="h3">{p.title}</Text>
                  <Text variant="body-s" tone="secondary">{p.body}</Text>
                </Stack>
              </Col>
            ))}
          </Grid>
          {posts.length > 0
            ? <Stack gap={4} className="pf-soon"><PostList posts={posts.slice(0, 3)} /><Link href={href('blog/')} external={false}>All writing</Link></Stack>
            : <Text variant="body-s" tone="secondary" className="pf-soon">First posts coming soon. Follow on LinkedIn to read them.</Text>}
        </Section>

        <Section id="contact" label="Contact" title="Taking your team agentic? Let’s talk.">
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
                    <Link href={l.href}>{l.handle}</Link>
                  </li>
                ))}
              </ul>
            </Col>
          </Grid>
        </Section>
    </Shell>
  );
}
