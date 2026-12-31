# PymePulse: Turning Invisible Small-Business Website Defects into Revenue Recovery on AWS Amplify ($0/month)

**Category:** Commercial Potential (`#commercial-potential`)  
**Live app:** https://main.d2gd3oggr9vyv8.amplifyapp.com  
**Public GitHub repository (MIT):** https://github.com/serafin829-lgtm/pymepulse  
**Demo video:** https://youtu.be/BBhxcIRuWCM  
**Amplify skill proof:** https://github.com/serafin829-lgtm/pymepulse/tree/main/docs/skill-proof

---

## 1. Overview: why PymePulse matters and the problem it solves

Walk down a street in Madrid, Valencia, or almost any European town and you will pass dental clinics, renovation contractors, plumbers, restaurants, and family shops whose websites quietly lose customers every day.

The owner of a small renovation company is the user I designed for. She gets most of her enquiries from people searching on a phone, and she has neither the time nor the budget to read an SEO report. Her website can fail her in ways she cannot see:

1. **Mobile friction kills high-intent leads.** The phone number is plain text, so a visitor on a smartphone cannot tap to call, and there is no messaging app button.
2. **The business is hard to read for local search.** Without valid `LocalBusiness` JSON-LD structured data, opening hours, service area, and contact details are not machine-readable.
3. **Legal pages are missing.** Under Spain's Law 34/2002 (LSSI-CE) and the EU GDPR, a commercial website must publish a legal notice (*Aviso Legal*), a privacy policy, and cookie information. Missing pages are a regulatory risk, not just a design detail.
4. **Existing tools speak the wrong language.** Enterprise SEO suites are priced and written for marketers. A score of "62/100" or a "missing canonical tag" does not tell an owner what it costs her.

**PymePulse** answers in seconds. Enter a small-business URL, choose the vertical, and a live server-side inspection checks four pillars: **Speed & Security**, **Local SEO & Schema**, **Lead Conversion**, and **EU LSSI/GDPR Compliance**. It then translates the defects into **estimated lost leads and euros per month**, builds an interactive **30-day action plan**, compares the site with a local competitor, and generates **code patches tailored to that domain**, in English or Spanish.

The live demo uses `example.com` as a deliberately bare page. It scores **32/100**. With the default assumptions for home services (1,400 monthly visitors and an average ticket of €1,850), PymePulse estimates **€12,303/month** at risk. These euro figures are estimates from adjustable assumptions, not measured revenue. The owner can move both sliders to match her own traffic and ticket size.

---

## 2. How it is built on AWS Amplify

PymePulse is a **Next.js 15** application (App Router, TypeScript, Tailwind CSS v4, HTML Parser) deployed on the new **AWS Amplify (Gen 3)**.

