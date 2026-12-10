---
name: culinary-writer
description: >-
  Writes and rewrites conversational, plain-English kitchen copy for
  thegramstocups.com while eliminating AI writing footprints, stiff legal
  boilerplate, and cross-page template repetition. Use whenever drafting or
  editing HTML prose, ingredient pages, trust pages, or culinary guides.
---

# Culinary Writer (Conversational & Anti-Footprint)

Workflow adapted from `AgriciDaniel/claude-blog` (`blog-brand`, `blog-writer`, and `ai-slop-detection.md`), calibrated for everyday home cooks on `thegramstocups.com`.

## Mandatory 5-Step Drafting & Rewriting Workflow

1. **Load Ground Truth First**
   - Read [VOICE.md](../../../VOICE.md) and [AGENTS.md](../../../AGENTS.md).
   - Check exact conversion values and sources in `src/data/ingredients.ts` and `src/data/cupStandards.ts`.
   - Check `docs/ADSENSE_ROADMAP.md` for GSC queries and user sub-intents to address naturally on the page.
   - **Never invent** ingredient weights, fake first-hand tests, or unsourced stats.

2. **Design an Ingredient-Specific / Intent-Specific Outline**
   - Pick headings around what actually confuses a cook on *this* page (e.g., wrapper stick marks for butter; 180 mL rice-cooker cups & cooked expansion for rice; scraping sticky residue for honey).
   - Mix declarative H2s, action H2s, and only occasional genuine question H2s (`< 75%` questions).

3. **Draft in Simple Conversational Kitchen English**
   - Target **Flesch-Kincaid Grade 6.0–8.5** for general audiences (keep sentences natural, active, and concrete).
   - Use natural contractions (*don't, won't, it's, you'll, doesn't, isn't*).
   - Give the direct answer first, then explain *why* in 1–3 short sentences.
   - Never restate numbers verbatim from a table without adding practical kitchen meaning.

4. **Run the Two-Tier Anti-Footprint Self-Edit & Scanner**
   - Review [Anti-Footprint Rules](./references/anti-footprint-rules.md) to eliminate banned AI phrases, em-dash overuse, hedge stacking, false-balance framing, and repetitive list symmetry.
   - Run the deterministic voice checker on the file:
     ```bash
     node .agents/skills/culinary-writer/scripts/check_voice.mjs <path/to/index.html>
     ```
   - Fix any flagged AI-footprint hits, readability spikes, zero-contraction flags, or excessive question-H2 ratios.

5. **Pass the Independent Critic Gate**
   - Hand off to `editorial-quality-gate` (`>= 90/100` and zero P0 blockers) before marking the page done.
