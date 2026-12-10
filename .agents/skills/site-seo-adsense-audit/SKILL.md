---
name: site-seo-adsense-audit
description: >-
  Runs a full technical SEO, structured data, E-E-A-T, cross-page consistency,
  and Google AdSense Low-Value-Content readiness audit on thegramstocups.com.
  Use when auditing the site, verifying changes after page or tool updates, or
  evaluating readiness before AdSense submission.
---

# Site SEO & AdSense Readiness Audit

Systematic, deterministic audit workflow for **The Grams to Cups** (`thegramstocups.com`), adapted from `AgriciDaniel/claude-seo` and specialized for AdSense Low-Value-Content recovery on a static Vite multi-page site.

## Workflow

1. **Run the Deterministic Site Scanner**
   Execute from the repository root:
   ```bash
   node .agents/skills/site-seo-adsense-audit/scripts/audit_site.mjs
   ```
   Pass `--json` when machine-readable output is needed.

2. **Verify Entrypoint & Sitemap Parity**
   Confirm every indexable `*/index.html` page on disk is registered in `vite.config.ts` (`build.rollupOptions.input`) AND listed in `public/sitemap.xml`, with no stale or broken entries.

3. **Evaluate Content Depth, Editorial Visuals & Template Overlap**
   - Inspect per-page `<main>` word counts, `<h2>` count, table count, and editorial visual count (`<img>` / `<figure>` / substantial diagram `<svg>`).
   - Inspect **Templated Metadata** flags (descriptions echoing titles or shared closing CTAs across pages).
   - Inspect **Cross-Page 5-gram Jaccard Similarity** pairs (`>= 0.15` signals high boilerplate/template overlap that triggers AdSense "Low Value Content").

4. **Check Cross-Page Fact & Dataset Consistency**
   Verify that:
   - Displayed conversion constants across HTML pages match `src/data/ingredients.ts` and `src/data/cupStandards.ts`.
   - `privacy/index.html`, `about/index.html`, `methodology/index.html`, and `contact/index.html` accurately reflect the live tech stack (self-hosted `@fontsource-variable` fonts, Hostinger/Vercel SMTP contact endpoint, GA4, and actual AdSense disclosure state).

5. **Validate 2026 Schema, CWV & AdSense Technical Prerequisites**
   Read [Schema & AdSense Rules](./references/schema-and-adsense-rules.md) and check:
   - No deprecated Schema.org types (`HowTo`, `SpecialAnnouncement`, etc.).
   - Honest JSON-LD only (no unverified claims, fake ratings, or invisible markup).
   - Core Web Vitals protections (LCP, INP, CLS — never reference retired FID).
   - `public/ads.txt`, `public/robots.txt`, `vercel.json` headers (`X-Frame-Options` compatibility with AdSense preview), and clean `npm run build` (`tsc && vite build`).

## Output Format

Report findings clearly using:
- **Weighted Site Health Score (0–100):**
  - Technical & Indexability (25%)
  - Content Uniqueness & Editorial Depth (30%)
  - E-E-A-T & Legal/AdSense Compliance (25%)
  - Schema, CWV & Visual UX (20%)
- **Prioritized Issues:** Grouped by `CRITICAL` → `HIGH` → `MEDIUM` → `INFO` with exact file paths.
- **AdSense Readiness Verdict:** `READY` or `NOT READY` (with exact blocking items remaining).
