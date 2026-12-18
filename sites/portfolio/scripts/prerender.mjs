// Pre-render every page to static HTML (home, blog index, posts) and write rss.xml, sitemap.xml, robots.txt.
// Runs after `vite build` (client) and `vite build --ssr src/entry-server.jsx --outDir dist-ssr`.
// Env: SITE_URL (public origin; also turns on clean URLs), DRAFTS=1 (include draft posts), CLEAN_URLS=0|1.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { marked } from 'marked';
import site from '../site.config.js';

const dir = fileURLToPath(new URL('..', import.meta.url));
const dist = join(dir, 'dist');
const { render } = await import(pathToFileURL(join(dir, 'dist-ssr', 'entry-server.js')).href);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const clean = process.env.CLEAN_URLS ? process.env.CLEAN_URLS === '1' : Boolean(process.env.SITE_URL);
const drafts = process.env.DRAFTS === '1';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---- Posts: content/posts/<slug>.md with a small YAML front matter (key: value, [a, b] lists).
function frontMatter(src) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  if (!m) return [{}, src];
  const data = {};
  for (const line of m[1].split('\n')) {
    const t = line.replace(/\s+#.*$/, '').trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf(':'); if (i < 0) continue;
    const k = t.slice(0, i).trim(); let v = t.slice(i + 1).trim();
    if (v.startsWith('[') && v.endsWith(']')) v = v.slice(1, -1).split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    else if (v === 'true' || v === 'false') v = v === 'true';
    else v = v.replace(/^['"]|['"]$/g, '');
    data[k] = v;
  }
  return [data, src.slice(m[0].length)];
}
const postsDir = join(dir, 'content', 'posts');
const posts = readdirSync(postsDir).filter((f) => f.endsWith('.md')).map((f) => {
  const [fm, body] = frontMatter(readFileSync(join(postsDir, f), 'utf8'));
  const slug = f.replace(/\.md$/, '');
  for (const k of ['title', 'description', 'date']) if (!fm[k]) throw new Error(`${f}: front matter needs ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) throw new Error(`${f}: date must be YYYY-MM-DD`);
  const [y, mo, d] = fm.date.split('-').map(Number);
  const words = body.split(/\s+/).filter(Boolean).length;
  return {
    slug, title: fm.title, description: fm.description, date: fm.date, dateText: `${d} ${MONTHS[mo - 1]} ${y}`,
    tags: Array.isArray(fm.tags) ? fm.tags : [], youtube: fm.youtube || null, draft: fm.draft === true,
    canonical: fm.canonical || `${site.siteUrl}/blog/${slug}/`, readMins: Math.max(1, Math.round(words / 220)),
    html: marked.parse(body, { gfm: true }),
  };
}).filter((p) => drafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date));
const summary = posts.map(({ html, ...rest }) => rest);

// ---- Page writer
const feed = posts.some((p) => !p.draft); // RSS link only once a post is public
function page({ out, depth, props, title, description, url, type = 'website', jsonLd, extraHead = '', rootOverride }) {
  const root = rootOverride || (depth ? '../'.repeat(depth) : './');
  const html = render({ ...props, root, clean, feed });
  const json = JSON.stringify({ ...props, root, clean, feed }).replace(/</g, '\\u003c');
  const head = [
    `<link rel="icon" href="${root}favicon.svg" type="image/svg+xml" />`,
    url ? `<link rel="canonical" href="${esc(url)}" />` : '<meta name="robots" content="noindex" />',
    url ? `<meta property="og:url" content="${esc(url)}" />` : '',
    `<meta property="og:site_name" content="${esc(site.title)}" />`,
    `<meta property="og:locale" content="${site.locale}" />`,
    `<meta property="og:image" content="${site.siteUrl}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(site.title)}: ${esc(site.tagline)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    feed ? `<link rel="alternate" type="application/rss+xml" title="${esc(site.title)}" href="${site.siteUrl}/rss.xml" />` : '',
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
    extraHead,
  ].filter(Boolean).join('\n    ');
  let doc = template
    .replace(clean ? /\s*<meta name="claude:search"[^>]*>/ : /(?!)/, '') // preview-tool hint: kept in the preview, not on the public site
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
    .replace(/(<meta property="og:type" content=")[^"]*(")/, `$1${type}$2`)
    .replace(/(src|href)="\.\/assets\//g, `$1="${root}assets/`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${html}</div>\n    <script type="application/json" id="pf-props">${json}</script>`);
  mkdirSync(join(dist, out, '..'), { recursive: true });
  writeFileSync(join(dist, out), doc);
}

const person = { '@type': 'Person', name: site.author, url: `${site.siteUrl}/`, sameAs: site.sameAs, jobTitle: 'Agentic engineering lead', address: { '@type': 'PostalAddress', addressLocality: 'Hyderabad', addressCountry: 'IN' } };

page({ out: 'index.html', depth: 0, props: { page: 'home', data: { posts: summary } }, title: `${site.title} · Agentic engineering`,
  description: site.description, url: `${site.siteUrl}/`, type: 'profile', jsonLd: { '@context': 'https://schema.org', ...person } });

page({ out: 'blog/index.html', depth: 1, props: { page: 'blog', data: { posts: summary } }, title: `Writing · ${site.title}`,
  description: 'Notes on agentic engineering: specs, gates, review and taking teams agentic.', url: `${site.siteUrl}/blog/`,
  jsonLd: { '@context': 'https://schema.org', '@type': 'Blog', name: `${site.title}: writing`, url: `${site.siteUrl}/blog/`, author: person } });

for (const p of posts) {
  page({ out: `blog/${p.slug}/index.html`, depth: 2, props: { page: 'post', data: { post: p } }, title: `${p.title} · ${site.title}`,
    description: p.description, url: p.canonical, type: 'article',
    extraHead: `<meta property="article:published_time" content="${p.date}" />${p.draft ? '\n    <meta name="robots" content="noindex" />' : ''}`,
    jsonLd: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date,
      author: person, mainEntityOfPage: p.canonical, ...(p.youtube ? { video: { '@type': 'VideoObject', name: p.title, embedUrl: `https://www.youtube.com/embed/${p.youtube}`, thumbnailUrl: `https://i.ytimg.com/vi/${p.youtube}/hqdefault.jpg`, uploadDate: p.date, description: p.description } } : {}) } });
}

// 404: served for any unknown path, so links are root-absolute on a public host.
const basePath = new URL(site.siteUrl).pathname.replace(/\/?$/, '/'); // '/' or a project-site path such as '/design-studio/'
page({ out: '404.html', depth: 0, rootOverride: basePath, props: { page: 'notfound', data: {} }, title: `Not found · ${site.title}`,
  description: 'This page does not exist.', url: null, jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Not found' } });

// ---- Feeds and crawl files (drafts never go in them)
const pub = posts.filter((p) => !p.draft);
const rfc822 = (d) => new Date(`${d}T09:00:00+05:30`).toUTCString();
writeFileSync(join(dist, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
<title>${esc(site.title)}</title>
<link>${site.siteUrl}/blog/</link>
<description>${esc(site.tagline)}</description>
<language>en-in</language>
<atom:link href="${site.siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
${pub.map((p) => `<item>
<title>${esc(p.title)}</title>
<link>${site.siteUrl}/blog/${p.slug}/</link>
<guid isPermaLink="true">${site.siteUrl}/blog/${p.slug}/</guid>
<pubDate>${rfc822(p.date)}</pubDate>
<description>${esc(p.description)}</description>
<content:encoded><![CDATA[${p.youtube ? `<p><a href="https://www.youtube.com/watch?v=${p.youtube}">Watch the video</a></p>` : ''}${p.html.replace(/]]>/g, ']]&gt;')}]]></content:encoded>
</item>`).join('\n')}
</channel>
</rss>
`);
const urls = ['/', '/blog/', ...pub.map((p) => `/blog/${p.slug}/`)];
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${site.siteUrl}${u}</loc></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.siteUrl}/sitemap.xml\n`);
rmSync(join(dir, 'dist-ssr'), { recursive: true, force: true });
console.log(`prerender: ${posts.length} post(s)${drafts ? ' incl. drafts' : ''}, clean URLs ${clean ? 'on' : 'off'}, site ${site.siteUrl}`);
