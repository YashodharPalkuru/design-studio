import { useState } from 'react';
import { Container, Stack, Text, Chip, Link, Divider } from '@studio/monodot-react';
import { Shell, useHref } from './Shell.jsx';
import { PostList } from './App.jsx';
import { links } from './content.js';

/* Click-to-load YouTube: no third-party request until the reader asks for the video. */
export function YouTube({ id, title }) {
  const [on, setOn] = useState(false);
  return (
    <div className="pf-yt">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`}
          title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy"
        />
      ) : (
        <button type="button" className="pf-yt-btn" onClick={() => setOn(true)}>
          <img src={`https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="pf-yt-play" aria-hidden="true">▶</span>
          <span className="md-visually-hidden">Play video: {title}</span>
        </button>
      )}
      <a className="pf-yt-link" href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
    </div>
  );
}

export function BlogIndex({ posts }) {
  return (
    <Shell>
      <section className="pf-section pf-blog-head" aria-labelledby="blog-h">
        <Container>
          <Stack gap={3} className="pf-section-head">
            <Text variant="label" tone="secondary">Writing</Text>
            <Text variant="headline-l" as="h1" id="blog-h">Notes on agentic engineering</Text>
            <Text tone="secondary" className="pf-prose">How I take features and teams from spec to production with AI agents. Videos come with a written version.</Text>
          </Stack>
          {posts.length ? <PostList posts={posts} /> : <Text tone="secondary">First posts coming soon.</Text>}
        </Container>
      </section>
    </Shell>
  );
}

export function Post({ post }) {
  const href = useHref();
  return (
    <Shell>
      <article className="pf-section pf-article" aria-labelledby="post-h">
        <Container>
          <div className="pf-article-in">
            <Stack gap={4}>
              <Link href={href('blog/')} external={false}>All writing</Link>
              <Text variant="caption" tone="secondary" as="p"><time dateTime={post.date}>{post.dateText}</time> · {post.readMins} min read</Text>
              <Text variant="headline-l" as="h1" id="post-h">{post.title}</Text>
              <Text tone="secondary" className="pf-lede-s">{post.description}</Text>
              {post.tags?.length > 0 && <div className="pf-chips">{post.tags.map((t) => <Chip key={t} label={t} />)}</div>}
            </Stack>
            {post.youtube && <YouTube id={post.youtube} title={post.title} />}
            <div className="pf-prose-md" dangerouslySetInnerHTML={{ __html: post.html }} />
            <Divider />
            <Text tone="secondary">Questions or a different view? <a className="pf-inline-a" href={links[0].href}>Message me on LinkedIn</a>.</Text>
          </div>
        </Container>
      </article>
    </Shell>
  );
}
