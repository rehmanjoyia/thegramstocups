import {
  INGREDIENTS,
  INGREDIENT_CATEGORY_LABELS,
  type Ingredient,
  type IngredientCategory,
  getIngredientById,
  searchIngredients
} from '../data/ingredients.ts';
import { CUP_STANDARDS, DEFAULT_CUP_STANDARD } from '../data/cupStandards.ts';
import {
  type RecipeBatchItem,
  compareAcrossCupStandards,
  convertCupsToGrams,
  convertGramsToCups,
  formatCupDecimal,
  formatGramDecimal,
  scaleRecipeItem
} from '../utils/converter.ts';

export interface CalculatorState {
  direction: 'gramsToCups' | 'cupsToGrams';
  value: number | null;
  displayValue?: string;
  selectedFraction?: string | null;
  ingredientId: string;
  cupStandardId: string;
  showAlternate: boolean;
  searchQuery: string;
}

const CORE_STAPLE_IDS = new Set([
  'flour',
  'sugar',
  'butter',
  'brown-sugar',
  'powdered-sugar',
  'oats',
  'rice',
  'honey',
  'oil',
  'milk'
]);

const CATEGORY_ORDER: IngredientCategory[] = [
  'flour',
  'sugar',
  'sweetener',
  'butter',
  'oil',
  'dairy',
  'liquid',
  'grain',
  'baking',
  'nuts',
  'produce'
];

const SHORT_CUP_LABELS: Record<string, { title: string; volume: string }> = {
  us_customary: { title: 'US Customary', volume: '236.6 mL' },
  us_legal: { title: 'US Legal', volume: '240 mL' },
  metric: { title: 'Metric', volume: '250 mL' },
  rice_cooker: { title: 'Rice Cooker', volume: '180 mL' }
};

const RECIPE_SCALES = [0.5, 1, 1.5, 2, 3];
const MAX_RECIPE_ITEMS = 25;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildIngredientOptionsHTML(
  filtered: Ingredient[],
  selectedId: string,
  hasSearchQuery: boolean
): string {
  if (filtered.length === 0) {
    return '<option value="" disabled selected>No matching ingredients — clear search to see all</option>';
  }

  const renderOption = (ing: Ingredient): string =>
    `<option value="${ing.id}" ${ing.id === selectedId ? 'selected' : ''}>${escapeHtml(ing.name)} (${escapeHtml(ing.state)})</option>`;

  if (hasSearchQuery) {
    return filtered.map(renderOption).join('');
  }

  const popular = filtered.filter((ing) => CORE_STAPLE_IDS.has(ing.id));
  const remaining = filtered.filter((ing) => !CORE_STAPLE_IDS.has(ing.id));

  const groups: string[] = [];
  if (popular.length > 0) {
    groups.push(`<optgroup label="Popular Baking Staples">${popular.map(renderOption).join('')}</optgroup>`);
  }

  for (const cat of CATEGORY_ORDER) {
    const items = remaining.filter((ing) => ing.category === cat);
    if (items.length > 0) {
      groups.push(
        `<optgroup label="${escapeHtml(INGREDIENT_CATEGORY_LABELS[cat])}">${items.map(renderOption).join('')}</optgroup>`
      );
    }
  }

  return groups.join('');
}

function parseInputValue(raw: string): { val: number | null; fraction?: string; display?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') return { val: null };
  if (trimmed === '⅓' || trimmed === '1/3') return { val: 1 / 3, fraction: '1/3', display: '⅓' };
  if (trimmed === '⅔' || trimmed === '2/3') return { val: 2 / 3, fraction: '2/3', display: '⅔' };
  if (trimmed === '¼' || trimmed === '1/4') return { val: 0.25, fraction: '1/4', display: '¼' };
  if (trimmed === '½' || trimmed === '1/2') return { val: 0.5, fraction: '1/2', display: '½' };
  if (trimmed === '¾' || trimmed === '3/4') return { val: 0.75, fraction: '3/4', display: '¾' };
  if (trimmed === '1') return { val: 1, fraction: '1', display: '1' };

  if (trimmed.includes('/')) {
    const parts = trimmed.split('/');
    if (parts.length === 2) {
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]);
      if (!isNaN(num) && !isNaN(den) && den !== 0) {
        return { val: num / den, display: trimmed };
      }
    }
  }

  const num = parseFloat(trimmed);
  if (isNaN(num)) return { val: null };
  if (!isFinite(num) || num > 100_000) return { val: null };
  return { val: num, display: trimmed };
}

