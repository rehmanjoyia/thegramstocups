# AGENTS.md — The Grams to Cups (`thegramstocups.com`)

> Permanent project context, architectural rules, and AdSense quality bar for all AI agents and new conversations.
> Read this file and `docs/ADSENSE_ROADMAP.md` before proposing or making any change.

---

## 1. Project Identity & Production Stack

- **Site:** **The Grams to Cups** (`https://thegramstocups.com/`) — specialist culinary mass-to-volume conversion tool and baking measurement authority.
- **Monetization Goal:** Google AdSense approval (currently recovering from two "Low Value Content" rejections) while keeping utility, speed, and editorial integrity first.
- **Tech Stack:** Multi-page static HTML + TypeScript + Vite (`vite@5.1.4`, `typescript@5.3.3`) deployed on **Vercel** (`vercel.json` enforces `cleanUrls: true` and `trailingSlash: true`).
- **Serverless API:** `api/contact.js` (Nodemailer SMTP to `support@thegramstocups.com`, hardened with origin checks, bounded rate limiting, and honeypot protection).
- **Fonts:** Self-hosted variable fonts via `@fontsource-variable/fraunces`, `@fontsource-variable/playfair-display`, and `@fontsource-variable/plus-jakarta-sans`. Google Fonts CDN was removed in commit `5174330`.
- **Analytics & AdSense Files:** GA4 (`G-HVJWGWDZM9`), `public/ads.txt` (`pub-9141297609007629`), `public/robots.txt`, `public/sitemap.xml`.
- **Build & Preview Commands:**
  - `npm run dev` — local Vite dev server
  - `npm run build` — runs `tsc && vite build` (required verification after code/HTML/config changes)
  - `npm run preview` — preview production bundle locally
- **New Page Registration Rule:** Every new HTML page MUST be registered in `vite.config.ts` (`build.rollupOptions.input`) AND added to `public/sitemap.xml` (if canonical and indexable).

---

## 2. Authoritative Source-of-Truth Files

| File | Purpose | Agent Rule |
| :--- | :--- | :--- |
| `AGENTS.md` | Permanent rules, stack, and agent protocol | Auto-loaded across chats; update only when strategic rules change. |
| `docs/ADSENSE_ROADMAP.md` | Living progress ledger, GSC baseline, and step checklist | **Read at the start of every chat** and update as each step completes. |
| `VOICE.md` | Conversational tone, Grade 6–8 readability, and anti-AI-footprint rules | **Read before writing or rewriting any copy** across pages and guides. |
| `PROJECT_CONTEXT.txt` | Historical pre-launch rules archive (1,040 lines) | Reference archive; live production facts in `AGENTS.md` override pre-launch placeholders. |
| `src/data/ingredients.ts` | Single authoritative dataset of ingredient weights, sources, aliases, and notes | **Never** duplicate or hardcode conflicting conversion constants in pages or components. |
| `src/data/cupStandards.ts` | Authoritative cup standards (`us_customary`: 236.588 mL default, `us_legal`: 240.0 mL, `metric`: 250.0 mL) | Planned expansion includes `180 mL` Rice Cooker cup. Never silently mix cup definitions. |
| `src/utils/converter.ts` & `src/components/calculator.ts` | Conversion math engine and interactive calculator UI | Keep rounding, fraction generation, and rendering centralized here. |

---

## 3. Permanent Non-Negotiable Rules

### Product & Conversion Integrity
1. **Calculator Accuracy Before SEO:** Never invent ingredient weights, copy competitor numbers blindly, or alter conversion constants for SEO convenience. Cite primary authoritative sources (King Arthur Baking, Land O'Lakes, USDA FoodData Central / Home & Garden Bulletin 72) and explain source discrepancies openly.
2. **Rounding & Presentation Policy:** Display up to 2 decimal places with unnecessary trailing zeros removed; pair decimal cups with practical kitchen fractions (cups/tbsp/tsp); explicitly state the active cup standard and ingredient preparation state (e.g., spooned & leveled, packed, unsifted, raw vs. cooked).
3. **Calculator-First UX:** Keep the interactive converter immediately accessible near the top of tool pages—users must never scroll through an SEO essay before using the tool.

### SEO Architecture & Anti-Low-Value Guardrails
4. **One Page Per Distinct Intent:** `/` owns broad "grams to cups" and synonym variants. Never create synonym doorway pages (`/convert-grams-to-cups/`, `/g-to-cups/`) or mass-generate programmatic amount URLs (`/1-grams-to-cups/` ... `/1000-grams-to-cups/`).
5. **Material Uniqueness & Anti-Template Rule:** Every page must provide genuine standalone culinary utility, unique depth, and helpful original visual aids—never keyword-swapped template prose, identical FAQ blocks across pages, paragraphs that merely restate calculator output, or generic AI filler.
6. **Crawlability & Clean Indexing:** Expose meaningful static/pre-rendered content and internal links in HTML without requiring JS interaction; maintain valid self-referencing canonicals (`https://thegramstocups.com/.../`); never index parameterized calculator states.
7. **Honest Structured Data:** Only mark up visible, truthful content (`WebSite`, `Organization`, `Person`, `BreadcrumbList`, `WebApplication`, `Article`). Never fabricate reviews, ratings, or fake credentials.

### Performance, Accessibility & Trust
8. **Mobile-First UX, Speed & Accessibility:** Protect LCP, INP, and CLS; maintain semantic HTML (`<main>`, `<nav>`, `<fieldset>`, table `<caption>`, explicit `<label>`s), keyboard operability, and zero layout shift. Do not add heavy frameworks or unnecessary dependencies.
9. **AdSense Secondary to Utility:** Ads and compliance disclosures must never obstruct calculator controls, masquerade as results/UI, or cause CLS. Keep legal/trust pages (`/about/`, `/contact/`, `/privacy/`, `/terms/`, `/methodology/`) factually accurate to the actual tech stack and ad configuration.
10. **No Silent Strategic Changes:** Never alter URL architecture, delete or `noindex` indexed pages, change conversion methodology, or skip/reorder roadmap steps without explicit owner approval.

---

## 4. Working Protocol for All AI Agents

1. **Strict One-Step-at-a-Time Execution:** Follow `docs/ADSENSE_ROADMAP.md` strictly in sequence. Execute **only** the single numbered step approved by the owner—never batch multiple steps or run rushed bulk rewrites.
2. **GSC Data Hygiene Rule:** Local Search Console exports in `gsc-data/` contain anomalous post-Nov-21 traffic. **Always ignore all data after `2026-11-21`** when analyzing those exports. Never commit or expose `gsc-data/` under `public/`.
3. **Quality Gate Requirement:** Every page upgrade or new editorial guide must follow `VOICE.md` + `culinary-writer` (passing `check_voice.mjs`), and clear both `editorial-quality-gate` (independent critic gate) and `site-seo-adsense-audit` before being marked done.
4. **Build Verification Rule:** Run `npm run build` (`tsc && vite build`) after any code, HTML, asset, or config change and inspect the result before reporting completion.
