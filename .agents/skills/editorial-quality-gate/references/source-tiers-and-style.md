# Culinary Source Tiers & Advisory Style Diagnostics

Adapted from `AgriciDaniel/claude-blog` (`blog-reviewer.md` and `ai-slop-detection.md`) for culinary measurement content on `thegramstocups.com`.

---

## 1. Culinary Source Tier Hierarchy

When auditing or writing ingredient weights, densities, or measuring guidance, verify citations against these tiers:

- **Tier 1 (Primary Scientific / Government):**
  - USDA FoodData Central / USDA Home and Garden Bulletin 72 (*Nutritive Value of Foods*)
  - NIST / FDA / Metrication & national weights-and-measures standards
  - Peer-reviewed food science references
- **Tier 2 (Authoritative Culinary Test Kitchens):**
  - King Arthur Baking Company (*Official Ingredient Weight Chart* and measuring guides)
  - Land O'Lakes Test Kitchen
  - America's Test Kitchen / Cook's Illustrated, Serious Eats
- **Tier 3 (Established Brand / Editorial Kitchens — Cite Explicitly with Scope):**
  - Betty Crocker, BBC Good Food, major flour/dairy manufacturer charts
- **Tier 4–5 (REJECT — Never Cite or Copy):**
  - Anonymous unit-converter clones, programmatic recipe scrapers, AI content mills, unverified blog roundups.

> **Transparency Rule:** When Tier 1 and Tier 2 sources disagree (e.g., 226g vs. 227g butter, or 89g generic vs. 113g branded rolled oats), keep the centralized value in `src/data/ingredients.ts` and explain the discrepancy openly.

---

## 2. Advisory Anti-Slop & Anti-Template Diagnostics

*(These observations are **advisory** — use them to eliminate robotic repetition and template patterns. Never claim an "AI-detector score".)*

### Cliché Phrases to Cut Immediately
- "In today's fast-paced..." / "In the world of baking..."
- "It's important to note" / "Crucially" / "Notably"
- "Dive into" / "Deep dive"
- "Game-changer" / "Revolutionize" / "Seamlessly" / "At its core"
- "Comprehensive guide" / "Ultimate guide" (in body prose)
- "In conclusion" / "To wrap up" / "What does this mean for you?"

### Structural Anti-Template Checks
1. **Mechanical Question-Cadence H2s:** Avoid repeating the exact same 6–7 question headings across sibling ingredient pages (`How to convert X...`, `What if my measuring cup is metric?`). Vary section angles to match what genuinely matters for *that* ingredient (e.g., stick equivalents for butter, cooked vs. uncooked expansion for rice, viscosity/scraping for honey).
2. **Stock Disclaimer Copying:** Never paste identical 2-sentence disclaimers ("Follow your recipe's own gram equivalent...") verbatim onto every page.
3. **Hedge Stacking:** Flag more than 2 hedge words (*may, might, often, typically, generally, usually, approximately, tends to*) inside a 20-word span. State exact conditions instead.
4. **Result-Restatement Filler:** Never write a paragraph that just spells out the number already visible in the calculator or table above it.
5. **Paragraph & Sentence Flatness:** Mix concise 1-sentence direct answers, specific numeric examples, numbered action steps, and comparison tables so pages scan cleanly on mobile while cooking.