export class CalculatorComponent {
  private container: HTMLElement;
  private state: CalculatorState;
  private recipeItems: RecipeBatchItem[] = [];
  private recipeScale = 1;
  private recipeCounter = 0;
  private copyStatusText = '';
  private copyFeedbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(containerId: string, initialState?: Partial<CalculatorState>) {
    const el = document.getElementById(containerId);
    if (!el) {
      throw new Error(`Calculator container #${containerId} not found`);
    }
    this.container = el;

    const defaultDir = (el.dataset.direction as CalculatorState['direction']) || 'gramsToCups';
    const initialVal = el.dataset.value ? parseFloat(el.dataset.value) : (defaultDir === 'gramsToCups' ? 100 : 1);

    this.state = {
      direction: defaultDir,
      value: initialVal,
      displayValue: String(initialVal),
      selectedFraction: null,
      ingredientId: 'flour',
      cupStandardId: 'us_customary',
      showAlternate: false,
      searchQuery: '',
      ...initialState
    };

    this.render();
  }

  public setState(newState: Partial<CalculatorState>) {
    this.state = { ...this.state, ...newState };
    this.render();
  }

  public getState(): CalculatorState {
    return { ...this.state };
  }

  private generateCupCompareHTML(ingredient: Ingredient, val: number): string {
    if (val <= 0) return '';
    const comparisons = compareAcrossCupStandards(val, this.state.direction, ingredient);

    return `
      <div class="cup-compare-section" aria-label="Compare across cup standards">
        <div class="cup-compare-title">Compare cup sizes (click to switch)</div>
        <div class="cup-compare-grid">
          ${comparisons
            .map((c) => {
              const isActive = c.standard.id === this.state.cupStandardId;
              const meta = SHORT_CUP_LABELS[c.standard.id] || {
                title: c.standard.name,
                volume: `${c.standard.volumeMl} mL`
              };
              return `
                <button
                  type="button"
                  class="cup-compare-tile ${isActive ? 'active' : ''}"
                  data-cup-id="${c.standard.id}"
                  aria-pressed="${isActive}"
                >
                  <span class="cup-compare-name">${escapeHtml(meta.title)}</span>
                  <span class="cup-compare-vol">${escapeHtml(meta.volume)}</span>
                  <span class="cup-compare-val">${escapeHtml(c.formattedValue)} ${escapeHtml(c.unitLabel)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  private generateResultsActionHTML(val: number): string {
    if (val <= 0) return '';
    const isFull = this.recipeItems.length >= MAX_RECIPE_ITEMS;
    const savedPill =
      this.recipeItems.length > 0
        ? `<span class="recipe-saved-pill">${this.recipeItems.length} in recipe list</span>`
        : '';

    return `
      <div class="results-action-row">
        <button
          type="button"
          class="btn-add-recipe"
          id="btn-add-recipe"
          ${isFull ? 'disabled aria-disabled="true"' : ''}
        >
          ${isFull ? `Recipe list full (${MAX_RECIPE_ITEMS} max)` : '+ Add to recipe list'}
        </button>
        ${savedPill}
      </div>
    `;
  }

  private generateResultsHTML(): string {
    const ingredient = getIngredientById(this.state.ingredientId) || INGREDIENTS[0];
    const cupStandard = CUP_STANDARDS[this.state.cupStandardId] || DEFAULT_CUP_STANDARD;
    const isGramsToCups = this.state.direction === 'gramsToCups';

    if (this.state.value === null) {
      return `
        <div class="results-primary">
          <span class="result-number" style="font-size:1.5rem; color:var(--text-secondary);">Enter an amount</span>
        </div>
        <div class="practical-badge" style="color:var(--text-secondary);">
          <span>Enter a ${isGramsToCups ? 'gram weight' : 'cup volume'} above to calculate the conversion.</span>
        </div>
      `;
    }

    if (isNaN(this.state.value) || this.state.value < 0) {
      return `
        <div class="results-primary">
          <span class="result-number" style="font-size:1.75rem; color:var(--brand-terracotta);">Invalid input</span>
        </div>
        <div class="practical-badge" style="color:var(--brand-warm-dark);">
          <span>Please enter a positive ${isGramsToCups ? 'weight in grams' : 'volume in cups'}.</span>
        </div>
      `;
    }

    const spoonHelper = cupStandard.id === 'us_customary'
      ? 'US customary spoons'
      : '15mL tbsp · 5mL tsp';

    const cupCompareHTML = this.generateCupCompareHTML(ingredient, this.state.value);
    const actionRowHTML = this.generateResultsActionHTML(this.state.value);

    if (isGramsToCups) {
      const result = convertGramsToCups(this.state.value, ingredient, cupStandard);
      const effectiveDensity = Math.round(ingredient.gramsPerReferenceCup * (cupStandard.volumeMl / ingredient.referenceCupMl) * 10) / 10;
      const gtcDensityNote = cupStandard.id !== 'us_customary'
        ? ` (${effectiveDensity}g per ${cupStandard.shortName})`
        : ` (${result.sourceAttribution.gramsPerCupReference}g / cup)`;

      const gtcSourceLink = ingredient.primarySource.url
        ? `<a href="${ingredient.primarySource.url}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-underline-offset:2px;text-decoration:underline;">${result.sourceAttribution.sourceName}</a>`
        : result.sourceAttribution.sourceName;

      let altHTML = '';
      let altToggleBtn = '';

      if (result.alternateComparison) {
        const altSourceDisplay = result.alternateComparison.url
          ? `<a href="${result.alternateComparison.url}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-underline-offset:2px;text-decoration:underline;">${result.alternateComparison.sourceName}</a>`
          : result.alternateComparison.sourceName;
        const formattedAltCups = formatCupDecimal(result.alternateComparison.cups);
        const altCupUnit = (formattedAltCups === '1' || formattedAltCups === '<0.01') ? 'cup' : 'cups';

        if (this.state.showAlternate) {
          altHTML = `
            <div class="provenance-line" style="margin-top:0.375rem; color:var(--brand-terracotta);">
              <span class="provenance-label">Alternative Reference:</span> ${altSourceDisplay} (${result.alternateComparison.note}) &rarr; <strong>${formattedAltCups} ${altCupUnit}</strong>
            </div>
          `;
        }

        altToggleBtn = `
          <button type="button" class="alt-toggle-link" id="alt-toggle-btn">
            ${this.state.showAlternate ? 'Hide alternative reference' : `Compare with ${result.alternateComparison.sourceName}`}
          </button>
        `;
      }

      const butterBadge = result.butterSticksFormatted
        ? `<div class="practical-badge">
            <span>Butter measure: <strong>${result.butterSticksFormatted}</strong></span>
           </div>`
        : '';

      const cupUnitLabel = (result.decimalCupsFormatted === '1' || result.decimalCupsFormatted === '<0.01')
        ? cupStandard.name
        : `${cupStandard.name}s`;

      return `
        <div class="results-primary">
          <span class="result-number">${result.decimalCupsFormatted}</span>
          <span class="result-unit">${cupUnitLabel}</span>
        </div>

        <div class="practical-badge">
          <span>Approximately <strong>${result.practicalMeasure}</strong> <span class="spoon-standard-helper">(${spoonHelper})</span></span>
        </div>

        ${butterBadge}
        ${cupCompareHTML}
        ${actionRowHTML}

        <div class="provenance-card">
          <div class="provenance-line">
            <span class="provenance-label">Reference source:</span>
            <span>${gtcSourceLink}${gtcDensityNote}</span>
          </div>
          <div class="provenance-line">
            <span class="provenance-label">Measuring method:</span>
            <span>${result.sourceAttribution.state} • ${result.sourceAttribution.method}</span>
          </div>
          ${altToggleBtn ? `<div style="margin-top:0.25rem;">${altToggleBtn}</div>` : ''}
          ${altHTML}
        </div>
      `;
    } else {
      const rawGrams = convertCupsToGrams(this.state.value, ingredient, cupStandard);
      const gramsFormatted = formatGramDecimal(rawGrams);
      const effectiveDensity = Math.round(ingredient.gramsPerReferenceCup * (cupStandard.volumeMl / ingredient.referenceCupMl) * 10) / 10;
      const ctgSourceLink = ingredient.primarySource.url
        ? `<a href="${ingredient.primarySource.url}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-underline-offset:2px;text-decoration:underline;">${ingredient.primarySource.name}</a>`
        : ingredient.primarySource.name;
      const scalingNote = cupStandard.id !== 'us_customary'
        ? ` (${ingredient.gramsPerReferenceCup}g per US Cup, scaled for ${cupStandard.name})`
        : '';

      const cupDisplay = this.state.displayValue
        ? `${this.state.displayValue} ${cupStandard.name}`
        : `${this.state.value} ${cupStandard.name}`;

      return `
        <div class="results-primary">
          <span class="result-number">${gramsFormatted}</span>
          <span class="result-unit">Grams (g)</span>
        </div>

        <div class="practical-badge">
          <span>Calculation: <strong>${escapeHtml(cupDisplay)}</strong> of ${escapeHtml(ingredient.name)}</span>
        </div>

        ${cupCompareHTML}
        ${actionRowHTML}

        <div class="provenance-card">
          <div class="provenance-line">
            <span class="provenance-label">Reference Density:</span>
            <span>${effectiveDensity}g per ${cupStandard.shortName}</span>
          </div>
          <div class="provenance-line">
            <span class="provenance-label">Source:</span>
            <span>${ctgSourceLink} (${ingredient.state})${scalingNote}</span>
          </div>
        </div>
      `;
    }
  }

  private getScaledRecipeRows() {
    const cupStandard = CUP_STANDARDS[this.state.cupStandardId] || DEFAULT_CUP_STANDARD;
    return this.recipeItems
      .map((item) => {
        const ing = getIngredientById(item.ingredientId);
        if (!ing) return null;
        return scaleRecipeItem(item, ing, this.recipeScale, cupStandard);
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }

  private generateRecipePanelHTML(): string {
    if (this.recipeItems.length === 0) return '';
    const cupStandard = CUP_STANDARDS[this.state.cupStandardId] || DEFAULT_CUP_STANDARD;
    const rows = this.getScaledRecipeRows();

    return `
      <div class="recipe-batch-card">
        <div class="recipe-batch-header">
          <div>
            <div class="recipe-batch-title">Recipe Batch Converter</div>
            <div class="recipe-batch-sub">Active cup size: <strong>${escapeHtml(cupStandard.shortName)}</strong></div>
          </div>
          <div class="recipe-scale-group" role="group" aria-label="Scale recipe batch">
            <span class="recipe-scale-label">Scale:</span>
            ${RECIPE_SCALES.map(
              (s) => `
                <button
                  type="button"
                  class="recipe-scale-btn ${this.recipeScale === s ? 'active' : ''}"
                  data-scale="${s}"
                  aria-pressed="${this.recipeScale === s}"
                >${s}&times;</button>
              `
            ).join('')}
          </div>
        </div>

        <div class="table-wrapper recipe-table-wrap">
          <table class="data-table recipe-batch-table">
            <caption class="sr-only">Converted recipe ingredients list</caption>
            <thead>
              <tr>
                <th scope="col">Ingredient</th>
                <th scope="col" class="text-right">Grams</th>
                <th scope="col" class="text-right">Cups</th>
                <th scope="col">Kitchen Measure</th>
                <th scope="col"><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (row) => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(row.ingredient.name)}</strong>
                      <div class="recipe-row-state">${escapeHtml(row.ingredient.state)}</div>
                    </td>
                    <td class="text-right">${escapeHtml(row.gramsFormatted)}</td>
                    <td class="text-right">${escapeHtml(row.cupsFormatted)}</td>
                    <td>${escapeHtml(row.practicalMeasure)}</td>
                    <td class="text-right">
                      <button
                        type="button"
                        class="btn-remove-recipe-item"
                        data-uid="${row.uid}"
                        aria-label="Remove ${escapeHtml(row.ingredient.name)}"
                        title="Remove"
                      >&times;</button>
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="recipe-batch-footer">
          <button type="button" class="btn-copy-recipe" id="btn-copy-recipe">
            ${this.copyStatusText || 'Copy recipe list'}
          </button>
          <button type="button" class="btn-clear-recipe" id="btn-clear-recipe">Clear list</button>
        </div>
      </div>
    `;
  }

  private render(focusTargetId?: string) {
    const isGramsToCups = this.state.direction === 'gramsToCups';
    const inputLabel = isGramsToCups ? 'Weight in grams' : 'Volume in cups';
    const inputPlaceholder = isGramsToCups ? 'e.g. 100' : 'e.g. 1';
    const displayVal = this.state.displayValue ?? (this.state.value === null ? '' : String(this.state.value));
    const trimmedSearch = this.state.searchQuery.trim();
    const filteredIngredients = searchIngredients(trimmedSearch);
    const matchBadgeText = trimmedSearch
      ? `${filteredIngredients.length} ${filteredIngredients.length === 1 ? 'match' : 'matches'}`
      : `${INGREDIENTS.length} items`;

    const fractionShortcutsHTML = !isGramsToCups ? `
      <div class="fraction-shortcuts" role="group" aria-label="Cup fraction shortcuts">
        <span class="fraction-shortcuts-label">Quick fractions:</span>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/4' ? 'active' : ''}" data-fraction="1/4" data-value="0.25" data-label="¼" aria-label="One-quarter cup">&frac14;</button>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/3' ? 'active' : ''}" data-fraction="1/3" data-value="${1/3}" data-label="⅓" aria-label="One-third cup">&#8531;</button>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/2' ? 'active' : ''}" data-fraction="1/2" data-value="0.5" data-label="½" aria-label="One-half cup">&frac12;</button>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '2/3' ? 'active' : ''}" data-fraction="2/3" data-value="${2/3}" data-label="⅔" aria-label="Two-thirds cup">&#8532;</button>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '3/4' ? 'active' : ''}" data-fraction="3/4" data-value="0.75" data-label="¾" aria-label="Three-quarters cup">&frac34;</button>
        <button type="button" class="fraction-btn ${this.state.selectedFraction === '1' ? 'active' : ''}" data-fraction="1" data-value="1" data-label="1" aria-label="One cup">1</button>
      </div>
    ` : '';

    const html = `
      <form class="calculator-card" id="calc-card-inner" onsubmit="return false;" novalidate>
        <fieldset class="controls-bar" style="border:none; padding:0; margin:0;">
          <legend class="sr-only">Calculator options</legend>
          <div class="toggle-group" role="group" aria-label="Conversion direction">
            <button type="button" class="toggle-btn ${isGramsToCups ? 'active' : ''}" id="btn-dir-gtc" aria-pressed="${isGramsToCups}">Grams &rarr; Cups</button>
            <button type="button" class="toggle-btn ${!isGramsToCups ? 'active' : ''}" id="btn-dir-ctg" aria-pressed="${!isGramsToCups}">Cups &rarr; Grams</button>
          </div>

          <div style="font-size:0.813rem; font-weight:700; color:var(--text-secondary);">
            <label for="calc-cup-standard" style="font-weight:700; color:var(--text-secondary); font-size:0.813rem;">Cup size:</label>
            <select class="form-select" id="calc-cup-standard" style="display:inline-block; width:auto; height:36px; padding:0 0.5rem; font-size:0.813rem;">
              ${Object.values(CUP_STANDARDS).map(cs => `
                <option value="${cs.id}" ${cs.id === this.state.cupStandardId ? 'selected' : ''}>
                  ${cs.shortName}
                </option>
              `).join('')}
            </select>
          </div>
        </fieldset>

        <div class="calculator-grid-inputs">
          <div class="form-group">
            <label class="form-label" for="calc-value-input">${inputLabel}</label>
            <div class="input-wrapper">
              <input 
                type="text" 
                id="calc-value-input" 
                class="form-input" 
                value="${escapeHtml(displayVal)}" 
                placeholder="${inputPlaceholder}" 
                inputmode="decimal"
                autocomplete="off"
              />
            </div>
            ${fractionShortcutsHTML}
          </div>

          <div class="form-group">
            <div class="ingredient-label-row">
              <label class="form-label" for="calc-ingredient-select">Ingredient</label>
              <span class="ingredient-count-badge" id="ingredient-match-count">${matchBadgeText}</span>
            </div>
            <div class="ingredient-search-wrap">
              <input
                type="search"
                id="calc-ingredient-search"
                class="form-input ingredient-search-input"
                value="${escapeHtml(this.state.searchQuery)}"
                placeholder="Search ${INGREDIENTS.length} ingredients (e.g. cocoa, yogurt, caster)..."
                aria-label="Filter ingredients by name or alias"
                autocomplete="off"
              />
            </div>
            <select id="calc-ingredient-select" class="form-select">
              ${buildIngredientOptionsHTML(filteredIngredients, this.state.ingredientId, Boolean(trimmedSearch))}
            </select>
          </div>
        </div>

        <div class="results-box" id="results-box" aria-live="polite" aria-atomic="true">
          ${this.generateResultsHTML()}
        </div>

        <div id="recipe-batch-panel" class="recipe-batch-panel" aria-live="polite">
          ${this.generateRecipePanelHTML()}
        </div>
      </form>
    `;

    this.container.innerHTML = html;
    this.attachEventListeners();

    if (focusTargetId) {
      const elToFocus = this.container.querySelector(`#${focusTargetId}`) as HTMLElement | null;
      if (elToFocus) {
        elToFocus.focus();
      }
    }
  }

  private attachEventListeners() {
    const valInput = this.container.querySelector('#calc-value-input') as HTMLInputElement;
    if (valInput) {
      valInput.addEventListener('input', (e) => {
        const raw = (e.target as HTMLInputElement).value;
        const parsed = parseInputValue(raw);
        this.state.value = parsed.val;
        this.state.displayValue = raw;
        this.state.selectedFraction = parsed.fraction || null;

        const fractionBtns = this.container.querySelectorAll('.fraction-btn');
        fractionBtns.forEach(btn => {
          const btnFraction = (btn as HTMLElement).dataset.fraction;
          if (btnFraction && btnFraction === this.state.selectedFraction) {
            btn.classList.add('active');
          } else {
            btn.classList.remove('active');
          }
        });

        this.updateResultsOnly();
      });
    }

    const ingSearch = this.container.querySelector('#calc-ingredient-search') as HTMLInputElement;
    const ingSelect = this.container.querySelector('#calc-ingredient-select') as HTMLSelectElement;
    const matchCountEl = this.container.querySelector('#ingredient-match-count') as HTMLElement;

    if (ingSearch && ingSelect) {
      ingSearch.addEventListener('input', (e) => {
        const query = (e.target as HTMLInputElement).value;
        this.state.searchQuery = query;
        const trimmed = query.trim();
        const filtered = searchIngredients(trimmed);

        if (filtered.length > 0 && !filtered.some((ing) => ing.id === this.state.ingredientId)) {
          this.state.ingredientId = filtered[0].id;
          this.state.showAlternate = false;
          this.updateResultsOnly();
        }

        ingSelect.innerHTML = buildIngredientOptionsHTML(
          filtered,
          this.state.ingredientId,
          Boolean(trimmed)
        );

        if (matchCountEl) {
          matchCountEl.textContent = trimmed
            ? `${filtered.length} ${filtered.length === 1 ? 'match' : 'matches'}`
            : `${INGREDIENTS.length} items`;
        }
      });
    }

    if (ingSelect) {
      ingSelect.addEventListener('change', (e) => {
        const nextId = (e.target as HTMLSelectElement).value;
        if (!nextId) return;
        this.state.ingredientId = nextId;
        this.state.showAlternate = false;
        this.updateResultsOnly();
      });
    }

    const csSelect = this.container.querySelector('#calc-cup-standard') as HTMLSelectElement;
    if (csSelect) {
      csSelect.addEventListener('change', (e) => {
        this.state.cupStandardId = (e.target as HTMLSelectElement).value;
        this.updateResultsOnly();
        this.updateRecipePanelOnly();
      });
    }

    const btnGtc = this.container.querySelector('#btn-dir-gtc');
    if (btnGtc) {
      btnGtc.addEventListener('click', () => {
        if (this.state.direction !== 'gramsToCups') {
          this.state.direction = 'gramsToCups';
          this.state.value = 100;
          this.state.displayValue = '100';
          this.state.selectedFraction = null;
          this.render('btn-dir-gtc');
        }
      });
    }

    const btnCtg = this.container.querySelector('#btn-dir-ctg');
    if (btnCtg) {
      btnCtg.addEventListener('click', () => {
        if (this.state.direction !== 'cupsToGrams') {
          this.state.direction = 'cupsToGrams';
          this.state.value = 1;
          this.state.displayValue = '1';
          this.state.selectedFraction = '1';
          this.render('btn-dir-ctg');
        }
      });
    }

    const fractionBtns = this.container.querySelectorAll('.fraction-btn');
    fractionBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const target = (e.currentTarget as HTMLElement);
        const fraction = target.dataset.fraction || null;
        const val = parseFloat(target.dataset.value || '1');
        const label = target.dataset.label || String(val);

        this.state.value = val;
        this.state.selectedFraction = fraction;
        this.state.displayValue = label;

        if (valInput) {
          valInput.value = label;
        }

        fractionBtns.forEach(b => b.classList.remove('active'));
        target.classList.add('active');

        this.updateResultsOnly();
      });
    });

    this.attachResultsListeners();
    this.attachRecipePanelListeners();
  }

