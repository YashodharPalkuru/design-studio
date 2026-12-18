# Going public

Static site: every page is pre-rendered HTML (home, /blog/, /blog/<slug>/) plus rss.xml, sitemap.xml and robots.txt.
Host: Cloudflare Pages (free plan; private repo is fine). Deploys run from `.github/workflows/portfolio-deploy.yml`
and do nothing until the four settings below exist.

## One-time steps (Yash)
1. Buy the domain (Cloudflare Registrar sells at cost; .com about $11/yr, .dev about $12/yr).
2. Cloudflare dashboard → Workers & Pages → Create → Pages → "Direct Upload" → name the project (e.g. `yashodhar-site`). Upload any file once to create it.
3. Project → Custom domains → add the domain (and `www`, redirected to the apex).
4. My Profile → API Tokens → Create token → template "Edit Cloudflare Workers" or a custom token with Account · Cloudflare Pages · Edit.
5. GitHub → design-studio → Settings → Secrets and variables → Actions:
   - secret `CLOUDFLARE_API_TOKEN`, secret `CLOUDFLARE_ACCOUNT_ID` (dashboard right sidebar)
   - variable `CF_PAGES_PROJECT` = project name, variable `SITE_URL` = `https://<domain>`
6. Merge the portfolio branch to main (or run the workflow by hand). The site is public from that moment.
7. Google Search Console and Bing Webmaster Tools: add the domain, submit `https://<domain>/sitemap.xml`.

## Writing a post
`content/posts/<slug>.md`:
```md
---
title: Post title
description: One sentence for search results and link previews.
date: 2026-12-20
tags: [agentic engineering, AWS]
youtube: VIDEO_ID        # optional: click-to-load video at the top
canonical: https://...   # only when the post was first published elsewhere
draft: true              # left out of public builds and feeds
---
Markdown body.
```
Cross-posting to Medium: publish here first, then use Medium's "Import a story" with the post URL. Medium sets the
canonical link back to this site, so search engines credit the original.

## Builds
| Command | Result |
|---|---|
| `npm run build` | Relative links ending in index.html (artifact preview), drafts excluded |
| `DRAFTS=1 npm run build` | Same, with drafts (noindex) |
| `SITE_URL=https://<domain> npm run build` | Public build: clean URLs, absolute canonical, feeds and sitemap on that origin |

## GitHub Pages (live now)

`.github/workflows/portfolio-pages.yml` builds and deploys on every push to main that touches the site, the docs or Monodot.
Site: https://yashodharpalkuru.github.io/design-studio/ . For a custom domain: add it in Settings → Pages, then set the
repo variable `PAGES_SITE_URL` to `https://<domain>` so canonical URLs, RSS, sitemap and the 404 page use it.
Pages needs a public repo on the free plan.
