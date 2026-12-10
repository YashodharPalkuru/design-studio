import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { Brand, Label, Stage, useTheme } from '../components/base.jsx';
import { Captions, ChapterMarker, ChartReveal, CodeBlock, Dip, EndScreen, LowerThird, Quote, StatReveal, Terminal, TitleCard, Wipe } from '../components/kit.jsx';
import { Thumbnail } from '../components/thumbnail.jsx';
import { frames } from '../core/motion.js';
import { HI } from './cues.js';

/** Scenes in ms -> <Sequence>s in frames at the composition's fps. */
function Timeline({ scenes }) {
  const { fps } = useVideoConfig();
  return scenes.map(([from, to, el], i) => <Sequence key={i} from={frames(from, fps)} durationInFrames={frames(to - from, fps)}>{el}</Sequence>);
}
const At = ({ ms, children }) => { const { fps } = useVideoConfig(); return React.cloneElement(children, { at: frames(ms, fps) }); };

/** Stand-in for camera footage in the samples. */
function Footage({ label = 'camera footage' }) {
  const t = useTheme();
  return (
    <AbsoluteFill style={{ background: `linear-gradient(135deg, ${t.color.surface}, ${t.color.bg})` }}>
      <Label style={{ position: 'absolute', right: t.safe.title.x, top: t.safe.title.y, opacity: 0.7 }}>{label}</Label>
    </AbsoluteFill>
  );
}

const CODE = `// Cache-aside: Redis first, then Postgres
async function getUser(id: string) {
  const hit = await redis.get(\`user:\${id}\`);
  if (hit) return JSON.parse(hit);

  const user = await db.users.findById(id);
  await redis.set(\`user:\${id}\`, JSON.stringify(user), {
    EX: 300, // seconds
  });
  return user;
}`;


/** 16:9 sample: every component in one 41 s episode. End screen covers the last 8 s. Captions ship as .srt. */
export function SampleVideo({ brand, mode, guides }) {
  return (
    <Brand brand={brand} mode={mode}>
      <Stage guides={guides}>
        <Timeline scenes={[
          [0, 2400, <TitleCard kicker="System design · Ep 01" title="Caching, simply" subtitle="Make the slow path rare" />],
          [2400, 5400, <ChapterMarker index={1} total={3} title="Why cache?" />],
          [5400, 10400, <><Footage /><LowerThird name="Yash" role="Engineering lead · Hyderabad" /></>],
          [10400, 17400, <CodeBlock code={CODE} lang="ts" file="user-service.ts" highlightLines={[3, 7, 8]} />],
          [17400, 21400, <Terminal title="load test" lines={[{ cmd: 'npx autocannon -c 50 /users/42' }, { out: 'Latency p50   12 ms' }, { out: 'Latency p95   38 ms' }, { out: 'Req/sec       4,120' }]} />],
          [21400, 25400, <ChartReveal title="p95 latency, ms" data={[{ label: 'No cache', value: 420 }, { label: 'DB index', value: 160 }, { label: 'Redis', value: 38 }]} highlight={2} format="ms" />],
          [25400, 29400, <StatReveal value={480000} format="inr" label="Infra saved per year" note="Two fewer read replicas" />],
          [29400, 33400, <Quote text="Cache what you can explain. Measure what you cannot." by="Episode notes" />],
          [33400, 41400, <EndScreen line="Next: cache invalidation" handle="@yourchannel" />],
        ]} />
        <At ms={10400}><Wipe /></At>
        <At ms={21400}><Dip /></At>
        {/* Long videos: upload EN as .srt (render writes SampleVideo.en.srt) instead of burning it in. */}
      </Stage>
    </Brand>
  );
}


const SHORT_CODE = `v = cache.get(k)
if (v) return v
v = db.find(id)
cache.set(k, v)`;

/** 9:16 Short with Hindi burned-in captions, kept clear of the Shorts UI. */
export function SampleShort({ brand, mode, guides }) {
  return (
    <Brand brand={brand} mode={mode}>
      <Stage guides={guides}>
        <Timeline scenes={[
          [0, 2400, <TitleCard kicker="Shorts · System design" title="Cache it." />],
          [2400, 6400, <StatReveal value={38} from={420} format="ms" label="p95 latency" note="was 420 ms" />],
          [6400, 12000, <CodeBlock code={SHORT_CODE} lang="py" highlightLines={[2]} />],
          [12000, 14000, <TitleCard kicker="Full episode" title="On the channel" />],
        ]} />
        <Captions cues={HI} />
      </Stage>
    </Brand>
  );
}

/** 1:1 quote card for community posts. */
export function SampleSquare({ brand, mode, guides }) {
  return (
    <Brand brand={brand} mode={mode}>
      <Stage guides={guides}><Quote text="Make the slow path rare, not fast." by="Caching, simply" /></Stage>
    </Brand>
  );
}

export function ThumbnailStill({ brand, mode, guides, ...props }) {
  return <Brand brand={brand} mode={mode} format="thumbnail"><Thumbnail {...props} guides={guides} /></Brand>;
}

/** Safe-zone reference frame for a format. */
export function SafeZones({ brand, mode, format }) {
  return (
    <Brand brand={brand} mode={mode} format={format}>
      <Stage guides><SafeLabel format={format} /></Stage>
    </Brand>
  );
}
function SafeLabel({ format }) {
  const t = useTheme();
  return <div style={{ position: 'absolute', left: t.safe.content.x + t.px(40), top: t.safe.content.y + t.px(80), ...t.type.heading }}>{format} · {t.frame.width}×{t.frame.height}</div>;
}
