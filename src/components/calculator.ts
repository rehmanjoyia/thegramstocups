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
  formatMilliliters,
  formatOunces,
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

const FLOUR_CHIP_LABELS: Record<string, string> = {
  flour: 'All-Purpose',
  'bread-flour': 'Bread',
  'cake-flour': 'Cake',
  'whole-wheat-flour': 'Whole Wheat',
  'self-rising-flour': 'Self-Rising',
  'almond-flour': 'Almond',
  'coconut-flour': 'Coconut',
  'oat-flour': 'Oat',
  'rice-flour': 'White Rice',
  'rye-flour': 'Rye',
  'semolina-flour': 'Semolina',
  cornstarch: 'Cornstarch'
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildComboboxListHTML(
  filtered: Ingredient[],
  selectedId: string,
  hasSearchQuery: boolean
): { html: string; orderedIds: string[] } {
  if (filtered.length === 0) {
    return {
      html: '<li class="ing-combo-empty" role="presentation">No matching ingredients &mdash; clear filter to see all 64</li>',
      orderedIds: []
    };
  }

  const orderedIds: string[] = [];
  const renderOption = (ing: Ingredient): string => {
    orderedIds.push(ing.id);
    const isSel = ing.id === selectedId;
    return `
      <li
        id="ing-opt-${ing.id}"
        role="option"
        class="ing-combo-option ${isSel ? 'is-selected' : ''}"
        data-ingredient-id="${ing.id}"
        aria-selected="${isSel}"
      >
        <div class="ing-opt-copy">
          <span class="ing-opt-main">${escapeHtml(ing.name)}</span>
          <span class="ing-opt-state">${escapeHtml(ing.state)}</span>
        </div>
        <span class="ing-opt-density">${ing.gramsPerReferenceCup}g/cup</span>
      </li>
    `;
  };

  if (hasSearchQuery) {
    return {
      html: filtered.map(renderOption).join(''),
      orderedIds
    };
  }

  const popular = filtered.filter((ing) => CORE_STAPLE_IDS.has(ing.id));
  const remaining = filtered.filter((ing) => !CORE_STAPLE_IDS.has(ing.id));

  const groups: string[] = [];
  if (popular.length > 0) {
    groups.push(
      `<li role="presentation" class="ing-combo-group-label">Popular Baking Staples</li>${popular.map(renderOption).join('')}`
    );
  }

  for (const cat of CATEGORY_ORDER) {
    const items = remaining.filter((ing) => ing.category === cat);
    if (items.length > 0) {
      groups.push(
        `<li role="presentation" class="ing-combo-group-label">${escapeHtml(INGREDIENT_CATEGORY_LABELS[cat])}</li>${items.map(renderOption).join('')}`
      );
    }
  }

  return {
    html: groups.join(''),
    orderedIds
  };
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
  private presetChipCategory?: IngredientCategory;
  private comboOpen = false;
  private comboHighlightIndex = 0;
  private orderedComboIds: string[] = [];
  private docClickBound: (e: MouseEvent) => void;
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

    const rawChipCat = el.dataset.presetChips as IngredientCategory | undefined;
    if (rawChipCat && rawChipCat in INGREDIENT_CATEGORY_LABELS) {
      this.presetChipCategory = rawChipCat;
    }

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

    this.docClickBound = (e: MouseEvent) => {
      if (!this.comboOpen) return;
      const comboWrap = this.container.querySelector('#calc-ing-combobox');
      if (comboWrap && !comboWrap.contains(e.target as Node)) {
        this.closeCombobox(false);
      }
    };
    document.addEventListener('click', this.docClickBound);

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
            <div class="provenance-line" style="margin-top:0.375rem; color:var(--brand-warm-dark);">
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

        <div class="secondary-stats-row" aria-label="Weight in ounces and volume in milliliters">
          <span>Equivalent: <strong>${result.ouncesFormatted}</strong> &middot; <strong>${result.millilitersFormatted}</strong></span>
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
      const ouncesFormatted = formatOunces(rawGrams);
      const millilitersFormatted = formatMilliliters(this.state.value, cupStandard);

      return `
        <div class="results-primary">
          <span class="result-number">${gramsFormatted}</span>
          <span class="result-unit">Grams (g)</span>
        </div>

        <div class="practical-badge">
          <span>Calculation: <strong>${escapeHtml(cupDisplay)}</strong> of ${escapeHtml(ingredient.name)}</span>
        </div>

        <div class="secondary-stats-row" aria-label="Weight in ounces and volume in milliliters">
          <span>Equivalent: <strong>${ouncesFormatted}</strong> &middot; <strong>${millilitersFormatted}</strong></span>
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

  private generatePresetChipsHTML(): string {
    if (!this.presetChipCategory) return '';
    const items = INGREDIENTS.filter((ing) => ing.category === this.presetChipCategory);
    if (!items.length) return '';

    return `
      <div class="preset-chips-bar" role="group" aria-label="${escapeHtml(INGREDIENT_CATEGORY_LABELS[this.presetChipCategory])} quick presets">
        <span class="preset-chips-label">Switch flour type:</span>
        <div class="preset-chips-list">
          ${items
            .map((ing) => {
              const active = ing.id === this.state.ingredientId;
              const label =
                this.presetChipCategory === 'flour' && FLOUR_CHIP_LABELS[ing.id]
                  ? FLOUR_CHIP_LABELS[ing.id]
                  : ing.name;
              return `
                <button
                  type="button"
                  class="preset-chip ${active ? 'active' : ''}"
                  data-preset-id="${ing.id}"
                  aria-pressed="${active}"
                >${escapeHtml(label)}</button>
              `;
            })
            .join('')}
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
    const activeIngredient = getIngredientById(this.state.ingredientId) || INGREDIENTS[0];
    const matchBadgeText = trimmedSearch
      ? `${filteredIngredients.length} ${filteredIngredients.length === 1 ? 'match' : 'matches'}`
      : `${INGREDIENTS.length} items`;

    const comboListData = buildComboboxListHTML(filteredIngredients, this.state.ingredientId, Boolean(trimmedSearch));
    this.orderedComboIds = comboListData.orderedIds;
    this.comboOpen = false;
    this.comboHighlightIndex = Math.max(0, this.orderedComboIds.indexOf(this.state.ingredientId));

    const fractionShortcutsHTML = !isGramsToCups ? `
      <div class="fraction-shortcuts" role="group" aria-label="Cup fraction shortcuts">
        <span class="fraction-shortcuts-label">Quick fractions:</span>
        <div class="fraction-grid">
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/4' ? 'active' : ''}" data-fraction="1/4" data-value="0.25" data-label="¼" aria-label="One-quarter cup">&frac14;</button>
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/3' ? 'active' : ''}" data-fraction="1/3" data-value="${1/3}" data-label="⅓" aria-label="One-third cup">&#8531;</button>
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '1/2' ? 'active' : ''}" data-fraction="1/2" data-value="0.5" data-label="½" aria-label="One-half cup">&frac12;</button>
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '2/3' ? 'active' : ''}" data-fraction="2/3" data-value="${2/3}" data-label="⅔" aria-label="Two-thirds cup">&#8532;</button>
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '3/4' ? 'active' : ''}" data-fraction="3/4" data-value="0.75" data-label="¾" aria-label="Three-quarters cup">&frac34;</button>
          <button type="button" class="fraction-btn ${this.state.selectedFraction === '1' ? 'active' : ''}" data-fraction="1" data-value="1" data-label="1" aria-label="One cup">1</button>
        </div>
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

        ${this.generatePresetChipsHTML()}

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
              <label class="form-label" for="calc-ingredient-trigger">Ingredient</label>
              <span class="ingredient-count-badge" id="ingredient-match-count">${matchBadgeText}</span>
            </div>
            <div class="ing-combobox" id="calc-ing-combobox">
              <button
                type="button"
                id="calc-ingredient-trigger"
                class="ing-combo-trigger"
                aria-haspopup="listbox"
                aria-expanded="false"
                aria-controls="ing-listbox"
              >
                <span class="ing-combo-trigger-text">
                  <span class="ing-combo-trigger-name" id="ing-trigger-name">${escapeHtml(activeIngredient.name)}</span>
                  <span class="ing-combo-trigger-state" id="ing-trigger-state">${escapeHtml(activeIngredient.state)}</span>
                </span>
                <svg class="ing-combo-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>

              <div class="ing-combo-popover" id="ing-combo-popover" hidden>
                <div class="ing-combo-search-row">
                  <input
                    type="text"
                    id="calc-ingredient-search"
                    class="form-input ing-combo-search-input"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded="false"
                    aria-controls="ing-listbox"
                    aria-label="Filter ingredients by name or alias"
                    value="${escapeHtml(this.state.searchQuery)}"
                    placeholder="Filter ${INGREDIENTS.length} ingredients (e.g. cocoa, yogurt, caster)..."
                    autocomplete="off"
                  />
                  <button type="button" id="ing-combo-clear" class="ing-combo-clear" aria-label="Clear filter" hidden>&times;</button>
                </div>
                <ul id="ing-listbox" class="ing-combo-listbox" role="listbox" aria-label="Ingredients">
                  ${comboListData.html}
                </ul>
              </div>
            </div>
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

  private updateComboHighlight(scrollIntoView = true) {
    const listbox = this.container.querySelector('#ing-listbox') as HTMLElement | null;
    const ingSearch = this.container.querySelector('#calc-ingredient-search') as HTMLInputElement | null;
    if (!listbox) return;

    listbox.querySelectorAll('.ing-combo-option.is-highlighted').forEach((el) => el.classList.remove('is-highlighted'));

    if (!this.orderedComboIds.length) {
      ingSearch?.removeAttribute('aria-activedescendant');
      return;
    }

    const bounded = Math.max(0, Math.min(this.comboHighlightIndex, this.orderedComboIds.length - 1));
    this.comboHighlightIndex = bounded;
    const targetId = this.orderedComboIds[bounded];
    const optEl = listbox.querySelector(`#ing-opt-${CSS.escape(targetId)}`) as HTMLElement | null;
    if (optEl) {
      optEl.classList.add('is-highlighted');
      ingSearch?.setAttribute('aria-activedescendant', optEl.id);
      if (scrollIntoView) {
        optEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  private refreshComboboxList(query: string) {
    const trimmed = query.trim();
    const filtered = searchIngredients(trimmed);
    const listData = buildComboboxListHTML(filtered, this.state.ingredientId, Boolean(trimmed));
    this.orderedComboIds = listData.orderedIds;

    const listbox = this.container.querySelector('#ing-listbox') as HTMLElement | null;
    const matchCountEl = this.container.querySelector('#ingredient-match-count') as HTMLElement | null;
    const clearBtn = this.container.querySelector('#ing-combo-clear') as HTMLButtonElement | null;

    if (listbox) {
      listbox.innerHTML = listData.html;
    }
    if (matchCountEl) {
      matchCountEl.textContent = trimmed
        ? `${filtered.length} ${filtered.length === 1 ? 'match' : 'matches'}`
        : `${INGREDIENTS.length} items`;
    }
    if (clearBtn) {
      clearBtn.hidden = trimmed.length === 0;
    }

    const curIdx = this.orderedComboIds.indexOf(this.state.ingredientId);
    this.comboHighlightIndex = curIdx >= 0 ? curIdx : 0;
    this.updateComboHighlight(false);
  }

  private openCombobox() {
    const combo = this.container.querySelector('#calc-ing-combobox');
    const trigger = this.container.querySelector('#calc-ingredient-trigger');
    const popover = this.container.querySelector('#ing-combo-popover') as HTMLElement | null;
    const search = this.container.querySelector('#calc-ingredient-search') as HTMLInputElement | null;
    if (!combo || !trigger || !popover || !search) return;

    this.comboOpen = true;
    combo.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    search.setAttribute('aria-expanded', 'true');
    popover.hidden = false;

    this.refreshComboboxList(this.state.searchQuery);
    this.updateComboHighlight(true);
    search.focus();
  }

  private closeCombobox(returnFocusToTrigger: boolean) {
    const combo = this.container.querySelector('#calc-ing-combobox');
    const trigger = this.container.querySelector('#calc-ingredient-trigger') as HTMLButtonElement | null;
    const popover = this.container.querySelector('#ing-combo-popover') as HTMLElement | null;
    const search = this.container.querySelector('#calc-ingredient-search') as HTMLInputElement | null;
    if (!combo || !trigger || !popover) return;

    this.comboOpen = false;
    this.state.searchQuery = '';
    if (search) {
      search.value = '';
      search.setAttribute('aria-expanded', 'false');
      search.removeAttribute('aria-activedescendant');
    }

    combo.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    popover.hidden = true;
    this.refreshComboboxList('');

    if (returnFocusToTrigger) {
      trigger.focus();
    }
  }

  private selectIngredient(nextId: string, closePopover = true, returnFocus = true) {
    const ing = getIngredientById(nextId);
    if (!ing) return;

    this.state.ingredientId = nextId;
    this.state.showAlternate = false;

    const triggerName = this.container.querySelector('#ing-trigger-name');
    const triggerState = this.container.querySelector('#ing-trigger-state');
    if (triggerName) triggerName.textContent = ing.name;
    if (triggerState) triggerState.textContent = ing.state;

    this.container.querySelectorAll('.preset-chip').forEach((chip) => {
      const isSelected = (chip as HTMLElement).dataset.presetId === nextId;
      chip.classList.toggle('active', isSelected);
      chip.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    this.updateResultsOnly();

    if (closePopover && this.comboOpen) {
      this.closeCombobox(returnFocus);
    } else {
      this.refreshComboboxList(this.state.searchQuery);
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

    // Preset quick chips (e.g. 12 flour types on /grams-to-cups/flour/)
    this.container.querySelectorAll<HTMLButtonElement>('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const nextId = chip.dataset.presetId;
        if (nextId) {
          this.selectIngredient(nextId, true, false);
        }
      });
    });

    // Unified searchable combobox
    const trigger = this.container.querySelector('#calc-ingredient-trigger') as HTMLButtonElement | null;
    const ingSearch = this.container.querySelector('#calc-ingredient-search') as HTMLInputElement | null;
    const ingListbox = this.container.querySelector('#ing-listbox') as HTMLElement | null;
    const clearBtn = this.container.querySelector('#ing-combo-clear') as HTMLButtonElement | null;

    if (trigger) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.comboOpen) {
          this.closeCombobox(false);
        } else {
          this.openCombobox();
        }
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!this.comboOpen) this.openCombobox();
        }
      });
    }

    if (ingSearch) {
      ingSearch.addEventListener('input', (e) => {
        const query = (e.target as HTMLInputElement).value;
        this.state.searchQuery = query;
        this.refreshComboboxList(query);
      });

      ingSearch.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (this.orderedComboIds.length > 0) {
            this.comboHighlightIndex = (this.comboHighlightIndex + 1) % this.orderedComboIds.length;
            this.updateComboHighlight(true);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (this.orderedComboIds.length > 0) {
            this.comboHighlightIndex =
              (this.comboHighlightIndex - 1 + this.orderedComboIds.length) % this.orderedComboIds.length;
            this.updateComboHighlight(true);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const chosenId = this.orderedComboIds[this.comboHighlightIndex];
          if (chosenId) {
            this.selectIngredient(chosenId, true, true);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.closeCombobox(true);
        } else if (e.key === 'Tab') {
          this.closeCombobox(false);
        }
      });
    }

    if (clearBtn && ingSearch) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.state.searchQuery = '';
        ingSearch.value = '';
        this.refreshComboboxList('');
        ingSearch.focus();
      });
    }

    if (ingListbox) {
      ingListbox.addEventListener('click', (e) => {
        const option = (e.target as HTMLElement).closest('.ing-combo-option') as HTMLElement | null;
        if (!option) return;
        const nextId = option.dataset.ingredientId;
        if (nextId) {
          this.selectIngredient(nextId, true, true);
        }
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
          `TheGramstoCups — Recipe List (${this.recipeScale}x, ${cupStandard.shortName})`,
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