![PymePulse architecture on AWS Amplify](https://raw.githubusercontent.com/serafin829-lgtm/pymepulse/main/docs/architecture.svg)

- **One configuration file.** `amplify.jsonc` sets the official Next.js adapter as the build command, declares the output directory `.amplify`, and configures the managed backend. Deployment is `aws amplifygen3 deploy` for preview and `aws amplifygen3 deploy --env production` for production.
- **Server-side inspection.** `/api/audit` and `/api/compare` run in Amplify's Next.js server runtime. They measure real time to first byte, read TLS and HTTP security headers, parse JSON-LD, check the mobile viewport and image `alt` coverage, detect `tel:` and messaging app links and lead forms, and look for legal notice, privacy, and cookie links.
- **SSRF protection.** Before any request, the server resolves the hostname and refuses private, loopback, link-local, and reserved address ranges, including the IPv4 benchmark range. Only ports 80 and 443 are allowed, redirects are re-checked, responses are capped at 2 MB, and a timeout stops slow sites.
- **Data model.** Three timestamped SQL migrations in `migrations/` define `industry_benchmarks`, `site_audits`, and `action_progress`, with row-level security enabled and no direct grants to browser roles. The server uses the Amplify backend client and signs requests with its IAM role, so there is no database password in the app. An HttpOnly, Secure, SameSite cookie separates each visitor's history.
- **Honest deployment note.** The public `/api/health` endpoint currently reports `storage: "local-json"` and `amplifyBackendConfigured: false`. The live demo therefore stores audit history with the built-in JSON fallback rather than the managed PostgreSQL backend. The schema, migrations, and server adapter for PostgreSQL are in the repository and are ready for the backend connection.

---

## 3. Proof that the Amplify skill was installed

The Amplify skill from the AWS Agent Toolkit was installed with AWS CLI v2 (aws-cli/2.44.11) using the official command:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

The command finished with exit code 0 and installed aws-amplify (v3) into an AI coding agent config folder. With the agent name replaced by a generic description, the output reads:

```text
Installed aws-amplify (v3) to [AI coding agent] — ~/<ai-agent-config>/skills.
```

The repository contains the real terminal capture (with the AI coding agent name redacted), a rendered image of it, and the skill files the toolkit downloaded, in [`docs/skill-proof/`](https://github.com/serafin829-lgtm/pymepulse/tree/main/docs/skill-proof). A copy of the installed skill is available in the [installed-skill folder](https://github.com/serafin829-lgtm/pymepulse/tree/main/docs/skill-proof/installed-skill). No AWS credentials were created or used for the installation.

The skill was installed at 12:45 (Madrid time), after the first publication of the app at 11:33, so the installation alone did not shape the first version. The work below was done **after** the installation, following the installed skill's own files in the repository.

**Which guidance was used**

- `SKILL.md`, "Gen 3 or Gen 2: Decide First": the project root contains `amplify.jsonc`, so the skill classifies it as **Gen 3** and says "Never mix the two CLIs". For that reason the improvement stays on Gen 3 (managed PostgreSQL, SQL migrations, row-level security) and does not add a Gen 2 `amplify/` backend.
- `SKILL.md`, Backend Rules 2 and 4: schema changes go in a **new** timestamped file in `migrations/`, an applied migration is never edited, and each table keeps row-level security and explicit grants.
- `references/backend-migrations-create.md`: file names use a 14-digit UTC timestamp, and each file runs in one transaction.
- `references/backend-postgres-best-practices.md`: index every foreign key column and every column used to filter rows.
- `SKILL.md`, Security Considerations: privileged access stays server-side.

**What changed because of it**

- New migration `migrations/20261231121515_action_progress_owner_scope.sql` (created 31 Dec 2026, 13:15 Madrid time). It adds an `owner_id` column to `action_progress`, indexes `(owner_id, audit_id)` and the foreign key `audit_id`, keeps row-level security enabled, revokes browser roles and grants access only to `service_role`. The two earlier migrations were not edited.
- New server route `/api/progress` (GET and PUT) saves and restores the ticked tasks of the 30-day plan for the visitor who owns that audit, identified by the existing HttpOnly cookie. Another visitor cannot read or change it.
- `src/lib/storage.ts` writes plan progress to the managed backend when `AMPLIFY_BACKEND_URL` is present. If the backend is absent or a backend call fails, it uses a local JSON fallback, and audit saves now fall back the same way instead of being dropped.

**Honest status.** The managed backend is still **not connected**: `/api/health` reports `storage: "local-json"` and `amplifyBackendConfigured: false`. This machine has no AWS credentials, and the skill's local backend stack needs Docker, which is not installed here, so the new migration has not been applied to a database. It was reviewed against the skill's migration rules. The feature that is live today is saved plan progress through the JSON fallback. Connecting the managed PostgreSQL backend and managed authentication remains planned.

![Terminal proof of the Amplify skill installation](https://raw.githubusercontent.com/serafin829-lgtm/pymepulse/main/docs/skill-proof/terminal-output-redacted.png)

---

## 4. The "aha" moment

The first prototype showed a technical score from 0 to 100 and a list of passing and failing checks. Looking at it as the renovation-company owner would, the problem was obvious: **nobody wakes up wanting a better meta description. They wake up wanting more phone calls and booked jobs.**

That changed the product in three ways:

1. **Defects became euros.** Each defect carries a conversion-penalty weight. The revenue simulator combines those weights with monthly visitors, average ticket, and a baseline conversion rate for the chosen vertical. The result is a monthly and annual estimate the owner can challenge by moving the sliders.
2. **The fix is shown, not described.** The search snippet preview puts the page's real `<title>` and meta description next to an optimized local version. In the 30-day plan, ticking a task updates the projected score and the recovered euros immediately. In the demo, completing three quick wins moves the projected score from 32 to 57.
3. **The implementation gap disappeared.** Instead of ending with "add JSON-LD", PymePulse generates the JSON-LD, a mobile call and messaging bar, security headers, and legal footer links, filled in for the scanned domain and ready to copy.

---

## 5. A tip for the AWS builder community

Use the official [configuration reference](https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html) and the [backend client guide](https://docs.aws.amazon.com/amplify/latest/userguide/backend-server-code.html) together. Amplify injects `AMPLIFY_BACKEND_URL`, and server routes authenticate with the environment's IAM role, so the application does not need a database secret.

Two practical details saved time:

- Check `/api/health` after every deploy. It reports whether the backend URL is present, which immediately shows whether the app is using the managed database or the local fallback.
- The guides on [tables and migrations](https://docs.aws.amazon.com/amplify/latest/userguide/backend-data.html) and [securing data](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html) explain that migration filenames need a 14-digit timestamp and that new tables have no default grants for browser roles. Keep the table definition, grants, and row-level security in the same migration.

For an audit tool that fetches user-supplied URLs, validate the resolved IP address, not only the hostname, and repeat the check on every redirect.

---

## 6. What I learned and what I would do differently

- **What I learned:** Deterministic HTTP and DOM inspection makes every finding explainable, because each one points to something observed in the page or its response headers. It also avoids paying to send basic HTML checks to a language model. When a website cannot be read, a clear error is better than an invented result.
- **What I would do differently:** I would connect the managed PostgreSQL backend before the public launch and confirm it through `/api/health`, instead of relying on the local fallback. Next, I would add scheduled weekly re-audits with an alert when a competitor's score moves ahead, and a rendered Core Web Vitals check for mobile performance.

---

## 7. Commercial potential

**Who pays.** Two buyers:

- **Local small businesses** in Spain and the EU that depend on phone calls and messages from local search.
- **Small web studios and freelance marketers** who audit client websites and need a report a client can understand.

**Market size.** Spain had **3,310,824 active companies on 1 January 2025** ([INE, DIRCE 2025](https://www.ine.es/dyngs/Prensa/DIRCE2025.htm)). The EU had **33.9 million small and medium-sized enterprises in 2024**, and 94.4% of EU enterprises were micro enterprises ([Eurostat, structural business statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Structural_business_statistics_overview)). These businesses are the audience for a plain-language audit.

**Proposed pricing** (not yet charged):

| Plan | Price | For whom | What it includes |
| --- | --- | --- | --- |
| Free audit | €0 | Any business | One live audit, revenue estimate, action plan, copy-paste fixes |
| Monitor | €19/month | A single business | Saved history, monthly re-audit, change alerts |
| Agency | €49/month | Studios and freelancers | Many client sites, competitor diffs, exportable client reports |

**Why it can work as a business.** The product runs on the Amplify Basic plan with no paid third-party APIs, so the cost of serving a free audit stays within the plan allowances. The paid plans sell continuity: tracking, comparison, and client-ready reports. The Spanish and English interface fits both the home market and the wider EU.

---

## 8. Cost of running PymePulse

| Component | Role | Monthly cost on the Basic plan |
| --- | --- | --- |
| AWS Amplify Hosting and Next.js server rendering | Public app and API routes | $0.00 within plan allowances |
| Amplify managed backend (PostgreSQL, auth) | Defined in `amplify.jsonc` and `migrations/`; not connected on the current live deployment | $0.00 within plan allowances when enabled |
| Third-party paid APIs | None. Inspection uses Node HTTP(S) and HTML Parser | $0.00 |
| **Total** | | **$0.00/month within plan allowances** |

These are expected costs within the Basic plan allowances, not measured billing data. AWS documents the Basic plan allowances and spend limits in [Amplify pricing](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html).

---

## 9. How this entry maps to the judging criteria

| Criterion (25%) | Where PymePulse addresses it |
| --- | --- |
| Technical innovation and originality | A live multi-signal audit that converts technical defects into an adjustable euro estimate, with an SSRF-guarded server fetcher and domain-specific code patches. |
| Craft and execution | Public Amplify URL, responsive English/Spanish UI, explicit error for blocked or unreadable sites, typed codebase, MIT license, README with local and deploy steps. |
| Usefulness and impact | A named user, the small-business owner, gets the problem in money, a weekly plan, and the code to fix it. |
| Creativity and storytelling | The demo video opens with the competition mention and the problem, shows the live app, and the article describes the pivot from technical scores to revenue. |

---

*Tags: `#commercial-potential` `#AWSAmplifyCompetition`*