  private attachResultsListeners() {
    const resultsBox = this.container.querySelector('#results-box');
    if (!resultsBox) return;

    const altBtn = resultsBox.querySelector('#alt-toggle-btn');
    if (altBtn) {
      altBtn.addEventListener('click', () => {
        this.state.showAlternate = !this.state.showAlternate;
        this.updateResultsOnly();
      });
    }

    const compareTiles = resultsBox.querySelectorAll('.cup-compare-tile');
    compareTiles.forEach((tile) => {
      tile.addEventListener('click', () => {
        const cupId = (tile as HTMLElement).dataset.cupId;
        if (!cupId || !CUP_STANDARDS[cupId]) return;
        this.state.cupStandardId = cupId;
        const csSelect = this.container.querySelector('#calc-cup-standard') as HTMLSelectElement | null;
        if (csSelect) csSelect.value = cupId;
        this.updateResultsOnly();
        this.updateRecipePanelOnly();
      });
    });

    const addBtn = resultsBox.querySelector('#btn-add-recipe');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        if (this.state.value === null || isNaN(this.state.value) || this.state.value <= 0) return;
        if (this.recipeItems.length >= MAX_RECIPE_ITEMS) return;
        this.recipeCounter += 1;
        this.recipeItems.push({
          uid: `item-${this.recipeCounter}`,
          ingredientId: this.state.ingredientId,
          direction: this.state.direction,
          baseValue: this.state.value
        });
        this.copyStatusText = '';
        this.updateResultsOnly();
        this.updateRecipePanelOnly();
      });
    }
  }

  private attachRecipePanelListeners() {
    const panel = this.container.querySelector('#recipe-batch-panel');
    if (!panel) return;

    panel.querySelectorAll('.recipe-scale-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = parseFloat((btn as HTMLElement).dataset.scale || '1');
        if (!isNaN(s) && s > 0) {
          this.recipeScale = s;
          this.copyStatusText = '';
          this.updateRecipePanelOnly();
        }
      });
    });

    panel.querySelectorAll('.btn-remove-recipe-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = (btn as HTMLElement).dataset.uid;
        this.recipeItems = this.recipeItems.filter((item) => item.uid !== uid);
        this.copyStatusText = '';
        this.updateResultsOnly();
        this.updateRecipePanelOnly();
      });
    });

    const clearBtn = panel.querySelector('#btn-clear-recipe');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.recipeItems = [];
        this.recipeScale = 1;
        this.copyStatusText = '';
        this.updateResultsOnly();
        this.updateRecipePanelOnly();
      });
    }

    const copyBtn = panel.querySelector('#btn-copy-recipe');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const cupStandard = CUP_STANDARDS[this.state.cupStandardId] || DEFAULT_CUP_STANDARD;
        const rows = this.getScaledRecipeRows();
        if (!rows.length) return;

        const lines = [
          `The Grams to Cups — Recipe List (${this.recipeScale}x, ${cupStandard.shortName})`,
          ...rows.map((r) => `- ${r.ingredient.name}: ${r.gramsFormatted} = ${r.cupsFormatted} (${r.practicalMeasure})`)
        ];
        const text = lines.join('\n');

        const markCopied = (msg: string) => {
          this.copyStatusText = msg;
          this.updateRecipePanelOnly();
          if (this.copyFeedbackTimer) clearTimeout(this.copyFeedbackTimer);
          this.copyFeedbackTimer = setTimeout(() => {
            this.copyStatusText = '';
            this.updateRecipePanelOnly();
          }, 2200);
        };

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard
            .writeText(text)
            .then(() => markCopied('Copied!'))
            .catch(() => markCopied('Copy unavailable'));
        } else {
          markCopied('Copy unavailable');
        }
      });
    }
  }

  private updateResultsOnly() {
    const resultsBox = this.container.querySelector('#results-box');
    if (!resultsBox) return;

    resultsBox.innerHTML = this.generateResultsHTML();
    this.attachResultsListeners();
  }

  private updateRecipePanelOnly() {
    const panel = this.container.querySelector('#recipe-batch-panel');
    if (!panel) return;

    panel.innerHTML = this.generateRecipePanelHTML();
    this.attachRecipePanelListeners();
  }
}
