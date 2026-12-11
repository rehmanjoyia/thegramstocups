import { INGREDIENTS, type Ingredient, getIngredientById, searchIngredients } from '../data/ingredients.ts';
import { CUP_STANDARDS } from '../data/cupStandards.ts';
import {
  SAMPLE_RECIPE,
  type ParsedRecipeLine,
  type ParsedRecipeResult,
  formatRecipeResultCountLabel,
  getCupStandardById,
  parseRecipeText
} from '../utils/recipeParser.ts';

const CUP_TILE_ORDER = ['us_customary', 'us_legal', 'metric', 'rice_cooker'] as const;

const CUP_SHORT_META: Record<string, { title: string; volume: string }> = {
  us_customary: { title: 'US Customary', volume: '236.6 mL' },
  us_legal: { title: 'US Legal', volume: '240 mL' },
  metric: { title: 'Metric', volume: '250 mL' },
  rice_cooker: { title: 'Rice Cooker', volume: '180 mL' }
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class RecipeParserComponent {
  private container: HTMLElement;
  private rawText: string;
  private cupStandardId: string = 'us_customary';
  private overrides: Record<number, string> = {};
  private openComboLineIndex: number | null = null;
  private comboSearchQueries: Record<number, string> = {};
  private copyResetTimer: number | undefined;
  private outsideListenerBound = false;

  constructor(containerId: string, initialText: string = SAMPLE_RECIPE) {
    const el = document.getElementById(containerId);
    if (!el) throw new Error(`Container #${containerId} not found`);
    this.container = el;
    this.rawText = initialText;
    this.renderShell();
    this.updateResults();
    this.bindEvents();
  }

  private renderShell(): void {
    const cupTilesHtml = CUP_TILE_ORDER.map((id) => {
      const meta = CUP_SHORT_META[id];
      const active = id === this.cupStandardId;
      return `
        <button
          type="button"
          class="cup-compare-tile ${active ? 'active' : ''}"
          data-parser-cup="${id}"
          aria-pressed="${active ? 'true' : 'false'}"
        >
          <span class="cup-compare-name">${escapeHtml(meta.title)}</span>
          <span class="cup-compare-vol">${escapeHtml(meta.volume)}</span>
        </button>
      `;
    }).join('');

    this.container.innerHTML = `
      <div class="calculator-card parser-card">
        <div class="parser-cup-section">
          <div class="parser-section-label">Cup size standard</div>
          <div class="cup-compare-grid parser-cup-grid" role="group" aria-label="Select cup standard for recipe conversion">
            ${cupTilesHtml}
          </div>
        </div>

        <div class="parser-workspace">
          <div class="parser-pane">
            <div class="parser-pane-head">
              <label class="form-label" for="recipe-parser-input">Paste your recipe here</label>
              <div class="parser-pane-actions">
                <button type="button" class="parser-mini-btn" id="btn-parser-sample">Sample recipe</button>
                <button type="button" class="parser-mini-btn" id="btn-parser-clear">Clear</button>
              </div>
            </div>
            <textarea
              id="recipe-parser-input"
              class="parser-textarea"
              rows="8"
              placeholder="Paste lines like 250g flour, 1/2 cup butter, 2 tbsp olive oil..."
              spellcheck="false"
            >${escapeHtml(this.rawText)}</textarea>
          </div>

          <div class="parser-pane">
            <div class="parser-pane-head">
              <label class="form-label" for="recipe-parser-output">Converted recipe</label>
              <span class="parser-status-badge" id="parser-status-badge"></span>
            </div>
            <textarea
              id="recipe-parser-output"
              class="parser-textarea parser-output-textarea"
              rows="8"
              readonly
              aria-live="polite"
            ></textarea>
            <div class="parser-output-footer">
              <button type="button" class="btn-copy-embed parser-copy-btn" id="btn-copy-parsed-recipe">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span id="btn-copy-parsed-text">Copy converted recipe</span>
              </button>
              <span class="parser-privacy-note">Runs privately in your browser tab. Nothing is uploaded or stored.</span>
            </div>
          </div>
        </div>

        <div id="parser-unmatched-region"></div>
        <div id="parser-table-region"></div>
      </div>
    `;
  }

  private getFilteredIngredients(query: string): Ingredient[] {
    const trimmed = query.trim();
    return trimmed ? searchIngredients(trimmed) : INGREDIENTS;
  }

  private renderUnmatchedSection(unmatchedLines: ParsedRecipeLine[]): string {
    if (unmatchedLines.length === 0) return '';

    const rowsHtml = unmatchedLines
      .map((line) => {
        const idx = line.lineIndex;
        const isOpen = this.openComboLineIndex === idx;
        const searchQuery = this.comboSearchQueries[idx] ?? '';
        const filtered = this.getFilteredIngredients(searchQuery);
        const optionsHtml =
          filtered.length === 0
            ? '<li class="ing-combo-empty" role="presentation">No matching ingredients</li>'
            : filtered
                .map(
                  (ing) => `
                  <li
                    role="option"
                    class="ing-combo-option"
                    data-unmatched-line="${idx}"
                    data-pick-ingredient="${ing.id}"
                    aria-selected="false"
                  >
                    <div class="ing-opt-copy">
                      <span class="ing-opt-main">${escapeHtml(ing.name)}</span>
                      <span class="ing-opt-state">${escapeHtml(ing.state)}</span>
                    </div>
                    <span class="ing-opt-density">${ing.gramsPerReferenceCup}g/cup</span>
                  </li>
                `
                )
                .join('');

        return `
          <div class="parser-unmatched-row" data-unmatched-row="${idx}">
            <div class="parser-unmatched-raw">
              <span class="parser-unmatched-line-text">${escapeHtml(line.rawLine.trim())}</span>
              <span class="parser-unmatched-meta">Detected: ${escapeHtml(line.originalDisplay ?? '')}</span>
            </div>
            <div class="ing-combobox parser-unmatched-combo ${isOpen ? 'is-open' : ''}">
              <button
                type="button"
                class="ing-combo-trigger"
                data-combo-toggle="${idx}"
                role="combobox"
                aria-expanded="${isOpen ? 'true' : 'false'}"
                aria-haspopup="listbox"
                aria-controls="parser-combo-list-${idx}"
              >
                <span class="ing-combo-value parser-combo-placeholder">
                  <span class="ing-combo-name">Pick matching ingredient...</span>
                </span>
                <svg class="ing-combo-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>
              <div class="ing-combo-popover" ${isOpen ? '' : 'hidden'}>
                <div class="ing-combo-search-row">
                  <input
                    type="text"
                    class="form-input ing-combo-search-input"
                    data-combo-search="${idx}"
                    placeholder="Type ingredient (e.g. flour, cocoa, honey)..."
                    value="${escapeHtml(searchQuery)}"
                    aria-label="Filter ingredients for line ${idx + 1}"
                    autocomplete="off"
                  />
                </div>
                <ul class="ing-combo-listbox" id="parser-combo-list-${idx}" role="listbox">
                  ${optionsHtml}
                </ul>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="parser-unmatched-box" role="region" aria-label="Unmatched recipe ingredients">
        <div class="parser-subhead">Couldn't match: pick an ingredient (${unmatchedLines.length})</div>
        <p class="parser-unmatched-help">We kept these amounts below instead of dropping them. Pick the closest match to convert the line.</p>
        <div class="parser-unmatched-list">
          ${rowsHtml}
        </div>
      </div>
    `;
  }

  private renderResultsTable(result: ParsedRecipeResult): string {
    const matched = result.lines.filter((l) => l.status === 'matched' && l.ingredient);
    if (matched.length === 0) {
      return `
        <div class="parser-empty-state">
          No grams, cups, tablespoons, or teaspoons matched yet. Try clicking <strong>Sample recipe</strong> above or paste lines with amounts like <code>250g flour</code> or <code>1/2 cup butter</code>.
        </div>
      `;
    }

    const rowsHtml = matched
      .map((line) => {
        const ing = line.ingredient as Ingredient;
        const resetBtn = line.manualOverrideId
          ? ` <button type="button" class="parser-reset-override" data-reset-override="${line.lineIndex}" title="Clear manual pick">Reset</button>`
          : '';
        return `
          <tr>
            <th scope="row" style="text-align:left;">
              <span class="parser-tbl-ing">${escapeHtml(ing.name)}</span>
              <span class="parser-tbl-state">${escapeHtml(ing.state)}${resetBtn}</span>
            </th>
            <td>${escapeHtml(line.originalDisplay ?? '')}</td>
            <td><strong>${escapeHtml(line.convertedDisplay ?? '')}</strong></td>
            <td>${escapeHtml(line.sourceName ?? ing.primarySource.name)}</td>
          </tr>
        `;
      })
      .join('');

    return `
      <div class="parser-table-wrap">
        <div class="parser-subhead">Converted ingredients breakdown (${escapeHtml(CUP_STANDARDS[this.cupStandardId]?.shortName ?? 'US Customary')})</div>
        <div class="table-wrapper" style="margin: 0.75rem 0 0 0;">
          <table class="data-table">
            <caption style="text-align:left; font-size:0.85rem; color:var(--text-muted, #57534E); margin-bottom:0.5rem; caption-side:top;">
              Matched recipe lines converted using ${escapeHtml(result.cupStandard.name)} (${result.cupStandard.volumeMl} mL)
            </caption>
            <thead>
              <tr>
                <th scope="col" style="text-align:left;">Ingredient &amp; Prep</th>
                <th scope="col" style="text-align:left;">Original</th>
                <th scope="col" style="text-align:left;">Converted</th>
                <th scope="col" style="text-align:left;">Source</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  private updateResults(): void {
    const cupStandard = getCupStandardById(this.cupStandardId);
    const result = parseRecipeText(this.rawText, cupStandard, this.overrides);

    const outputArea = document.getElementById('recipe-parser-output') as HTMLTextAreaElement | null;
    if (outputArea) {
      outputArea.value = result.convertedText;
    }

    const badge = document.getElementById('parser-status-badge');
    if (badge) {
      badge.textContent = formatRecipeResultCountLabel(result.matchedCount, result.unmatchedCount);
    }

    const unmatchedLines = result.lines.filter((l) => l.status === 'unmatched');
    const unmatchedRegion = document.getElementById('parser-unmatched-region');
    if (unmatchedRegion) {
      unmatchedRegion.innerHTML = this.renderUnmatchedSection(unmatchedLines);
      if (this.openComboLineIndex !== null) {
        const searchEl = unmatchedRegion.querySelector<HTMLInputElement>(
          `[data-combo-search="${this.openComboLineIndex}"]`
        );
        if (searchEl) {
          searchEl.focus();
          const len = searchEl.value.length;
          searchEl.setSelectionRange(len, len);
        }
      }
    }

    const tableRegion = document.getElementById('parser-table-region');
    if (tableRegion) {
      tableRegion.innerHTML = this.renderResultsTable(result);
    }
  }

  private syncCupTileStates(): void {
    const tiles = this.container.querySelectorAll<HTMLButtonElement>('[data-parser-cup]');
    tiles.forEach((btn) => {
      const id = btn.getAttribute('data-parser-cup');
      const active = id === this.cupStandardId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  private bindEvents(): void {
    const inputArea = document.getElementById('recipe-parser-input') as HTMLTextAreaElement | null;
    const sampleBtn = document.getElementById('btn-parser-sample');
    const clearBtn = document.getElementById('btn-parser-clear');
    const copyBtn = document.getElementById('btn-copy-parsed-recipe');
    const copyTextEl = document.getElementById('btn-copy-parsed-text');

    inputArea?.addEventListener('input', () => {
      this.rawText = inputArea.value;
      this.overrides = {};
      this.openComboLineIndex = null;
      this.comboSearchQueries = {};
      this.updateResults();
    });

    sampleBtn?.addEventListener('click', () => {
      this.rawText = SAMPLE_RECIPE;
      this.overrides = {};
      this.openComboLineIndex = null;
      this.comboSearchQueries = {};
      if (inputArea) inputArea.value = SAMPLE_RECIPE;
      this.updateResults();
    });

    clearBtn?.addEventListener('click', () => {
      this.rawText = '';
      this.overrides = {};
      this.openComboLineIndex = null;
      this.comboSearchQueries = {};
      if (inputArea) {
        inputArea.value = '';
        inputArea.focus();
      }
      this.updateResults();
    });

    copyBtn?.addEventListener('click', async () => {
      const outputArea = document.getElementById('recipe-parser-output') as HTMLTextAreaElement | null;
      const text = outputArea?.value ?? '';
      if (!text.trim()) return;
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied && outputArea) {
        outputArea.select();
        copied = document.execCommand('copy');
      }
      if (copied) {
        if (copyTextEl) copyTextEl.textContent = 'Copied!';
        copyBtn.classList.add('is-copied');
        window.clearTimeout(this.copyResetTimer);
        this.copyResetTimer = window.setTimeout(() => {
          if (copyTextEl) copyTextEl.textContent = 'Copy converted recipe';
          copyBtn.classList.remove('is-copied');
        }, 2000);
      } else {
        outputArea?.select();
      }
    });

    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;

      const cupBtn = target.closest<HTMLButtonElement>('[data-parser-cup]');
      if (cupBtn) {
        const nextCup = cupBtn.getAttribute('data-parser-cup');
        if (nextCup && nextCup !== this.cupStandardId) {
          this.cupStandardId = nextCup;
          this.syncCupTileStates();
          this.updateResults();
        }
        return;
      }

      const toggleBtn = target.closest<HTMLButtonElement>('[data-combo-toggle]');
      if (toggleBtn) {
        const lineIdx = Number(toggleBtn.getAttribute('data-combo-toggle'));
        this.openComboLineIndex = this.openComboLineIndex === lineIdx ? null : lineIdx;
        this.updateResults();
        return;
      }

      const optionEl = target.closest<HTMLElement>('[data-pick-ingredient]');
      if (optionEl) {
        const lineIdx = Number(optionEl.getAttribute('data-unmatched-line'));
        const ingId = optionEl.getAttribute('data-pick-ingredient');
        if (ingId && getIngredientById(ingId)) {
          this.overrides[lineIdx] = ingId;
          this.openComboLineIndex = null;
          delete this.comboSearchQueries[lineIdx];
          this.updateResults();
        }
        return;
      }

      const resetBtn = target.closest<HTMLButtonElement>('[data-reset-override]');
      if (resetBtn) {
        const lineIdx = Number(resetBtn.getAttribute('data-reset-override'));
        delete this.overrides[lineIdx];
        this.updateResults();
      }
    });

    this.container.addEventListener('input', (e) => {
      const target = e.target as HTMLElement;
      if (target.matches('[data-combo-search]')) {
        const input = target as HTMLInputElement;
        const lineIdx = Number(input.getAttribute('data-combo-search'));
        this.comboSearchQueries[lineIdx] = input.value;
        const listbox = document.getElementById(`parser-combo-list-${lineIdx}`);
        if (listbox) {
          const filtered = this.getFilteredIngredients(input.value);
          listbox.innerHTML =
            filtered.length === 0
              ? '<li class="ing-combo-empty" role="presentation">No matching ingredients</li>'
              : filtered
                  .map(
                    (ing) => `
                    <li
                      role="option"
                      class="ing-combo-option"
                      data-unmatched-line="${lineIdx}"
                      data-pick-ingredient="${ing.id}"
                      aria-selected="false"
                    >
                      <div class="ing-opt-copy">
                        <span class="ing-opt-main">${escapeHtml(ing.name)}</span>
                        <span class="ing-opt-state">${escapeHtml(ing.state)}</span>
                      </div>
                      <span class="ing-opt-density">${ing.gramsPerReferenceCup}g/cup</span>
                    </li>
                  `
                  )
                  .join('');
        }
      }
    });

    if (!this.outsideListenerBound) {
      this.outsideListenerBound = true;
      document.addEventListener('click', (e) => {
        if (this.openComboLineIndex === null) return;
        const target = e.target as HTMLElement;
        if (!target.closest('.parser-unmatched-combo')) {
          this.openComboLineIndex = null;
          this.updateResults();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.openComboLineIndex !== null) {
          this.openComboLineIndex = null;
          this.updateResults();
        }
      });
    }
  }
}
