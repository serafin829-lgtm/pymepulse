# PymePulse — SMB Website Revenue, Conversion & EU-Compliance Auditor

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![AWS Amplify](https://img.shields.io/badge/AWS%20Amplify-Gen%203%20Ready-10B981)](#one-command-deployment-on-aws-amplify)
[![Category](https://img.shields.io/badge/Category-%23commercial--potential-F59E0B)](#)

> **Stop losing local customers to invisible website defects.**  
> Built for the **AWS Amplify Your Ideas Competition** (`#commercial-potential`).

PymePulse is a full-stack web application built with **Next.js 15 (App Router)** and **AWS Amplify (Gen 3)** that performs live, server-side multi-signal audits of local small business (SMB / PYME) websites—translating invisible technical defects into **estimated monthly revenue leakage (€)**, a **30-day prioritized action plan with projected score uplift**, **side-by-side competitor diffs**, and **domain-tailored copy-paste code patches**.

---

## Why PymePulse?

Local small businesses (dental clinics, home renovation contractors, restaurants, neighborhood retail, and B2B micro-agencies) lose warm mobile leads every day because of silent friction:
- Missing one-tap `tel:` or **messaging app** CTAs on mobile
- Missing `LocalBusiness` JSON-LD structured data for search engines, online maps & AI search
- Slow server TTFB and missing HTTP security hardening headers
- Missing **EU GDPR & Spain LSSI-CE** legal disclosures (*Aviso Legal*, *Política de Privacidad*, *Cookies*) exposing SMBs to AEPD fines

Traditional enterprise SEO suites cost €100–€400/month and overwhelm business owners with jargon. **PymePulse runs at $0/month on AWS Amplify's Free Basic Plan**, delivers an instant executive diagnosis in **English or Spanish**, and outputs ready-to-paste HTML, JSON-LD, and Amplify security header fixes.

---

## Key Features

- **Live Multi-Signal HTTP & DOM Inspector (`/api/audit`):** Measures real server TTFB, TLS status, HTTP security headers, SEO tags, Open Graph, `LocalBusiness` JSON-LD schemas, mobile viewport, accessibility `alt` coverage, click-to-call (`tel:`), messaging app CTAs, lead forms, and EU GDPR/LSSI-CE legal links—protected by a strict SSRF guard blocking private/loopback IP ranges.
- **Interactive Revenue Leakage Simulator:** Translates technical defects into lost monthly leads and € revenue at risk, using illustrative defaults for 5 SMB verticals with interactive Monthly Visitors & Average Ticket sliders.
- **Live vs. Patched Search Snippet Preview:** Shows the actual scraped `<title>` and `<meta description>` side-by-side with the revised local snippet.
- **30-Day Action Plan + Live Projected Score:** Interactive Week 1–4 roadmap with checkboxes that dynamically animate your projected Commercial Health Score and recovered €/month.
- **Tailored Copy-Paste Code Patches:** Generates domain-specific JSON-LD, zero-JS sticky mobile Call/Messaging bar, Next.js security headers, and EU legal footer links.
- **Side-by-Side Competitor Diff (`/api/compare`):** Audit any SMB website against a local rival to uncover advantages and gaps.
- **One-Click Executive Export:** Download a structured Markdown report (`.md`) or print directly to PDF for client pitches.
- **Bilingual (EN / ES):** Instant toggle between English and Spanish.

---

## Architecture

![PymePulse AWS Amplify Architecture](./docs/architecture.svg)

| Layer | Technology | Monthly Cost (Free Basic Plan) |
| --- | --- | --- |
| Frontend & SSR API | Next.js 15 App Router + Tailwind CSS v4 + HTML Parser | $0.00 |
| Hosting & Edge CDN | AWS Amplify Gen 3 (`amplify.jsonc` + Next.js adapter) | $0.00 |
| Database & Auth | **Planned:** managed PostgreSQL 17 (`migrations/*.sql` + RLS) & managed authentication. Not connected on the live deployment, which uses the local JSON fallback | $0.00 |
| Local Dev Fallback | Local JSON persistence when `AMPLIFY_BACKEND_URL` is absent | $0.00 |

---

## Local Quickstart

Requires Node.js 24 or later.

```bash
git clone https://github.com/serafin829-lgtm/pymepulse.git
cd pymepulse
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Click any preset (`example.com`, `competitor.example` (built-in demo sample), `example.org`) or enter any public SMB URL to run a live audit immediately.

Verify types and production build:

```bash
npm run typecheck
npm run build
```

---

## One-Command Deployment on AWS Amplify

PymePulse uses the new **AWS Amplify (Gen 3)**. Install the latest AWS CLI v2, keep AWS Amplify on the free Basic plan, and run:

```bash
# 1. Sign in
aws login

# 2. Install the Amplify skill, then restart your coding agent
aws agent-toolkit add-skill --skill-name aws-amplify

# 3. From this repository, deploy to preview.
# The first deployment creates the app named in amplify.jsonc and its backend.
aws amplifygen3 deploy

# 4. Check migrations, then deploy to production
aws amplifygen3 migration list --env preview
aws amplifygen3 deploy --env production
```

The committed `amplify.jsonc` is ready to use; you do not need to initialize the project again. Some CLI setup commands rewrite this file, so review any changes with `git diff`.

Amplify builds the app with the [Next.js adapter](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html) into `.amplify` and applies the timestamped SQL files in `migrations/`. No manual environment variables or database keys are required: Amplify injects `AMPLIFY_BACKEND_URL`, and the server signs Data API requests with its IAM role. Browsers have no direct access to the audit tables. Each visitor's history is tied to an HttpOnly cookie. Without `AMPLIFY_BACKEND_URL`, the app stores audits in a local JSON file.

After deploying, run a live audit on the public URL and reload the page to confirm the history persists. The Basic plan pauses a backend after 7 days of inactivity. A paused backend can be resumed with `aws amplifygen3 backend resume`.

Official documentation:
- [Deploy with AI coding agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html)
- [Configuration reference](https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html)
- [Add server code to your app](https://docs.aws.amazon.com/amplify/latest/userguide/backend-server-code.html)
- [Tables and migrations](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html)
- [Pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)

---

## API Reference

- `GET /api/health` — Health check returning runtime and the configured storage adapter.
- `POST /api/audit` — Body: `{ "url": "https://example.com", "vertical": "home_services" }`. Runs live HTTP/DOM scan and persists result.
- `GET /api/audits` — Lists the current visitor's recent audit history (or `?id=<uuid>` for a specific full report).
- `POST /api/compare` — Body: `{ "primaryUrl": "...", "competitorUrl": "...", "vertical": "home_services" }`. Runs parallel live audits and returns pillar deltas & gap analysis.

---

## Amplify Agent Toolkit skill proof

The Amplify skill was installed with the official AWS Agent Toolkit command:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

The real terminal output, a rendered image of it, and the installed skill files are in [`docs/skill-proof/`](./docs/skill-proof/). The toolkit installed the skill into an AI coding agent config folder, and a copy is available in [docs/skill-proof/installed-skill/](./docs/skill-proof/installed-skill/).

---

## License

Licensed under the [MIT License](./LICENSE).
