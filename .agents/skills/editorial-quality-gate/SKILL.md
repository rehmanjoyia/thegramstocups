---
name: editorial-quality-gate
description: >-
  Independent strict 100-point editorial critic gate for upgraded pages,
  ingredient guides, and new culinary articles on thegramstocups.com. Use
  before marking any page rewrite or new editorial guide complete.
---

# Editorial Quality Gate (Independent Critic)

Adapted from `AgriciDaniel/claude-blog`'s research-first workflow and "Reviewer that can say NO" delivery gate. Every upgraded page or new editorial guide on `thegramstocups.com` **must pass this gate before being marked complete**.

## How to Run the Gate

1. Adopt a strict, skeptical **Independent Critic** mindset (or delegate the review to a read-only `research` subagent with the file path and this rubric).
2. Read the target HTML page alongside `VOICE.md`, `src/data/ingredients.ts`, `src/data/cupStandards.ts`, and [Source Tiers & Anti-Slop Diagnostics](./references/source-tiers-and-style.md).
3. Run the deterministic voice & anti-footprint checker first:
   ```bash
   node .agents/skills/culinary-writer/scripts/check_voice.mjs <path/to/index.html>
   ```
   Verify conversational tone, Grade 6–8 accessibility (outside `/privacy/` and `/terms/`), natural contractions, and zero banned AI/template phrases.
4. Score all 5 categories honestly out of 100. Never inflate scores.
5. Check all **P0 Hard-Fail Blockers**.
6. Emit the structured verdict (`BLOCKING: false` only if **Overall >= 90/100** AND **zero P0 blockers**). If `BLOCKING: true`, fix every listed Critical/High issue and re-score before shipping.

---

## 100-Point Scoring Rubric

### 1. Culinary Depth & Original Value (30 pts)
- **Task completeness & GSC sub-intent coverage (8):** Answers the core query plus adjacent kitchen questions (e.g., Cups ↔ Grams, US vs. Metric, preparation states).
- **Practical kitchen accuracy & variability guidance (7):** Explains why weights shift (packing, sifting, raw vs. cooked, moisture) with actionable measuring advice.
- **Original value-add (7):** Provides real utility beyond restating a single table (comparison breakdowns, troubleshooting, visual diagrams, or non-trivial baking context).
- **Readability & natural pacing (5):** Clear, human-written prose suited to home cooks; no robotic filler.
- **Scannable hierarchy (3):** Tables, ordered steps, callouts, and concise paragraphs.

### 2. SEO & Search-Intent Fit (25 pts)
- **Heading hierarchy & descriptive H2s (5):** One `<h1>`, no level skips, unique descriptive `<h2>`s (not mechanical template clones).
- **Distinctive `<title>` (5):** Clear, CTR-worthy, intent-matched, `<= 65` chars.
- **Non-templated `<meta description>` (4):** Accurate page-specific summary; does not merely echo `<title>` or end with a stock CTA.
- **Natural semantic coverage (5):** Integrates relevant GSC terms naturally without keyword stuffing.
- **Contextual internal linking (4):** 3–10 descriptive internal links to related converters, guides, and methodology.
- **Canonical & URL hygiene (2):** Exact self-referencing `https://thegramstocups.com/.../` canonical.

### 3. E-E-A-T & Source Accuracy (15 pts)
- **Dataset math parity (5):** 100% consistent with `src/data/ingredients.ts` and `src/data/cupStandards.ts` (zero invented constants).
- **Tier 1–3 inline citations (4):** Attributes King Arthur Baking, Land O'Lakes, USDA FoodData Central / HG72, etc. cleanly.
- **Transparent assumptions (3):** Explicitly states cup standard (mL), prep state, and rounding policy.
- **Editorial accountability (3):** Author/publisher attribution and visible `dateModified` / review context where appropriate.

### 4. Technical, Visual & UX Quality (15 pts)
- **Valid JSON-LD schema (4):** Valid syntax, non-deprecated types, verified facts only.
- **Original visual aid / high-utility table (5):** Meaningful original SVG/diagram or well-structured comparison visual inside `<main>`.
- **Semantic HTML & accessibility (3):** Table `<caption>`, `scope="col"`, explicit labels, `alt` text on visuals.
- **Performance & zero-CLS discipline (3):** Lightweight static HTML, explicit image/SVG dimensions, no render-blocking bloat.

### 5. AI Citation & Answer Readiness (15 pts)
- **Answer-first direct lead (4):** Clear immediate answer right under `<h1>`.
- **Self-contained extractable facts (4):** Tables and summary blocks make sense standalone.
- **Entity & standard clarity (4):** Unambiguous ingredient name, prep state, and cup standard in headings/tables.
- **Static crawlability (3):** Full content and fallback values present in static HTML without JS.

---

## Hard-Fail P0 Blockers (Automatic `BLOCKING: true`)

- **`P0-1` Math/Source Violation:** Any number contradicts `src/data/ingredients.ts` / `src/data/cupStandards.ts`, or uses an unsourced/Tier 4–5 constant.
- **`P0-2` Template Clone Prose:** Reads like keyword-swapped boilerplate copied from a sibling page.
- **`P0-3` Fabricated Evidence:** Invented first-hand kitchen experiments, fake stats, or fake reviews/credentials.
- **`P0-4` Technical Breakage:** Invalid HTML/JSON-LD, broken internal links, missing/wrong canonical, or failed `npm run build`.
- **`P0-5` `AGENTS.md` Architecture Violation:** Introduces a synonym doorway page or programmatic amount spam.

---

## Required Verdict Block

```markdown
### Editorial Quality Gate: [Page Path]
**Overall Score:** [N]/100
- Culinary Depth & Original Value: [N]/30
- SEO & Search-Intent Fit: [N]/25
- E-E-A-T & Source Accuracy: [N]/15
- Technical, Visual & UX Quality: [N]/15
- AI Citation & Answer Readiness: [N]/15

**Advisory Style Diagnostics:** [filler phrases, hedge stacking, or mechanical cadence notes]
**P0 Blockers:** [none | list exact P0 codes]
**Issues to Fix:** [prioritized list with exact locations]

BLOCKING: [true|false] ([reason])
```
