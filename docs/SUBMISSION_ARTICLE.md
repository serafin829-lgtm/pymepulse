# PymePulse: Turning Invisible Small-Business Website Defects into Revenue Recovery on AWS Amplify ($0/month)

**Category:** Commercial Potential (`#commercial-potential`)  
**Live App:** `[INSERT_LIVE_AMPLIFY_URL]`  
**Public GitHub Repository (MIT):** `[INSERT_PUBLIC_GITHUB_REPO_URL]`  
**Demo Video:** `[INSERT_PUBLIC_YOUTUBE_OR_VIMEO_URL]`

---

## 1. Overview: Why PymePulse Matters & The Problem It Solves

If you walk down any street in Madrid, Valencia, or any European town, you will find thriving local businesses—dental clinics, home renovation contractors, plumbers, restaurants, and family-run shops—whose websites quietly bleed customers every single day.

Working closely with local small businesses (PYMEs) through a web studio, we noticed the same painful pattern over and over again:
1. **Mobile friction kills high-intent leads:** Over 70% of local searches happen on a smartphone, yet most SMB websites display their phone number as plain unclickable text and lack a direct WhatsApp button.
2. **Invisible to Google Maps & AI search:** Almost none ship valid `LocalBusiness` JSON-LD structured data, causing them to lose local pack clicks to less skilled competitors.
3. **Silent legal exposure:** Under Spain's Law 34/2002 (**LSSI-CE**) and the **EU GDPR**, commercial websites must publish an *Aviso Legal*, *Política de Privacidad*, and cookie notice—omissions that carry real regulatory fines from the AEPD.
4. **Enterprise tools don't speak SMB language:** A plumber or clinic owner does not know what "missing canonical tag" or "62/100 Lighthouse score" means, and they will not pay €150/month for a complex SEO suite.

**PymePulse** solves this in 15 seconds. Enter any small business URL, select its vertical, and PymePulse runs a **live, server-side multi-signal HTTP & DOM inspection** across four pillars—**Speed & Security**, **Local SEO & Schema**, **Lead Conversion**, and **EU LSSI/GDPR Compliance**. It then translates every defect into **estimated monthly lost leads and € revenue leakage**, builds an interactive **30-day action plan**, compares the site side-by-side against a local competitor, and generates **domain-tailored copy-paste code patches**—all in English or Spanish.

---

## 2. How We Built It for AWS Amplify

PymePulse is engineered natively for the **new AWS Amplify (`amplifygen3`)** using **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Cheerio**:

- **AWS Amplify Gen 3:** The root `amplify.jsonc` sets the official Next.js adapter as the build command and enables the backend. The project is prepared for the `aws-amplify` skill from the AWS Agent Toolkit and deploys with `aws amplifygen3 deploy`.
- **Server-Side Live Inspector (`/api/audit` & `/api/compare`):** Runs directly in Amplify's Next.js SSR runtime with a strict **SSRF guard** (blocking private IPv4/IPv6 ranges and localhost) and a 9-second `AbortController` timeout. It measures real Time-to-First-Byte (TTFB), inspects TLS & HTTP security headers, parses JSON-LD scripts, checks mobile viewport and image `alt` accessibility, detects `tel:` and `wa.me` CTAs, and scans for EU GDPR/LSSI-CE legal disclosures.
- **Managed PostgreSQL 17 & Better Auth:** Two timestamped SQL migrations define `industry_benchmarks`, `site_audits`, and `action_progress`. Row-level security is enabled, and browser roles have no direct grants. Server routes use the official Amplify backend client SDK and sign requests with the app's IAM role. An HttpOnly cookie keeps each visitor's history separate.

---

## 3. Our Key "Aha" Moment During the Build

Our first prototype displayed a clean technical scorecard (0–100) and a list of passing/failing checks. When we critically evaluated it from the eyes of a local business owner, we realized a hard truth: **nobody wakes up wanting a better meta description—they wake up wanting more phone calls and booked jobs.**

That triggered our biggest architectural pivot:
1. **Translating defects into Euros:** We attached a conservative conversion-penalty weight to each defect and built an interactive **Revenue Leakage Simulator** calibrated to five real SMB verticals. Watching a clinic owner drag their monthly visitors slider and see *"€1,420/month lost because mobile visitors can't tap to call or WhatsApp"* turns an abstract audit into immediate action.
2. **Showing, not telling:** We added a **Live vs. Optimized Google SERP Preview** that renders the site's actual scraped `<title>` and `<meta description>` beside the patched version, paired with a **Live Projected Score** inside the 30-day checklist that climbs in real time as tasks are ticked off.
3. **Eliminating the implementation gap:** Instead of ending with advice ("add JSON-LD"), PymePulse generates the exact HTML, JSON-LD, zero-JS WhatsApp bar, and Next.js security headers customized to the scanned domain.

---

## 4. A Tip for the AWS Builder Community

When building a full-stack app with **AWS Amplify Gen 3**, follow the official [configuration reference](https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html) and use the [backend client SDK](https://docs.aws.amazon.com/amplify/latest/userguide/backend-server-code.html) for server code. Amplify injects `AMPLIFY_BACKEND_URL` and lets server routes authenticate with the environment's IAM role, so there is no database secret to manage. A dual-mode storage adapter (see `src/lib/storage.ts`) also lets contributors run the app locally with a JSON file.

Another useful tip: the official guides on [tables and migrations](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html) and [securing data](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html) explain that migration filenames need a 14-digit timestamp and that new tables have no default grants for browser roles. Put the table, its grants, and its row-level security settings in the same migration.

---

## 5. What We Learned & What We Would Do Differently

- **What we learned:** Deterministic HTTP/DOM inspection makes the audit explainable: every finding points to something observed in the page or its response headers. It also avoids the cost of sending every basic HTML check to a language model. If a website cannot be read, showing a clear error is better than presenting an invented result.
- **What we would do differently:** In the next iteration (and during Finalist Revisions if selected), we would add automated weekly scheduled re-audits via EventBridge + email alerts when a competitor overtakes your local score, plus a headless Core Web Vitals (LCP/CLS) lighthouse worker for deeper mobile rendering telemetry.

---

## 6. Cost of Running PymePulse

PymePulse is architected to run at **$0.00/month** on the **AWS Amplify Free Basic Plan**:

| AWS Service / Component | Usage Profile | Monthly Cost |
| --- | --- | --- |
| AWS Amplify Hosting & Next.js SSR | Free Basic Plan (preview + production environments) | **$0.00** |
| Managed PostgreSQL 17 Backend & Data API | Included in Amplify Free Basic Plan | **$0.00** |
| Managed Better Auth (EN/ES) | Included in Amplify Free Basic Plan | **$0.00** |
| Third-Party Paid APIs | None (Node HTTP(S) + Cheerio HTML engine) | **$0.00** |
| **Total Monthly Operating Cost** | | **$0.00 / month** |

These are expected costs within the Basic plan's allowances, not measured billing data. According to AWS, the Basic plan includes 1 million CDN requests and 100 GB of data transfer per month, and overage charges are not available on Basic. See [Amplify pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html).

---

*Tags: `#commercial-potential` `#AWSAmplifyCompetition`*
