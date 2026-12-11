> Copied from the Claude Doc "Monodot: name, trademark and licence check" (https://claude.ai/artifact/6XW7GCzkNq6CPh6ioBhq5z) on 11 Dec 2026. Snapshot of the 10 Dec 2026 research.
>
> **Outcome (10 Dec 2026):** Yash kept the name "Monodot" for an internal design system that is not sold. Rule: do not publish the packages publicly or show the name in product UI or marketing; rename first if that changes. The accent red was later moved from #D71921 to #D02A06.

# Monodot: name, trademark and licence check

Dec 10, 2026 · @Yash

> Not legal advice. Desk research only. Confidence noted per finding.

## Verdict

**Keep "Monodot" for personal sites and apps. Do not build a company or sell software in Europe under it. If the company plan is real, rename now (pick from the shortlist), while switching is cheap.**

| Factor | Finding | Risk |
| --- | --- | --- |
| EU trademark | **MONODOT** word mark, EUIPO No. 018917996, registered 8 Dec 2023, owner Nenad Slavujevic (individual, Germany). Classes 9, 25, 41, 42. Covers plain "Software", "Downloadable software", "Software design", "Software development services". Valid to Aug 2033. | **High** in EU (identical name, identical goods). Confidence: high. |
| India trademark | No MONODOT mark found in TMview (which includes India's IN data). Not run directly on IP India public search (captcha). | Low. Confidence: medium until you run the IP India search. |
| US trademark | None found (TMview includes USPTO). | Low. Confidence: medium. |
| Company using the name | **Mono Dot Company**, Riyadh, Saudi Arabia: tech company, app "Maestro Service". Site monodot.app (domain registered 31 Oct 2026). | Medium (same field, new, actively building). |
| .com domain | monodot.com held by HugeDomains (for sale, price unknown). | Branding cost, not legal. |
| Packages | npm, PyPI, pub.dev: monodot and mono-dot all free. | None. |
| GitHub | 17 small repos, none notable. One "monodot" Arch distro with a monochrome dot-matrix desktop (0 stars). | Low. |

## Domains (whois, 10 Dec 2026)

| Domain | Status |
| --- | --- |
| monodot.com | Taken, for sale (HugeDomains) |
| monodot.io | Taken (2023), no live site |
| monodot.app | Taken (Mono Dot Company, Riyadh) |
| monodot.in, monodot.co.in, monodot.dev, monodot.design, mono-dot.com | Free |

## Similarity to Nothing

| Item | Finding | Risk | Action |
| --- | --- | --- | --- |
| Name vs Nothing marks | Nothing's marks found: NOTHING, CMF BY NOTHING, ESSENTIAL SPACE. Its typeface is NDot (custom, by Colophon, exclusive to Nothing). "Monodot" is not confusingly close to any of them. | Low | None |
| Accent red | Monodot red **#D71921** is exactly the value widely cited as "Nothing Red" (Nothing publishes no official hex). Combined with black/white plus a dot-matrix display font, the overall look is close to Nothing's trade dress. | **Medium** for a commercial product; low for personal use | Shift the red (for example a warmer or cooler hue, ΔE > 10). One token change in primitives.json. |
| Fonts | Doto, not NDot. No Nothing font files or logos in the repo (scanned). | Low | None |
| Artwork, icons | Lucide icons and original components. No Nothing artwork found. | Low | None |

## Licences (from NOTICE.md, verified in repo)

| Asset | Licence | Obligation | Status |
| --- | --- | --- | --- |
| Doto, Inter, Space Mono | SIL OFL 1.1 | Ship OFL text with fonts. No Reserved Font Names declared in the bundled OFL files. Cannot sell the fonts on their own. | OK: OFL-\*.txt bundled |
| Noto Sans (Indian scripts) | SIL OFL 1.1 | Same, if bundled later | Fallback only |
| Lucide 1.89.0 | ISC (Feather-derived: MIT) | Keep licence text in source. No UI credit. | OK: vendored with LICENSE |
| React | MIT | Peer dependency | OK |
| Style Dictionary, Playwright, axe-core | Apache-2.0, MPL-2.0 | Build and test only; not shipped | OK |

Gap: the public showcase page still loads fonts from Google Fonts CDN. Legal impact none; privacy (EU GDPR rulings on Google Fonts CDN) is a minor point if you serve EU users. Self-host there too.

## Alternatives (all checked 10 Dec 2026)

Checked: TMview (EU, India, US and \~70 offices), whois, npm, PyPI, pub.dev, GitHub, web.

| Name | Trademarks (live, classes 9/35/42) | .com | .in | .dev | npm / PyPI / pub | GitHub repos | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Dotrune** | None | Free | Free | Free | Free | 0 | Cleanest. Coined, distinctive. |
| **Noirdot** | None | Free | Free | Free | Free | 4 | Says "dark + dot". "Noir" is descriptive, so weaker as a mark. |
| Graindot | None | Taken (2025) | Free | Free | not checked | not checked |  |
| Dotlume | None | Taken (2025) | Free | Free | Free | 6 |  |
| Dotwerk | None | Taken (2005) | Free | Free | not checked | not checked |  |

Rejected: Tittle, Bindu, Punctum, Inkdot, Stipl (live software marks found); Dotgrain, Dotloom, Monoloom (.com taken); Monadot (too close to the EU Monodot mark).

Recommendation: **Dotrune** if the company is a real plan. Keep "Monodot" as the internal code name of this first system if you like.

## Cheapest protection in India

| Step | Cost (₹) | Time |
| --- | --- | --- |
| 1. Run IP India public search yourself (wordmark, "contains", classes 9, 42, 35) | 0 | 15 min |
| 2. Buy .com + .in (+ .dev) | \~₹1,200 to ₹3,500 a year for 3 domains | Today |
| 3. File TM-A yourself on IP India e-filing as an individual: class 9 + class 42 | ₹4,500 a class, so **₹9,000** (class 35 adds ₹4,500) | Filing 1 day. Use ™ at once. |
| 4. Examination report | 0 (reply yourself) | Typically 1 to 3 months |
| 5. Journal publication, 4-month opposition window | 0 |  |
| 6. Registration (® allowed) | 0 | **Typically 8 to 18 months** if unopposed; longer if objected |
| Optional: agent to file and reply to objections | \~₹2,000 to ₹10,000 extra professional fee |  |
| Renewal | ₹9,000 a class every 10 years |  |
| Later: if you form a company, assign the mark to it (TM-P) | small official fee |  |

File as an individual now (lower fee). Startup-recognised companies (DPIIT) also pay the ₹4,500 rate. EU filing is pointless for "Monodot" (already taken there).

## Run these yourself (I could not)

| Database | Link | Why |
| --- | --- | --- |
| IP India public search | https://tmrsearch.ipindia.gov.in/ESEARCH/ | Captcha; authoritative for India |
| IP India e-filing | https://ipindiaonline.gov.in/trademarkefiling/ | To file TM-A |
| WIPO Global Brand Database | https://branddb.wipo.int/ | Worked for the first search, then blocked further queries |
| USPTO search | https://tmsearch.uspto.gov/ | Covered via TMview only |
| EUIPO record | https://euipo.europa.eu/eSearch/#details/trademarks/018917996 | The conflicting mark |
| App stores | Apple App Store, Google Play: search "Monodot" | Not searched directly |

## What is not known

| Gap | Effect |
| --- | --- |
| Whether the EU Monodot owner uses the mark | If unused for 5 years after registration (from Dec 2028), it becomes open to non-use revocation. Unsure (confidence low) whether it is used: no product found. |
| Saudi trademark for Mono Dot Company | Not checked; matters only if you sell in Saudi Arabia. |
| India trademark data in TMview may lag | Run step 1 before filing. |

## Sources

- EUIPO mark 018917996, via [WIPO Global Brand Database](https://branddb.wipo.int/) and [TMview](https://www.tmdn.org/tmview/)
- [IP India forms and official fees](https://www.ipindia.gov.in/pages/trade-marks/learn/forms-and-official-fees)
- [Nothing Technology trademarks (Justia)](https://trademark.justia.com/owners/nothing-technology-limited-4691563)
- [NDot typeface (Fonts In Use)](https://www.fontsinuse.com/typefaces/233367/ndot)
- [Nothing brand colours, unofficial (Made Good Designs)](https://madegooddesigns.com/nothing-brand-guidelines/)
- [Mono Dot Company](https://monodot.app)
- Whois lookups: [whois.com](https://www.whois.com/whois/monodot.com)
