# Anti-Footprint Rules (Two-Tier Editorial Check)

Adapted from `AgriciDaniel/claude-blog` (`ai-slop-detection.md`, `blog-writer.md`, and `Banned Claims And Phrases.md`) for natural human culinary writing.

---

## Tier 1: First-Order Lexical & Punctuation Bans

### 1A. Classic AI Cliché Phrases (Zero Tolerance in Prose)
- "In today's..." / "In the world of baking..." / "In the ever-evolving..."
- "It's important to note" / "It is worth noting" / "Importantly,"
- "Dive into" / "Deep dive" / "Delve into"
- "Game-changer" / "Revolutionize" / "Transformative" / "Seamlessly"
- "Cutting-edge" / "State-of-the-art" / "Robust" / "Leverage" (as a verb)
- "At its core" / "Tapestry" / "Multifaceted" / "Unlock the..."
- "Comprehensive guide" / "Ultimate guide" (in body copy)
- "Furthermore," / "Moreover," / "Additionally," (stacking formal essay transitions)
- "In conclusion" / "To summarize" / "To wrap up" / "What does this mean for you?"

### 1B. Site-Specific Stiff / Template Phrases to Retire
Replace stiff or copied boilerplate with fresh, ingredient-specific phrasing:
- *"Treat the result as an estimate for the stated..."*
- *"Do not assume it applies unchanged to..."*
- *"does not necessarily reproduce..."*
- *"Use that option only when..."*
- *"The chart above stays on the US Customary setting."*
- *"Follow your recipe's own gram equivalent when it provides one."* (when repeated identically across pages)

### 1C. Punctuation Tells
- **Em-dash cap (`—`):** Maximum `2` per `1,000` prose words. Use periods, commas, colons, or parentheses instead.
- **No hype exclamation spam:** Keep `!` rare and genuinely earned.

---

## Tier 2: Second-Order Structural & Rhythmic Tells

Even with zero banned words, writing still sounds robotic if its structure is uniform:

1. **Mechanical Question-Cadence H2s:** Avoid making every `<h2>` a question (`>= 75%` questions feels formulaic). Mix clear statements and how-to headings.
2. **Repeated `"Here"` Openers:** Avoid starting multiple paragraphs with *"Here's why..."* or *"Here are..."*.
3. **Metronomic 3-Clause Sentences:** Don't repeat `[clause], [clause], [clause].` back-to-back.
4. **False-Balance Framing:** Cut filler like *"While a kitchen scale is best, measuring cups are still popular..."* when a direct statement works better.
5. **Hedge Stacking:** Never stack `3+` hedge words (*may, might, often, typically, generally, usually, perhaps, somewhat, likely, approximately, roughly, necessarily*) inside a 20-word window.
6. **Symmetric List Bloat:** Don't force every bullet into `<li><strong>Bold Label:</strong> 14-word explanation.</li>`. Vary detail naturally.
7. **Flat Sentence / Paragraph Rhythm:** Mix short 5–9 word punchy sentences with 14–22 word explanations (`burstiness SD / mean >= 0.35`).
8. **Result-Restatement Filler:** Don't narrate a table row in prose unless explaining *why* it matters in a recipe.

---

## Honest Kitchen Humanization (Never Fabricate)

Make prose feel grounded and human using **real culinary mechanics**, not fake anecdotes:
- Explain *why* physical handling changes the scale reading (settling in a flour bag, air whipped into frosting sugar, sticky honey clinging to cup walls, melted vs. softened butter volume).
- Use concrete kitchen quantities cooks actually see on bags and recipes (`100g`, `250g`, `1 stick`, `1/2 cup`, `1 kg bag`).
- Keep explanations conversational, friendly, and immediately useful while standing at the counter.
