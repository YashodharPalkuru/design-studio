# Hosting the docs site (private)

`npm run docs` writes plain static files to `docs-site/` (about 2.5 MB, ~130 files). Any static host works. Nothing is deployed today: pick one option below.

Get the files without building: Actions → **Docs site** → latest run → artifact `docs-site`.

## Options

Prices checked 2026-12-10 on the official pages. ₹ at 1 USD = ₹92.66 (10 Dec 2026). Before GST/card forex fees.

| | A. Cloudflare Pages + Access | B. AWS S3 + CloudFront | C. Netlify Pro |
|---|---|---|---|
| Monthly cost | **₹0** (Zero Trust Free, up to 50 users) | **₹0** (CloudFront flat-rate Free plan) | **₹1,853** ($20/month, Pro) |
| Yearly | ₹0 | ₹0 | ₹22,238 |
| Who can see it | People you allow by email (one-time PIN) or GitHub login | Anyone with the shared username + password (Basic auth in a CloudFront Function) | Anyone with the shared site password |
| Login quality | Per person, revocable, logged | One shared secret | One shared secret |
| Limits | 500 builds/month, 20,000 files, 25 MiB per file (Free) | 1M requests, 100 GB transfer per month (Free plan; not hard caps) | Per plan credits |
| Setup effort | 30–45 min: Pages project + Access application | 45–60 min: bucket, OAC, distribution, function | 10 min |
| Deploy | `wrangler pages deploy docs-site` or connect the repo | `aws s3 sync docs-site s3://…` + invalidation | Drag and drop the folder, or connect the repo |
| Fits you because | Free, real per-person access, room for 50 people | You already know AWS; one account for everything | Fastest, but costs money and uses a shared password |

**Recommendation: A (Cloudflare Pages + Access).** ₹0, and each viewer signs in as themselves, so removing someone is one click.

Main disadvantages of A:
- The Pages "access policy" toggle protects **preview** deployments only. Production (`<project>.pages.dev` or a custom domain) needs a separate **self-hosted Access application** for that hostname. Confidence: medium (from Cloudflare's docs; not tried here).
- A new account and a new dashboard to learn.

Not an option: **GitHub Pages**. Private Pages sites need GitHub Enterprise Cloud; on your plan the site would be public.

## A. Cloudflare Pages + Access (steps)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → **Upload assets** → upload `docs-site/` (or `npx wrangler pages deploy docs-site --project-name monodot-docs`).
2. Zero Trust → Access → Applications → Add → **Self-hosted** → domain `monodot-docs.pages.dev` (and your custom domain if any).
3. Policy: Allow → Emails → your address (and teammates). Login method: One-time PIN (or GitHub).
4. Pages project → Settings → General → enable the access policy too (covers preview URLs).
5. Check in a private window: you should see the Cloudflare login, not the docs.

## B. AWS S3 + CloudFront (steps)

1. S3 bucket, **Block all public access** on. Upload `docs-site/`.
2. CloudFront distribution, origin = the bucket with **Origin Access Control**; default root object `index.html`; choose the flat-rate **Free** plan.
3. CloudFront Function on viewer request: return 401 with `WWW-Authenticate: Basic` unless the `Authorization` header matches. Keep the credential out of the repo.
4. Deploy updates: `aws s3 sync docs-site s3://<bucket> --delete` then `aws cloudfront create-invalidation --paths "/*"`.

For per-person login instead of a shared password, put Amazon Cognito in front (Lambda@Edge, billed per request). Not costed here.

## C. Netlify Pro (steps)

1. Netlify → Add new site → Deploy manually → drop `docs-site/`.
2. Site configuration → Access & security → **Password protection** (Pro plan).

## What the site needs from a host

| Need | Why |
|---|---|
| Static files only | No server code, no environment variables |
| No rewrites | Every page is a real `.html` file; `404.html` exists for hosts that use it |
| Any path | All links are relative, so a sub-folder (`/docs/`) works too |
| `noindex` | Every page has `<meta name="robots" content="noindex">` as a second line of defence |

Sources: [Cloudflare Zero Trust plans](https://www.cloudflare.com/plans/sase-zero-trust/) · [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) · [Pages preview access](https://developers.cloudflare.com/pages/configuration/preview-deployments/) · [CloudFront flat-rate plans](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [Netlify pricing](https://www.netlify.com/pricing/) · [GitHub Pages visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site) · [USD/INR 10 Dec 2026](https://poundf.co.uk/usd-inr)
