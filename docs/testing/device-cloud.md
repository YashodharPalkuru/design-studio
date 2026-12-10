# Real-device clouds: free and low-cost options

Checked 2026-12-10 on each vendor's official pricing page (opened from India; all show USD).
₹ at **₹92.54 / US$** (RBI-reference close, 8 Dec 2026, [Deccan Herald](https://www.deccanherald.com/business/rupee-rises-18-paise-to-9254-against-us-dollar-4246494)), rounded. GST of 18% may be added on top for an Indian buyer: **unsure** how each vendor invoices (confidence: medium that it applies). Nothing was signed up for.

## Recommendation

Start at **₹0**: your own iPhone and Android phone for the manual pack, plus **TestMu AI's free plan** (5 real-device sessions a month) for a phone you do not own. Pay only if the manual pack becomes a weekly routine. Then the cheapest real-device manual plan is about **₹3,600/month** (annual) at any of the three.

Main disadvantages: free sessions are few and short-lived; clouds give real browsers but screen readers on cloud devices are limited (VoiceOver/TalkBack audio over a remote session is awkward). Screen-reader testing is best on a phone in your hand.

## Comparison

| Option | Free tier | Real iOS + Android browsers | Cheapest manual real-device plan | ₹/month (annual / monthly) | Automated real-device plan (1 parallel) |
|---|---|---|---|---|---|
| **Own phones** | ₹0 | Yes, with real VoiceOver/TalkBack | n/a | ₹0 | n/a |
| [TestMu AI (formerly LambdaTest)](https://www.testmuai.com/pricing/) | **Free forever:** 1 parallel, live desktop browsers, **5 real-device sessions/month**; 100 automation minutes (lifetime) | Yes | Real Device Plus Live: $39 / $49 | ≈ ₹3,609 / ₹4,534 | Real Device Plus Automation: $199 annual ≈ ₹18,415 |
| [BrowserStack](https://www.browserstack.com/pricing) | Free trial (length not checked). [Open-source program](https://www.browserstack.com/open-source): free, unlimited, 5 users, **public repos only** | Yes | Live, Desktop & Mobile (1 user): $39 / $49 | ≈ ₹3,609 / ₹4,534 | Automate Desktop & Mobile: $175 / $225 ≈ ₹16,195 / ₹20,822 |
| [Sauce Labs](https://saucelabs.com/pricing) | 28-day trial, 60 live + automated minutes, no card ([sign-up page](https://saucelabs.com/sign-up)) | Yes | Live Testing, virtual + real devices: $39 / $49 | ≈ ₹3,609 / ₹4,534 | Automated + Live, virtual + real (web & mobile): $209 / $259 ≈ ₹19,341 / ₹23,968 |

Assumptions: one user, one parallel session. Prices are list prices; volume discounts not considered. BrowserStack's open-source program does not fit while `design-studio` is private (confirmed private on 2026-12-10).

## What our CI costs instead

GitHub Actions on a private repo: GitHub Free includes **$12/month of compute** (≈ 2,000 Linux minutes at $0.006/min), [GitHub docs](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Usage is blocked, not billed, when it runs out unless a card is on file. macOS runners cost about 10× Linux, so this setup uses Linux only (WebKit on Linux stands in for Safari).
