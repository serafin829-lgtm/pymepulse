# PymePulse

**Category:** #commercial-potential

PymePulse is a live website auditor for local small businesses, built and deployed on AWS Amplify (Gen 3) for the AWS Amplify Your Ideas competition.

A clinic, a renovation company, or a family shop can lose customers because of defects the owner never sees: a phone number that cannot be tapped on mobile, no messaging app button, missing LocalBusiness structured data, or missing legal pages required by Spain's LSSI-CE and the EU GDPR.

Enter a URL and PymePulse inspects the live site on the server, scores four pillars (speed and security, local SEO, lead conversion, and EU compliance), and translates the defects into estimated lost leads and euros per month. The owner can adjust monthly visitors and average ticket. The app then provides:

- a 30-day action plan whose projected score and recovered revenue update as tasks are completed
- a search snippet preview comparing the current result with an optimized version
- copy-paste code patches tailored to the scanned domain
- a side-by-side competitor comparison
- English and Spanish, plus Markdown and PDF export

**Live app:** https://main.d2gd3oggr9vyv8.amplifyapp.com  
**Code (MIT):** https://github.com/serafin829-lgtm/pymepulse  
**Demo video:** https://youtu.be/BBhxcIRuWCM  
**Article:** https://builder.aws.com/content/3OEmJvBZaUYac38hGst9N50b7cP/pymepulse-turning-invisible-small-business-website-defects-into-revenue-recovery-on-aws-amplify-dollar0month  
**Amplify skill proof:** https://github.com/serafin829-lgtm/pymepulse/tree/main/docs/skill-proof

## AWS Amplify

- Next.js 15 built with the official Amplify Next.js adapter, configured in `amplify.jsonc`.
- Deployed with `aws amplifygen3 deploy` on the free Basic plan.
- SQL migrations for the managed PostgreSQL backend are in `migrations/`. The current public health check reports the local JSON fallback, because the backend URL is not configured on the live deployment. Connecting the managed database and managed authentication is planned.
- The Amplify skill was installed with `aws agent-toolkit add-skill --skill-name aws-amplify` (aws-amplify v3). The terminal output is in the repository.

## Commercial potential

Proposed pricing: free audit, €19/month monitoring for one business, and €49/month for agencies managing several client sites. Spain had 3.31 million active companies at the start of 2025 (INE DIRCE). The EU had 33.9 million SMEs in 2024 (Eurostat).

**Running cost:** $0/month within the Amplify Basic plan allowances. No paid third-party APIs.
