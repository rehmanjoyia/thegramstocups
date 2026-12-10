# Schema, CWV, E-E-A-T & AdSense Readiness Rules (2026)

Reference rules adapted from `AgriciDaniel/claude-seo` (`seo-schema.md`, `seo-technical.md`, `seo-content.md`) plus Google AdSense publisher requirements for `thegramstocups.com`.

---

## 1. Schema.org Structured Data Rules (2026)

### Deprecated / Retired Types — Never Recommend
- `HowTo` (rich results removed Sep 2023)
- `SpecialAnnouncement` (deprecated Jul 2025)
- `CourseInfo`, `EstimatedSalary`, `LearningVideo` (retired Jun 2025)

### `FAQPage` Guidance
- Google retired `FAQPage` SERP rich results across all sites (May 2026).
- Existing `FAQPage` blocks are `INFO` priority only (not Critical). Do not add new `FAQPage` blocks expecting SERP rich results.

### Recommended Types for This Site
- `WebSite`, `Organization`, `Person` (publisher/author attribution)
- `WebPage`, `AboutPage`, `ContactPage`, `BreadcrumbList`
- `WebApplication` (interactive calculator tools)
- `Article` (editorial guides with truthful `datePublished`, `dateModified`, `author`, `publisher`)

### Verified-Facts / `TO CONFIRM` Honesty Gate
- Only emit verified facts in live JSON-LD.
- Never invent ratings, `AggregateRating`, review counts, credentials, job titles, or placeholder dates.
- Always use `"@context": "https://schema.org"`, absolute `https://thegramstocups.com/...` URLs, and ISO 8601 dates.

---

## 2. Core Web Vitals Thresholds (2026)

- **LCP (Largest Contentful Paint):** Good `<= 2.5s` | Needs Improvement `2.5–4.0s` | Poor `> 4.0s`
- **INP (Interaction to Next Paint):** Good `<= 200ms` | Needs Improvement `200–500ms` | Poor `> 500ms` *(INP replaced FID; never reference FID)*
- **CLS (Cumulative Layout Shift):** Good `<= 0.1` | Needs Improvement `0.1–0.25` | Poor `> 0.25`

Protect CWV on a static Vite site by avoiding layout shifts in `#calculator-app`, reserving explicit `width`/`height` on all `<img>` and SVG illustrations, and keeping JS/CSS bundles lean.

---

## 3. E-E-A-T Internal Rubric Weights

*(Internal audit rubric — Google does not publish numeric E-E-A-T weights, though Trust is paramount.)*

| Factor | Weight | What Must Be Visible on `thegramstocups.com` |
| :--- | :---: | :--- |
| **Experience** | 20% | Practical kitchen measurement nuances (spoon-and-level vs. scoop, packing, sticky residue, rice-cooker *gō* cups). |
| **Expertise** | 25% | Accurate math matching `src/data/ingredients.ts` & `src/data/cupStandards.ts`; clear explanation of source discrepancies. |
| **Authoritativeness** | 25% | Deep topical coverage across ingredients, cup standards, and cooking measurement guides — not a 10-item thin demo. |
| **Trustworthiness** | 30% | Honest `about`, `contact`, `methodology`, accurate `privacy` & `terms`, transparent primary citations, zero fabricated claims. |

---

## 4. AdSense "Low Value Content" Readiness Gate

Every item below must pass before reapplying for AdSense:

1. **Substantial Non-Template Editorial Footprint:** Pages must not read like keyword-swapped converter clones; each URL needs unique culinary utility, GSC-aligned sub-topic answers, and helpful original visual aids (`<img>` / diagrams / structured comparisons).
2. **No Thin Indexed URLs:** Every URL in `public/sitemap.xml` must justify its existence as a standalone resource (including `/50-grams-to-cups/` and `/100-grams-to-cups/`).
3. **Accurate Privacy & Ad Disclosures (`privacy/index.html`):**
   - Must NOT claim AdSense is disabled if applying/running AdSense.
   - Must disclose Google third-party advertising cookies, personalized vs. non-personalized ads, and opt-out paths (`https://adssettings.google.com/` and `https://policies.google.com/technologies/ads`).
   - Must match actual font/hosting stack (self-hosted fonts — no false Google Fonts CDN claims).
   - Address EEA/UK/Switzerland consent readiness (Consent Mode / Google-certified CMP when ads serve).
4. **Technical Verification & Headers:**
   - `public/ads.txt` present at root with publisher ID `pub-9141297609007629`.
   - `public/robots.txt` allows Googlebot & Mediapartners-Google and links `sitemap.xml`.
   - `vercel.json` headers do not block AdSense's own site/Auto Ads preview iframe (`X-Frame-Options: DENY` flagged for review).
5. **Clean Build:** `npm run build` (`tsc && vite build`) passes with zero TypeScript or bundler errors.
